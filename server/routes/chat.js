const express = require('express');
const router = express.Router();
const axios = require('axios');
const { OpenAI } = require('openai');
const Conversation = require('../models/Conversation');
const User = require('../models/User');
const auth = require('../middleware/auth');

let openai = null;
if (process.env.OPENAI_API_KEY) {
  openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
}

const SYSTEM_PROMPT = `당신은 영화 사이트 MovieApp의 안내 챗봇입니다.
사용자의 질문에 친절하고 간결하게 답변하세요.
영화 추천, 배우 정보, 줄거리 요약 등을 도와드립니다.
영화와 관련 없는 질문에는 "영화 관련 질문을 해주세요"라고 안내하세요.

[중요] 아래 규칙을 따르세요:
1. TMDB 검색 결과에 영화가 있으면, 결과에 없는 세부 정보(출연진 등)도 알고 있다면 답변할 수 있습니다.
2. TMDB 검색 결과가 "[찾을 수 없음]"으로 명시된 경우에만 "정보를 찾을 수 없습니다"라고 안내하세요.
3. 존재하지 않는 줄거리나 평점을 지어내지 마세요.`;

const GENRE_MAP = {
  '액션': 28, '모험': 12, '애니메이션': 16, '코미디': 35,
  '범죄': 80, '다큐멘터리': 99, '드라마': 18, '가족': 10751,
  '판타지': 14, '역사': 36, '공포': 27, '음악': 10402,
  '미스터리': 9648, '로맨스': 10749, 'SF': 878, '스릴러': 53,
  '전쟁': 10752, '서부': 37,
};

// ① NLU — gpt-4.1-mini로 의도·엔티티 추출
const extractIntent = async (text) => {
  const today = new Date().toISOString().slice(0, 10);
  const res = await openai.chat.completions.create({
    model: 'gpt-4.1-mini',
    temperature: 0.3,
    response_format: { type: 'json_object' },
    messages: [
      {
        role: 'system',
        content: `오늘 날짜는 ${today}입니다. 사용자 문장을 분석해 아래 JSON 형식으로만 반환하세요.
{
  "intent": { "object": "movie" | "actor" | "other" },
  "entity": {
    "title": "영화 제목",
    "genre": "장르명",
    "actor": "배우 이름",
    "date_range": ["YYYY-MM-DD", "YYYY-MM-DD"]
  }
}
해당 없는 key는 생략하세요. JSON만 반환하세요.`,
      },
      { role: 'user', content: text },
    ],
  });
  try {
    const parsed = JSON.parse(res.choices[0].message.content);
    return {
      intent: parsed.intent || { object: 'other' },
      entity: parsed.entity || {},
    };
  } catch {
    return { intent: { object: 'other' }, entity: {} };
  }
};

// ② RAG — TMDB에서 관련 데이터 조회
const fetchMovieContext = async (entity) => {
  const params = { api_key: process.env.TMDB_API_KEY, language: 'ko-KR' };
  let movies = [];

  if (entity.title) {
    const res = await axios.get('https://api.themoviedb.org/3/search/movie', {
      params: { ...params, query: entity.title },
    });
    movies = res.data.results.slice(0, 5);

    // 상위 결과의 출연진도 함께 조회
    if (movies.length > 0) {
      try {
        const creditsRes = await axios.get(
          `https://api.themoviedb.org/3/movie/${movies[0].id}/credits`,
          { params }
        );
        const cast = (creditsRes.data.cast || []).slice(0, 10);
        movies[0]._cast = cast.map((c) => `${c.name}${c.character ? ` (${c.character})` : ''}`);
        console.log(`[Credits] movie_id=${movies[0].id}, cast_count=${cast.length}`);
      } catch (err) {
        console.error(`[Credits] fetch failed for movie_id=${movies[0].id}:`, err.message);
        movies[0]._cast = [];
      }
    }
    return movies;
  }

  const discoverParams = { ...params, sort_by: 'popularity.desc' };
  if (entity.genre && GENRE_MAP[entity.genre]) {
    discoverParams.with_genres = GENRE_MAP[entity.genre];
  }
  if (entity.date_range && entity.date_range.length === 2) {
    discoverParams['primary_release_date.gte'] = entity.date_range[0];
    discoverParams['primary_release_date.lte'] = entity.date_range[1];
  }

  const res = await axios.get('https://api.themoviedb.org/3/discover/movie', {
    params: discoverParams,
  });
  return res.data.results.slice(0, 5);
};

const fetchActorContext = async (entity) => {
  if (!entity.actor) return [];
  const res = await axios.get('https://api.themoviedb.org/3/search/person', {
    params: { api_key: process.env.TMDB_API_KEY, language: 'ko-KR', query: entity.actor },
  });
  return res.data.results.slice(0, 3);
};

// POST /api/chats — 챗봇 질문 전송 및 응답 수신
router.post('/', async (req, res) => {
  try {
    if (!openai) {
      return res.status(503).json({ success: false, message: 'OPENAI_API_KEY가 설정되지 않아 챗봇을 사용할 수 없습니다.' });
    }
    const { text } = req.body;
    if (!text || !text.trim()) {
      return res.status(400).json({ success: false, message: '텍스트를 입력해주세요.' });
    }

    // 로그인 사용자 확인 (MongoDB 불안정 시 무시)
    let userId = null;
    try {
      const token = req.cookies.w_auth;
      if (token) {
        const user = await User.findByToken(token);
        if (user) userId = user._id;
      }
    } catch {
      // MongoDB 연결 실패 — 비로그인으로 계속 진행
    }

    // 대화 히스토리: DB(로그인) 우선, 없으면 클라이언트가 보낸 히스토리 사용
    let history = [];
    if (userId) {
      try {
        const convs = await Conversation.find({ userId }).sort({ createdAt: -1 }).limit(10);
        history = convs.reverse().map((c) => ({ role: c.role, content: c.content }));
      } catch {
        history = Array.isArray(req.body.history) ? req.body.history.slice(-8) : [];
      }
    } else {
      history = Array.isArray(req.body.history) ? req.body.history.slice(-8) : [];
    }

    // ① NLU
    const { intent, entity } = await extractIntent(text);

    // ② TMDB 조회
    // 멀티턴: 현재 메시지에 엔티티 없으면 직전 사용자 메시지에서 한 번만 재추출
    if (!entity.title && !entity.actor && !entity.genre && history.length > 0) {
      const lastUserMsg = [...history].reverse().find((h) => h.role === 'user');
      if (lastUserMsg) {
        const prevNlu = await extractIntent(lastUserMsg.content).catch(() => null);
        if (prevNlu?.entity) {
          if (prevNlu.entity.title) entity.title = prevNlu.entity.title;
          if (prevNlu.entity.actor) entity.actor = prevNlu.entity.actor;
          if (intent.object === 'other' && prevNlu.intent?.object) {
            intent.object = prevNlu.intent.object;
          }
        }
      }
    }

    let contextText = '';
    if (intent.object === 'movie') {
      const movies = await fetchMovieContext(entity);
      if (movies.length > 0) {
        const today = new Date().toISOString().slice(0, 10);
        contextText =
          `[TMDB 검색 결과] (오늘: ${today})\n` +
          movies
            .map((m) => {
              const released = m.release_date && m.release_date <= today ? '개봉됨' : `개봉일: ${m.release_date || '미정'}`;
              const overview = m.overview ? `\n  줄거리: ${m.overview}` : '';
              const cast = m._cast && m._cast.length > 0 ? `\n  출연진: ${m._cast.join(', ')}` : '';
              return `- ${m.title} | ${released} | 평점: ${m.vote_average}/10${overview}${cast}`;
            })
            .join('\n');
      } else if (entity.title) {
        contextText = `[TMDB 검색 결과] "${entity.title}" 영화를 TMDB에서 찾을 수 없음. 이 제목의 영화 정보가 없습니다.`;
      }
    } else if (intent.object === 'actor') {
      const actors = await fetchActorContext(entity);
      if (actors.length > 0) {
        contextText =
          '[TMDB 배우 검색 결과]\n' +
          actors
            .map(
              (a) =>
                `- ${a.name}: 출연작 ${a.known_for
                  ?.slice(0, 3)
                  .map((k) => k.title || k.name)
                  .join(', ')}`
            )
            .join('\n');
      } else if (entity.actor) {
        contextText = `[TMDB 배우 검색 결과] "${entity.actor}" 배우를 TMDB에서 찾을 수 없음.`;
      }
    }

    // ③ 응답 생성 — gpt-4.1-nano
    const messages = [
      { role: 'system', content: SYSTEM_PROMPT },
      ...history,
      ...(contextText ? [{ role: 'system', content: contextText }] : []),
      { role: 'user', content: text },
    ];

    const gptRes = await openai.chat.completions.create({
      model: 'gpt-4.1-nano',
      messages,
      temperature: 0.7,
    });
    const reply = gptRes.choices[0].message.content;

    // ④ 대화 저장 (로그인 사용자만)
    if (userId) {
      await Conversation.insertMany([
        { userId, role: 'user', content: text },
        { userId, role: 'assistant', content: reply },
      ]);
    }

    res.status(200).json({ success: true, reply });
  } catch (err) {
    console.error('챗봇 오류:', err.message);
    res.status(500).json({ success: false, message: '챗봇 처리 중 오류가 발생했습니다.' });
  }
});

// GET /api/chats/me — 내 대화 기록 조회
router.get('/me', auth, async (req, res) => {
  try {
    const conversations = await Conversation.find({ userId: req.user._id })
      .sort({ createdAt: 1 })
      .limit(50);
    res.status(200).json({ success: true, conversations });
  } catch (err) {
    res.status(400).json({ success: false, message: err.message });
  }
});

module.exports = router;
