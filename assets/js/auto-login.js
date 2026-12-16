// 자동 로그인 설정 (로그인 화면 없이 바로 들어가기)
//
// GUEST_LOGIN = true 이면 비밀번호 없이 게스트(익명) 로그인으로 들어갑니다.
//   → Supabase 대시보드에서 "Allow anonymous sign-ins" 를 켜야 동작합니다.
//   → 실패하면 기존 로그인 화면이 나옵니다.
// AUTO_LOGIN_PASSWORD 에 동호회 계정 비밀번호를 넣으면 그 방식으로도 시도합니다. (공개 저장소에 노출되므로 비워 두기를 권장)
export const GUEST_LOGIN = true;
export const AUTO_LOGIN_PASSWORD = '';
