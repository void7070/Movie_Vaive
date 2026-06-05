# 오디오 해설 (Audio Commentary) — 구조 및 작동 원리

영화 상세 페이지에서 줄거리·제작 비화·감독 코멘터리 등을 음성으로 제공하는 기능입니다.
관리자가 해설 스크립트(텍스트)를 저장하면 서버가 Google Cloud TTS로 MP3를 생성하고,
사용자는 영화 페이지에서 해당 음성을 재생합니다.

---

## 구성 파일

| 역할 | 경로 |
|------|------|
| 해설 섹션 컨테이너 | `client/src/components/views/MovieDetail/CommentarySection/CommentarySection.jsx` |
| 오디오 플레이어 | `client/src/components/views/MovieDetail/CommentarySection/CommentaryAudioPlayer.jsx` |
| 서버 라우트 | `server/routes/commentary.js` |
| DB 모델 | `server/models/Commentary.js` |
| 정적 미디어 서빙 | `server/index.js` (`/media`) |

---

## 데이터 모델 (Commentary)

| 필드 | 타입 | 비고 |
|------|------|------|
| `movieId` | String | required, unique |
| `movieTitle` | String | |
| `script` | String | 해설 스크립트 텍스트 (기본값 `''`) |
| `audioPath` | String | 생성된 MP3 파일명 (기본값 `''`) |
| `createdAt` / `updatedAt` | Date | `timestamps: true` |

---

## 전체 흐름

### 관리자 — 해설 생성 (인증 + 관리자 권한 필요)

```
① 스크립트 저장
   POST /api/commentaries/:movieId        (auth, role !== 0)
   body: { script, movieTitle }
   → movieId 기준으로 Commentary upsert

② 오디오 생성
   POST /api/commentaries/:movieId/generate   (auth, role !== 0)
   → 저장된 script를 Google Cloud TTS로 합성
   → server/media/commentary-<movieId>.mp3 로 저장
   → commentary.audioPath 갱신
```

### 사용자 — 해설 재생

```
영화 상세 페이지 (/movie/:movieId)
   │
   ├─ GET /api/commentaries/:movieId   → commentary (없으면 null)
   │
   └─ CommentarySection
         ├─ audioPath 있음 → <audio> 재생 + 재생 속도 선택
         └─ 없음          → "아직 오디오 해설이 등록되지 않았습니다."
```

---

## 컴포넌트별 역할

### CommentarySection.jsx

해설 섹션의 최상위 컨테이너.

- 재생 속도 상태 관리 (`playbackRate`, 기본값 `1.0`)
- 속도 옵션: `0.5 / 0.75 / 1.0 / 1.25 / 1.5 / 2.0`
- `commentary`, `playbackRate`를 `CommentaryAudioPlayer`에 props로 전달
- `commentary`가 없으면(`null`) 아무것도 렌더링하지 않음

### CommentaryAudioPlayer.jsx

서버에 저장된 MP3를 스트리밍 재생.

- `BASE_URL = process.env.REACT_APP_SERVER_URL || 'http://localhost:5000'`
- 재생 소스: `${BASE_URL}/media/${commentary.audioPath}`
- `script`가 있으면 텍스트도 함께 표시
- `audioPath`가 없으면 "아직 오디오 해설이 등록되지 않았습니다." 표시
- 재생 속도는 `useEffect`로 `audioRef.current.playbackRate`에 즉시 반영

---

## API 엔드포인트

| 메서드 | URL | 인증 | 설명 |
|--------|-----|------|------|
| GET | `/api/commentaries/:movieId` | - | 해설 조회 (없으면 `commentary: null`) |
| POST | `/api/commentaries/:movieId` | auth + 관리자 | 스크립트 저장 (upsert) |
| POST | `/api/commentaries/:movieId/generate` | auth + 관리자 | TTS로 MP3 생성 |

- 관리자 판별: `req.user.role !== 0` (일반 사용자 `role === 0`이면 403)
- 응답 형식: `{ success: true/false, ... }`

---

## Google Cloud TTS 설정

- 언어: `languageCode: 'ko-KR'`
- 음성 모델: `ko-KR-Chirp3-HD-Kore` (고품질 한국어 HD 음성)
- 출력 포맷: `audioEncoding: 'MP3'`
- 다른 음성 옵션: Aoede, Kore, Leda, Orus, Puck (Google Chirp3-HD 계열)
- 영어 영화 해설이 필요하면 `languageCode: 'en-US'`로 변경
- `TextToSpeechClient`는 모듈 로드 시점에 생성되므로 `GOOGLE_APPLICATION_CREDENTIALS`(서비스 계정 JSON 경로)가 설정돼 있어야 함
- 생성 파일은 `server/media/`에 저장되며 `/media` 정적 경로로 서빙

---

## 필요한 환경변수

| 변수 | 위치 | 용도 |
|------|------|------|
| `REACT_APP_SERVER_URL` | `client/.env` | 오디오 파일 URL 기준 (없으면 `localhost:5000`) |
| `GOOGLE_APPLICATION_CREDENTIALS` | 서버 환경변수 | Google TTS 서비스 계정 인증 |

---

## 알려진 한계 / 향후 개선

| 항목 | 현황 |
|------|------|
| 스크립트 변경 시 자동 재생성 | 미지원 — 스크립트 저장 후 `generate`를 다시 호출해야 MP3가 갱신됨 |
| 언어 선택 (한/영) | 현재 단일 언어(`ko-KR`) 고정. 언어별 스크립트 필드 추가 후 확장 가능 |
| 파일 경로 관리 | 음성 파일은 파일시스템(`server/media/`)에 저장, DB에는 파일명(`audioPath`)만 보관 |
