# AI 챗봇

영화 사이트 안내 챗봇입니다.
영화·배우 검색과 일반 대화를 처리하며, TMDB를 실시간 조회(RAG)해 환각을 줄입니다.
로그인 사용자에게는 대화 맥락(context)을 DB에 저장해 세션이 끊겨도 이어집니다.

---

## 구성 파일

| 역할 | 경로 |
|------|------|
| 챗봇 UI (프론트엔드) | `client/src/components/ChatbotWidget/ChatbotWidget.jsx` |
| 서버 라우트 | `server/routes/chat.js` |
| 대화 저장 모델 | `server/models/Conversation.js` |

---

## 전체 흐름

```
사용자 입력
    │
    ▼
ChatbotWidget.jsx
POST /api/chats  { text, history }   (withCredentials)
    │
    ├─ ① NLU (gpt-4.1-mini, JSON 모드) ────────────────────
    │     → { intent: { object }, entity: { title, genre, actor, date_range } }
    │
    ├─ ② RAG — TMDB 조회 ──────────────────────────────────
    │     intent.object === 'movie' → /search/movie 또는 /discover/movie (+상위작 출연진)
    │     intent.object === 'actor' → /search/person
    │
    ├─ ③ 응답 생성 (gpt-4.1-nano) ─────────────────────────
    │     system 프롬프트 + 히스토리 + TMDB 컨텍스트 + 사용자 질문
    │
    └─ ④ 대화 저장 (로그인 사용자만) ──────────────────────
          Conversation 컬렉션에 user/assistant 발화 insert
```

---

## 단계별 상세 설명

### ① NLU — 의도 파악 (gpt-4.1-mini)

- `response_format: { type: 'json_object' }`, `temperature: 0.3`
- 오늘 날짜를 시스템 메시지에 주입해 "이번주", "다음달" 같은 상대 표현 처리
- 반환 형식:

```json
{
  "intent": { "object": "movie" | "actor" | "other" },
  "entity": {
    "title": "영화 제목",
    "genre": "장르명",
    "actor": "배우 이름",
    "date_range": ["YYYY-MM-DD", "YYYY-MM-DD"]
  }
}
```

- 해당 없는 key는 생략됨
- **멀티턴**: 현재 메시지에 엔티티가 없으면 직전 사용자 메시지에서 한 번 재추출해 주제를 이어감

### ② RAG — TMDB 조회

| intent.object | 동작 | TMDB 엔드포인트 |
|---------------|------|----------------|
| movie + title | 제목 검색 + 상위 결과 출연진 조회 | `/search/movie`, `/movie/{id}/credits` |
| movie + genre/date_range | 인기순 발견 | `/discover/movie` |
| actor | 인물 검색 | `/search/person` |
| other | TMDB 조회 없음 | - |

- 장르명 → TMDB 장르 ID 변환: `GENRE_MAP` (예: 액션 28, 코미디 35, SF 878 …)
- `date_range` → `primary_release_date.gte` / `.lte`
- 영화 최대 5건, 배우 최대 3건 추출, `language: 'ko-KR'`
- 검색 결과가 없으면 컨텍스트에 "[찾을 수 없음]"을 명시해 **없는 줄거리·평점을 지어내지 않도록** 유도

### ③ 응답 생성 (gpt-4.1-nano)

- `temperature: 0.7`
- `messages = [system 프롬프트, ...히스토리, (TMDB 컨텍스트), 사용자 질문]`
- system 프롬프트는 "영화 사이트 MovieApp의 안내 챗봇" 역할과,
  TMDB 결과 기반으로만 답하고 없는 정보는 지어내지 말라는 규칙을 포함

### ④ 대화 히스토리 — 컨텍스트 유지

| 상태 | 동작 |
|------|------|
| 비로그인 | DB 저장 안 함 — 클라이언트가 보낸 `history`(최근 8개)만 사용 |
| 로그인 | `Conversation`에서 최근 10개 로드 + 새 user/assistant 발화 저장 |

- 로그인 판별: `req.cookies.w_auth` → `User.findByToken`
- MongoDB가 불안정해도 비로그인으로 폴백 (그레이스풀 디그레이드)
- `OPENAI_API_KEY`가 없으면 503 반환 (서버 자체는 계속 동작)

---

## API 엔드포인트

| 메서드 | URL | 인증 | 설명 |
|--------|-----|------|------|
| POST | `/api/chats` | 선택 (쿠키 있으면 대화 저장) | 질문 전송 및 응답 수신 |
| GET | `/api/chats/me` | auth | 내 대화 기록 조회 (최근 50) |

**요청 바디:**
```json
{ "text": "이번주 개봉하는 액션 영화 추천해줘", "history": [] }
```

**응답:**
```json
{ "success": true, "reply": "..." }
```

---

## 프론트엔드 — ChatbotWidget.jsx

- 우하단 플로팅 토글 버튼 + 360×480 패널 (Ant Design)
- 헤더 타이틀: `"MovieApp AI"`
- 초기 메시지: `"안녕하세요! MovieApp 챗봇입니다. 영화 추천이나 배우 정보를 물어보세요."`
- 로그인 사용자에게는 헤더에 "대화 저장 중" 표시
- 인삿말을 제외한 최근 8개 메시지를 `history`로 함께 전송, `withCredentials: true`

---

## 모델 선택 이유

| 모델 | 용도 | 이유 |
|------|------|------|
| gpt-4.1-mini | NLU (의도·엔티티 추출) | 정확한 JSON 구조화 출력 필요 |
| gpt-4.1-nano | 자연어 응답 생성 | 속도·비용 최적화, 응답 문장은 작은 모델로도 충분 |

---

## 데이터 모델 — Conversation

| 필드 | 타입 | 비고 |
|------|------|------|
| `userId` | ObjectId | `ref: 'User'`, required |
| `role` | String | `'user'` \| `'assistant'` |
| `content` | String | required |
| `createdAt` / `updatedAt` | Date | `timestamps: true` |

---

## 필요한 환경변수

| 변수 | 용도 |
|------|------|
| `OPENAI_API_KEY` | 챗봇 (미설정 시 챗봇만 비활성, 서버는 동작) |
| `TMDB_API_KEY` | 서버 측 TMDB 조회 (RAG용) |
