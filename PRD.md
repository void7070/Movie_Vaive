# PRD (Product Requirements Document)

## 프로젝트 개요

프로젝트명: MERN Stack Movie App Boilerplate  
목적: TMDB(The Movie Database) API를 활용한 영화 검색 및 즐겨찾기 관리 풀스택 웹 애플리케이션  
대상 사용자: 영화를 탐색하고, 관심 영화를 즐겨찾기로 관리하고 싶은 일반 사용자  

---

## 목표 (Goals)

- MERN 스택(MongoDB, Express, React, Node.js)의 기본 구조를 학습하고 실습할 수 있는 보일러플레이트 제공
- JWT 기반 인증 시스템 구현 (회원가입 / 로그인 / 로그아웃)
- TMDB API 연동을 통한 실시간 영화 데이터 표시
- 로그인된 사용자의 즐겨찾기 영화 관리 기능 제공
- 단일 코드베이스에서 개발/운영 환경 분리 구조 실습

---

## 기술 스택 (Tech Stack)

### Backend
| 항목 | 기술 | 버전 |
|------|------|------|
| 런타임 | Node.js | 10.16.0 |
| 웹 프레임워크 | Express | ^4.17.1 |
| 데이터베이스 | MongoDB (Atlas) | Cloud |
| ODM | Mongoose | ^5.4.20 |
| 인증 | JSON Web Token (JWT) | ^8.5.1 |
| 비밀번호 해시 | bcrypt | ^3.0.6 |
| CORS | cors | ^2.8.5 |
| 개발 도구 | nodemon, concurrently | - |

### Frontend
| 항목 | 기술 | 버전 |
|------|------|------|
| UI 라이브러리 | React | ^16.8.6 |
| 상태 관리 | Redux + redux-thunk + redux-promise | ^4.0.0 |
| 라우팅 | React Router DOM | ^5.0.1 |
| UI 컴포넌트 | Ant Design | ^3.24.1 |
| HTTP 클라이언트 | Axios | ^0.19.2 |
| 폼 관리 | Formik + Yup | ^1.5.8 / ^0.27.0 |
| 아이콘 | react-icons | ^3.7.0 |
| 날짜 유틸 | moment.js | ^2.24.0 |

### 외부 API
| 항목 | 서비스 |
|------|--------|
| 영화 데이터 | TMDB (The Movie Database) API v3 |
| 사용자 아바타 | Gravatar identicon |

---

## 아키텍처

```
클라이언트 (React, Port 3000)
        ↓ /api/* (개발환경 proxy)
서버 (Express, Port 5000)
        ↓
MongoDB Atlas (Cloud DB)
        ↓
TMDB API (클라이언트에서 직접 호출)
```

### 디렉토리 구조
```
boilerplate-mern-stack-master/
├── server/
│   ├── config/          # 환경별 DB 설정 (dev.js / prod.js / key.js)
│   ├── middleware/       # JWT 인증 미들웨어 (auth.js)
│   ├── models/           # MongoDB 스키마 (User.js, Favorite.js)
│   ├── routes/           # API 라우터 (users.js, favorite.js)
│   └── index.js          # 서버 엔트리 포인트
└── client/
    └── src/
        ├── _actions/     # Redux 액션 크리에이터
        ├── _reducers/    # Redux 리듀서
        ├── components/
        │   └── views/    # 페이지 컴포넌트
        ├── hoc/          # Higher-Order Components (인증 보호)
        └── index.js      # React 엔트리 포인트
```

---

## 기능 목록 (Feature List)

### 인증 (Authentication)
- 회원가입: 이름, 성, 이메일, 비밀번호 입력 → bcrypt 해시 저장 → 로그인 페이지로 리다이렉트
- 로그인: 이메일 + 비밀번호 → JWT 토큰 발급 → 쿠키(`w_auth`, `w_authExp`) 저장
- 로그아웃: 서버에서 토큰 초기화 → 쿠키 삭제
- 인증 상태 확인: 앱 초기 로드 시 `GET /api/users/auth` 호출 → Redux 상태 갱신
- 라우트 보호: HOC(`hoc/auth.js`)로 인증/비인증/관리자 접근 제어

### 영화 탐색 (Movie Discovery)
- 인기 영화 목록: TMDB `/movie/popular` API → 카드 그리드 형태로 표시
- 페이지네이션: "Load More" 버튼으로 추가 영화 로드
- 히어로 이미지: 첫 번째 영화의 backdrop 이미지를 배너로 표시
- 영화 상세 페이지: TMDB `/movie/{id}` + `/movie/{id}/credits` 호출 → 상세 정보 및 출연진 표시
- 출연진 토글: "Cast" 섹션 펼치기/접기

### 즐겨찾기 (Favorites)
- 즐겨찾기 추가: 영화 상세 페이지에서 버튼 클릭 → DB에 저장
- 즐겨찾기 제거: 즐겨찾기 목록 또는 영화 상세에서 제거
- 즐겨찾기 수 표시: 영화별 즐겨찾기한 사용자 수 카운트
- 즐겨찾기 목록: 로그인한 사용자의 즐겨찾기 영화 테이블 표시 (포스터 팝오버 포함)
- 즐겨찾기 중복 방지: 이미 즐겨찾기한 영화 버튼 상태 변경

### UI/UX
- 반응형 네비게이션: 모바일용 드로어 메뉴 지원
- 조건부 메뉴 표시: 로그인 여부에 따라 메뉴 항목 변경 (Login/Signup ↔ Logout)
- 폼 유효성 검사: Formik + Yup을 이용한 클라이언트 측 검증

---

## API 명세 (API Specification)

### 사용자 (Users)
| Method | Endpoint | 인증 필요 | 설명 |
|--------|----------|-----------|------|
| GET | `/api/users/auth` | O | 현재 인증된 사용자 정보 조회 |
| POST | `/api/users/register` | X | 회원가입 |
| POST | `/api/users/login` | X | 로그인, 쿠키 발급 |
| GET | `/api/users/logout` | O | 로그아웃, 토큰 초기화 |

### 즐겨찾기 (Favorites)
| Method | Endpoint | 설명 |
|--------|----------|------|
| POST | `/api/favorite/favoriteNumber` | 영화별 즐겨찾기 수 조회 |
| POST | `/api/favorite/favorited` | 특정 사용자의 즐겨찾기 여부 확인 |
| POST | `/api/favorite/addToFavorite` | 즐겨찾기 추가 |
| POST | `/api/favorite/removeFromFavorite` | 즐겨찾기 제거 |
| POST | `/api/favorite/getFavoredMovie` | 사용자의 즐겨찾기 목록 조회 |

---

## 데이터 모델 (Data Models)

### User
```
name        String (max 50)
email       String (unique, trimmed)
password    String (min 5, bcrypt 해시)
lastname    String (max 50)
role        Number (0=일반유저, 1=관리자, default: 0)
image       String (아바타 URL)
token       String (JWT 토큰)
tokenExp    Number (토큰 만료 timestamp)
```

### Favorite
```
userFrom    ObjectId (ref: User)
movieId     String (TMDB 영화 ID)
movieTitle  String
moviePost   String (포스터 이미지 경로)
movieRunTime String
createdAt   Date (자동 생성)
updatedAt   Date (자동 갱신)
```

---

## 라우트 접근 제어

| 경로 | 접근 제어 | 설명 |
|------|-----------|------|
| `/` | 공개 | 인기 영화 목록 |
| `/login` | 비로그인만 | 이미 로그인 시 `/`로 리다이렉트 |
| `/register` | 비로그인만 | 이미 로그인 시 `/`로 리다이렉트 |
| `/movie/:movieID` | 공개 | 영화 상세 페이지 |
| `/favorite` | 로그인 필수 | 즐겨찾기 목록 |

---

## 환경 설정

### 개발 환경
```bash
# 서버 의존성 설치 (루트)
npm install

# 클라이언트 의존성 설치
cd client && npm install

# 동시 실행 (서버 5000 + 클라이언트 3000)
npm run dev
```

### 운영 환경
```bash
# 환경변수 설정 필요
NODE_ENV=production
MONGO_URI=<MongoDB Atlas 연결 문자열>
PORT=5000

# 클라이언트 빌드
cd client && npm run build

# 서버 실행 (클라이언트 정적 파일 함께 서빙)
npm start
```

---

## 알려진 문제 및 개선 필요 사항

### 보안
- [ ] 하드코딩된 MongoDB 연결 문자열 (`server/config/dev.js`) → `.env` 파일로 분리 필요
- [ ] JWT 시크릿 키 `'secret'` 하드코딩 → 환경변수로 분리 필요
- [ ] 서버 라우트에 입력값 유효성 검사 없음 → express-validator 등 도입 필요
- [ ] 레이트 리미팅 없음 → express-rate-limit 도입 필요

### 코드 품질
- [ ] `user_reducer.js`의 `loginSucces` 오타 (Success 's' 누락)
- [ ] `favorite.js` 라우트에 `removeFromFavorite` 핸들러 중복
- [ ] 에러 처리 미들웨어 없음
- [ ] 서버 사이드 로깅 시스템 없음

### 의존성
- [ ] React 16 → React 18 마이그레이션 고려
- [ ] Ant Design 3.x → 5.x 마이그레이션 고려
- [ ] class 컴포넌트 없이 Hooks 기반 코드로 일관성 유지
