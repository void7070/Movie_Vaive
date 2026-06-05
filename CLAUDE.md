# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

이 파일은 Claude Code가 이 프로젝트에서 작업할 때 따라야 할 규칙·컨벤션·아키텍처를 정의합니다.
**응답·주석·커밋 메시지는 한국어로 작성합니다.**

---

## 역할 (Role)

MERN 스택(Express + MongoDB + React + Redux) 풀스택 개발자.
학습 목적의 보일러플레이트이므로 **코드의 명확성·이해 용이성**이 최우선입니다.

---

## 실행 명령어

```bash
# 의존성 설치 (루트 + 클라이언트 각각)
npm install && cd client && npm install && cd ..

# 개발 (서버 5000 + 클라이언트 3000 동시)
npm run dev

# 서버만 (nodemon hot reload)
npm run backend

# 클라이언트만
npm run frontend

# 프로덕션 빌드
cd client && npm run build

# 프로덕션 서버 (빌드된 client/build를 정적 서빙)
npm start   # NODE_ENV=production 필요
```

- **테스트 러너는 구성되어 있지 않습니다.** 서버에 테스트가 없고, 클라이언트는 CRA 기본 `react-scripts test`만 존재합니다(작성된 테스트 파일 없음).
- 클라이언트는 `react-scripts 3.x`를 쓰므로 최신 Node에서 `NODE_OPTIONS=--openssl-legacy-provider`가 **반드시** 필요합니다. 이미 `client/package.json`의 start/build 스크립트에 `cross-env`로 주입되어 있으니 react-scripts를 직접 호출하지 말고 npm 스크립트를 사용하세요.
- 클라이언트→서버 호출은 `client/package.json`의 `"proxy": "http://localhost:5000"`로 프록시됩니다. 그래서 프론트 코드는 `/api/...` 상대경로만 사용합니다.

---

## 아키텍처 (Big Picture)

### 요청 흐름
```
React (3000) ──proxy──▶ Express (5000) ──▶ MongoDB Atlas (mongoose)
                          │
                          ├─▶ TMDB API        (영화/배우/리뷰 데이터)
                          ├─▶ OpenAI API      (챗봇 NLU + 응답)
                          └─▶ Google Cloud TTS (오디오 해설 생성)
```

서버 엔트리 `server/index.js`가 마운트하는 라우트:
- `/api/users` — 인증(회원가입/로그인/로그아웃/auth)
- `/api/favorite` — 즐겨찾기 CRUD
- `/api/chats` — AI 챗봇
- `/api/commentaries` — 오디오 해설(관리자)
- `/media` — `server/media/`의 생성된 MP3 정적 서빙

### ⚠️ 두 가지 API 호출 패턴이 공존함 (가장 중요)
CLAUDE.md의 옛 규칙과 달리, **모든 axios 호출이 `_actions/`를 거치지 않습니다.** 실제 코드는 두 경로로 나뉩니다:

1. **Redux 경로 — 인증(user)에만 사용**
   `_actions/user_actions.js` → `redux-promise` 미들웨어 → `_reducers/user_reducer.js`.
   `redux-promise`가 `payload`의 Promise를 자동 resolve하므로 액션 크리에이터가 axios Promise를 그대로 `payload`에 넣습니다. (thunk도 설치돼 있으나 현재 미사용.)

2. **컴포넌트 직접 axios — 그 외 전부**
   즐겨찾기, 챗봇, 해설, TMDB 조회는 **컴포넌트 안에서 직접 `axios`를 호출**합니다(예: `MovieDetail/index.js`, `ChatbotWidget.jsx`). Redux를 거치지 않습니다.
   → 기존 컴포넌트를 수정할 때는 그 컴포넌트가 이미 쓰는 패턴을 따르세요. 즐겨찾기/챗봇 로직을 굳이 `_actions/`로 옮기지 마세요(요청 범위 밖).

엔드포인트 상수는 항상 `client/src/components/Config.js`에서 import (`USER_SERVER`, `FAVORITE_SERVER`, `CHAT_SERVER`, `COMMENTARY_SERVER`, `API_URL`, `API_KEY`, `IMAGE_BASE_URL`). URL 하드코딩 금지.

### 인증 (JWT in HTTP-Only 쿠키)
```
로그인 → User.generateToken() (jwt, 1일) → DB의 user.token에 저장
       → 쿠키 w_auth(JWT), w_authExp(만료 epoch초) 설정
보호 라우트 → middleware/auth.js → req.cookies.w_auth → User.findByToken() → req.user 주입
프론트 라우트 가드 → hoc/auth.js(authUser dispatch). 3번째 인자 adminRoute로 관리자 전용 처리
```
- **권한(role)**: `role === 0` 일반 사용자, `role !== 0` 관리자. `/api/users/auth` 응답의 `isAdmin = role !== 0`. 서버 관리자 라우트는 `req.user.role === 0`이면 403.
- `findByToken`은 토큰 검증 실패 시 예외 대신 `null` 반환.

### 챗봇 파이프라인 (`server/routes/chat.js`)
3단계: **① NLU → ② RAG → ③ 응답 생성**
1. `extractIntent` — `gpt-4.1-mini`(JSON 모드)로 intent(movie/actor/other)·entity(title/genre/actor/date_range) 추출.
2. `fetchMovieContext`/`fetchActorContext` — TMDB search/discover로 컨텍스트 조회(`GENRE_MAP`으로 장르명→ID 변환, 상위 결과의 출연진까지 조회). 결과 없으면 "[찾을 수 없음]"을 명시해 환각 방지.
3. `gpt-4.1-nano` — system 프롬프트 + 히스토리 + TMDB 컨텍스트로 최종 답변.
- **멀티턴**: 현재 메시지에 엔티티가 없으면 직전 사용자 메시지에서 한 번 재추출해 주제 이어감.
- **히스토리**: 로그인 사용자는 `Conversation`(DB)에서, 비로그인은 클라이언트가 보낸 `history`에서. 로그인 사용자만 대화 저장.
- **그레이스풀 디그레이드**: `OPENAI_API_KEY` 없으면 503, MongoDB 불안정해도 비로그인으로 계속 진행.

### 오디오 해설 (`server/routes/commentary.js`) — 관리자 전용
`POST /:movieId`로 스크립트 저장 → `POST /:movieId/generate`로 Google Cloud TTS(`ko-KR-Chirp3-HD-Kore`, MP3) 합성 → `server/media/commentary-<movieId>.mp3`로 저장 → `/media`로 서빙. `Commentary` 모델에 `script`/`audioPath` 보관.
- `TextToSpeechClient`는 모듈 로드 시점에 생성되므로 `GOOGLE_APPLICATION_CREDENTIALS`(서비스 계정 JSON 경로)가 설정돼 있어야 서버가 정상 동작합니다.

### 데이터 모델 (`server/models/`)
`User`(role 기반, pre-save bcrypt 해싱, token/tokenExp), `Favorite`(movieId/userFrom 등 문자열), `Commentary`(movieId unique, script, audioPath), `Conversation`(userId/role[user|assistant]/content, timestamps).

---

## 환경변수 (`.env`, 루트)

`.env.example` 참고. 서버는 `dotenv`로 로드, `server/config/key.js`가 dev/prod 분기(둘 다 `process.env.MONGO_URI` 사용).

| 변수 | 용도 |
|------|------|
| `MONGO_URI` | MongoDB Atlas 연결 |
| `JWT_SECRET` | JWT 서명 |
| `PORT` | 서버 포트(기본 5000) |
| `OPENAI_API_KEY` | 챗봇(없으면 챗봇만 비활성, 서버는 동작) |
| `TMDB_API_KEY` | 서버 측 TMDB 조회(챗봇 RAG용) |
| `GOOGLE_APPLICATION_CREDENTIALS` | Google TTS 서비스 계정 JSON 경로 |

---

## 코딩 컨벤션

### 공통
- 2 스페이스 들여쓰기, 작은따옴표(JSX 속성 제외), 세미콜론 항상, 줄 끝 공백 제거, UTF-8.

### 서버 (Node)
- `const` 우선, 재할당 시만 `let`. **`var` 금지.**
- callback 대신 async/await. 에러는 `try-catch`로 처리.
- 응답 형식 통일: `res.status(코드).json({ success: true/false, ... })`. 보호 라우트엔 `auth` 미들웨어.
- 민감정보 하드코딩 금지 — `process.env.X`만 사용.

### 클라이언트 (React)
- 함수형 컴포넌트 + Hooks만. **클래스 컴포넌트 신규 작성 금지.**
- 컴포넌트 파일 PascalCase(`MovieCard.js`), 페이지는 폴더 + `index.js`(`MovieDetail/index.js`). 컴포넌트 1개 = 파일 1개.
- Redux user 상태 변경은 액션→리듀서 경로로만(직접 state 변경 금지).

### 네이밍
| 유형 | 컨벤션 | 예시 |
|------|--------|------|
| React 컴포넌트 | PascalCase | `MovieCard.js` |
| 페이지 | 폴더+`index.js` | `LandingPage/index.js` |
| Redux 액션/리듀서 | camelCase + suffix | `user_actions.js`, `user_reducer.js` |
| 서버 모델 | PascalCase | `User.js` |
| 서버 라우트 | camelCase | `favorite.js` |

### 의존성 주의
- **Ant Design 3.x** (4/5.x와 API 다름), **React 16.8.6**(Hooks O, Concurrent/Suspense X).
- 서버 **mongoose 7.x**, **openai 4.x** SDK(`new OpenAI({apiKey})`, `openai.chat.completions.create`).
- 서버/클라이언트 axios 버전이 다름(서버 1.x, 클라 0.19.2).

---

## 보안 — 현재 상태

> 옛 CLAUDE.md가 경고하던 하드코딩(`dev.js` DB 자격증명, `index.js` JWT `'secret'`)은 **이미 환경변수로 이전되어 해결됨**. `user_reducer.js`의 `loginSucces` 오타와 `favorite.js`의 중복 핸들러도 **해결됨**. 아래만 남아 있습니다.

- TMDB `API_KEY`는 `client/.env`의 `REACT_APP_TMDB_API_KEY`로 주입됩니다(`client/src/components/Config.js`). `client/.env`는 `.gitignore` 처리되며, 새 환경에서는 `client/.env.example`을 복사해 값을 채워야 합니다. 단, CRA 특성상 빌드 시 번들에 박혀 브라우저에는 여전히 노출되므로, 완전한 은닉이 필요하면 백엔드 프록시로 전환하세요(서버엔 이미 `TMDB_API_KEY` 존재).
- JWT는 HTTP-Only 쿠키(`w_auth`)로만 전달 — localStorage 사용 금지.
- 비밀번호는 응답에 절대 포함하지 말 것. bcrypt 해싱(pre-save).
- `.env`는 `.gitignore`에 포함됨 — **커밋 금지.**

---

## 응답 규칙

1. **코드 수정 전 파일 먼저 읽기.**
2. **요청된 범위만 수정** — 요청 없는 리팩토링/스타일 변경/주석 추가 금지.
3. 변경 이유를 간결히 설명, **파일 경로·라인 번호 포함**(예: `server/routes/chat.js:121`).
4. 보안 문제(하드코딩 크리덴셜 등) 발견 시 즉시 언급.
5. 한국어로 응답.

### 절대 하지 말 것
- `var` 사용 / 클래스 컴포넌트 신규 작성 / 응답에 비밀번호 포함
- `node_modules/`, `client/build/`(빌드 결과물) 직접 수정 / `.env` 커밋

---

## 자주 참조하는 파일

| 역할 | 경로 |
|------|------|
| 서버 엔트리·라우트 마운트 | `server/index.js` |
| 인증 미들웨어 | `server/middleware/auth.js` |
| User 모델(JWT/bcrypt) | `server/models/User.js` |
| 챗봇(NLU→RAG→응답) | `server/routes/chat.js` |
| 해설/TTS(관리자) | `server/routes/commentary.js` |
| 즐겨찾기 라우트 | `server/routes/favorite.js` |
| DB 설정 분기 | `server/config/key.js` |
| 앱 라우터 | `client/src/components/App.js` |
| API 상수 | `client/src/components/Config.js` |
| 라우트 가드 HOC | `client/src/hoc/auth.js` |
| 유저 액션/리듀서 | `client/src/_actions/user_actions.js`, `_reducers/user_reducer.js` |
| 영화 상세(즐겨찾기·해설·리뷰 통합) | `client/src/components/views/MovieDetail/index.js` |
| 챗봇 위젯 | `client/src/components/ChatbotWidget/ChatbotWidget.jsx` |
