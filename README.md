# 뉴콘텐츠능력개발원 홈페이지

AI영상콘텐츠제작전문가 1급/2급 자격증 발급기관의 공식 홈페이지입니다.

## 기술 스택

- **Frontend**: HTML/CSS/JavaScript (Vanilla, MPA)
- **Auth/DB**: Firebase Auth + Firestore
- **Image Storage**: Cloudinary (unsigned upload)
- **Design System**: KQC Design System 기반
- **Font/Icons**: Pretendard, Tabler Icons (CDN)

## 빠른 시작

### 1. 로컬 실행

`index.html`을 정적 웹서버로 서빙해야 합니다 (Firebase ESM 모듈은 `file://` 프로토콜에서 동작하지 않음).

```bash
# Python 3
python -m http.server 8080

# Node.js (npx)
npx serve -p 8080

# VSCode Live Server 확장도 가능
```

브라우저에서 `http://localhost:8080` 접속.

### 2. Firebase 설정

`js/firebase-config.js`에 이미 Firebase 프로젝트 설정이 입력되어 있습니다.

**필수 설정**:
1. Firebase 콘솔(https://console.firebase.google.com) → `n8n-gpters` 프로젝트
2. **Authentication → 로그인 방법** 활성화:
   - 이메일/비밀번호
   - Google
3. **Firestore Database**:
   - 데이터베이스 생성 (asia-northeast3 권장)
   - **규칙 탭에 `firestore.rules` 내용 붙여넣기**

### 3. Cloudinary 설정

`js/cloudinary-config.js`에 클라우드명(dkifrgwde)과 preset(bacodi01)이 입력되어 있습니다.

**필수 확인**:
- Cloudinary 콘솔 → Settings → Upload → `bacodi01` preset이 **Unsigned** 모드인지 확인
- (권장) Folder: `applications`, Allowed formats: `jpg, png, jpeg`, Max file size: `5MB`

### 4. 첫 관리자 계정 생성

1. 로컬에서 `pages/login.html` → 회원가입으로 계정 생성
2. Firebase 콘솔 → Firestore → `users/{uid}` 문서 열기
3. `role` 필드 값을 `student` → `admin`으로 변경
4. 사이트 새로고침하면 헤더에 [관리자] 메뉴 표시

### 5. 시드 데이터 입력

관리자 페이지(`pages/admin.html`)에서:
- **자격증 관리** 탭 → `[기본 자격증 생성]` 버튼 (1급/2급 자격증 추가)
- **프로그램 관리** 탭 → `[시드 데이터 생성]` 버튼 (4개 프로그램 추가)

## 프로젝트 구조

```
project0509/
├── index.html                  # 메인
├── pages/
│   ├── about.html              # 기관소개
│   ├── certifications.html     # 자격증안내
│   ├── programs.html           # 교육프로그램
│   ├── apply.html              # 자격증신청 (로그인 필요)
│   ├── login.html              # 로그인 + 회원가입
│   ├── mypage.html             # 마이페이지 (로그인 필요)
│   └── admin.html              # 관리자 (admin 권한 필요)
├── css/
│   └── style.css               # 디자인 시스템 + 사이트 스타일
├── js/
│   ├── firebase-config.js      # Firebase 초기화
│   ├── cloudinary-config.js    # Cloudinary 업로드
│   ├── auth.js                 # 인증 모듈
│   ├── header.js               # 공통 헤더/푸터
│   ├── common.js               # 유틸 (포맷, 토스트 등)
│   ├── apply.js                # 자격증 신청 로직
│   ├── mypage.js               # 마이페이지 로직
│   └── admin.js                # 관리자 대시보드 로직
├── firestore.rules             # Firestore 보안 규칙
├── design-system-kqc.html      # 참조 디자인 시스템
├── firebase_apikey.txt         # Firebase 자격증명 (참조)
└── cloudinary_info.txt         # Cloudinary 정보 (참조)
```

## 데이터 모델 (Firestore)

| 컬렉션 | 용도 | 주요 필드 |
|--------|------|-----------|
| `users` | 회원 | email, name, phone, role(student/admin) |
| `certifications` | 자격증 마스터 | name, level, examFee, examMethod |
| `programs` | 교육 프로그램 | title, level, targetCertId, price, duration |
| `applications` | 자격증 신청 | userId, certId, programId, profileImageUrl, status |

## 기능 검증 시나리오

1. ✅ 회원가입(이메일/Google) → 자동 로그인
2. ✅ 자격증 신청 → 사진 업로드(Cloudinary) → Firestore 저장
3. ✅ 마이페이지에서 신청 내역 status: pending 확인
4. ✅ 관리자 → 신청 상세 → 승인/거부 → 사용자 마이페이지에 반영
5. ✅ 관리자 → 자격증/프로그램 CRUD → 공개 페이지에 반영
6. ✅ 비로그인 접근: apply.html → login.html 리다이렉트
7. ✅ 일반회원이 admin.html 접근 시 차단

## 기관 정보

- **기관명**: 뉴콘텐츠능력개발원
- **대표**: 김미영
- **연락처**: 063-717-1001
- **이메일**: dpham@nate.com
- **주소**: 전북특별자치도 전주시 완산구 기린대로 219
- **발급 자격증**: AI영상콘텐츠제작전문가 1급, 2급
