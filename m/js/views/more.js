import { signOut } from '../../../assets/js/auth.js';
import { AUTO_LOGIN_PASSWORD, GUEST_LOGIN } from '../../../assets/js/auto-login.js';

function setTheme(theme) {
  const root = document.documentElement;
  root.classList.remove('theme-light', 'theme-dark');
  root.classList.add(theme === 'light' ? 'theme-light' : 'theme-dark');
  try { localStorage.setItem('theme', theme); } catch { /* 저장 불가 환경 */ }
}

export function render(host, ctx) {
  host.innerHTML = `<div class="m-list">
    <a class="m-btn" href="#/members"><span>멤버 추가</span><i class="bi bi-person-plus"></i></a>
    <a class="m-btn" href="#/member-edit"><span>멤버 정보 수정 (닉네임 등)</span><i class="bi bi-person-gear"></i></a>
    <button class="m-btn" id="m-theme" type="button"><span>화면 테마 바꾸기 (다크/라이트)</span><i class="bi bi-sun"></i></button>
    <a class="m-btn" id="m-pc" href="../index.html"><span>PC 버전 보기</span><i class="bi bi-display"></i></a>
    ${(AUTO_LOGIN_PASSWORD || GUEST_LOGIN) ? '' : '<button class="m-btn danger" id="m-signout" type="button"><span>로그아웃</span><i class="bi bi-box-arrow-right"></i></button>'}
  </div>
  <p class="m-ver">모바일 화면 · 단계 1 (뼈대)</p>`;
  host.querySelector('#m-theme').addEventListener('click', () => {
    setTheme(document.documentElement.classList.contains('theme-light') ? 'dark' : 'light');
  });
  host.querySelector('#m-pc').addEventListener('click', () => {
    try { localStorage.setItem('bbc.preferDesktop', '1'); } catch { /* 저장 불가 환경 */ }
  });
  host.querySelector('#m-signout')?.addEventListener('click', async () => {
    try { await signOut(); } catch (error) { ctx.toast(error.message || '로그아웃하지 못했습니다.', 'danger'); }
  });
}
