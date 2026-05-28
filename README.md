# 🐠 물집사 (MulZipsa) — 완성본 (Sprint 1~5)

다마고치 감성 어항 관리 PWA. Google Sheets를 DB로 사용.

## 빠른 시작
1. `npm install`
2. Google Cloud Service Account 키를 `credentials.json`으로 이 폴더에 저장
3. `.env.example`을 `.env`로 복사 후 SHEET_ID, JWT_SECRET 입력
4. `npm start` → http://localhost:3000

## JWT_SECRET 생성
node -e "console.log(require('crypto').randomBytes(64).toString('hex'))"

## 전체 기능 (Sprint 1~5)
- 인증: 이메일/비번 회원가입·로그인(bcryptjs+JWT), 게스트 모드(localStorage)
- 어항 메인: 말풍선 5초 회전, XP/레벨, 이끼/수온 디버프
- 퀘스트: 완료+XP, 환수 2차 확인 모달
- 인벤토리: 추가/수정/삭제, 이모지 피커, 단위 혼합 입력, 15% 경고
- 환수 시 박테리아제 자동 -5% 차감
- 설정: 닉네임, 폰트크기 3단계, 다크모드, 알림시간, 디버그 패널
- 출석 스트릭 🔥 + 보너스 XP
- 통계 대시보드
- 🏆 도감/업적 (게스트 로컬 판정 / 회원 서버 판정)
- 👥 친구 어항 (공유코드로 방문, 회원 전용)
- 🥇 전체 랭킹 (회원 전용)
- 하단 탭바 (홈/창고/통계/설정) + 모바일 뒤로가기

## 시트 구조 (8종, 첫 실행 시 자동 생성)
Users, Sessions, Tanks, Routines, Inventory, Settings, Achievements, Friends

## 친구 코드 사용법
설정 옆 통계 → 친구 어항 → 내 코드를 친구에게 공유.
친구가 코드 입력하면 서로 어항 방문 가능.
(코드 = user_id 뒤 8자리 대문자)
