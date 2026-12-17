import { SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY } from '../../assets/js/config.js';
import { getSession, mountLoginOverlay, onAuthChanged } from '../../assets/js/auth.js';
import { loadAll } from '../../assets/js/data.js';
import { today } from '../../assets/js/util.js';

// 기존 data.js 는 'assets/data/...' 를 현재 페이지 기준 상대 경로로 불러온다.
// m/ 아래에서는 ../ 를 붙여 PC 사이트와 같은 파일을 읽도록 보정한다. (PC 파일은 수정하지 않음)
const nativeFetch = window.fetch.bind(window);
window.fetch = (input, init) => (typeof input === 'string' && input.startsWith('assets/')
  ? nativeFetch(`../${input}`, init)
  : nativeFetch(input, init));

const ROUTES = {
  home: { title: '홈', load: () => import('./views/home.js') },
  input: { title: '경기입력', load: () => import('./views/input.js') },
  rank: { title: '랭킹', load: () => import('./views/rank.js') },
  analysis: { title: '분석', load: () => import('./views/analysis.js') },
  more: { title: '더보기', load: () => import('./views/more.js') },
  members: { title: '멤버 추가', tab: 'more', load: () => import('./views/members.js') },
  'member-edit': { title: '멤버 정보 수정', tab: 'more', load: () => import('./views/member-edit.js') },
};

const host = document.querySelector('#m-content');
const titleEl = document.querySelector('#m-title');
let data = null;
let currentSeason = null;
let booted = false;
let renderToken = 0;

// 모바일 주소로 직접 들어왔다면 PC 버전 고정 선택은 해제한다.
try { localStorage.removeItem('bbc.preferDesktop'); } catch { /* 저장 불가 환경 */ }

export function toast(message, type = 'info') {
  let stack = document.querySelector('.toast-stack');
  if (!stack) { stack = document.createElement('div'); stack.className = 'toast-stack'; document.body.append(stack); }
  const node = document.createElement('div');
  node.className = `app-toast ${type}`;
  node.textContent = String(message);
  stack.append(node);
  window.setTimeout(() => node.remove(), 2800);
}

function routeKey() {
  const key = (location.hash.replace(/^#\/?/, '') || 'home').split('?')[0];
  return ROUTES[key] ? key : 'home';
}

function showSkeleton() {
  host.innerHTML = '<div class="m-skel"></div><div class="m-skel"></div><div class="m-skel short"></div>';
}

async function render() {
  if (!data) return;
  const key = routeKey();
  const token = ++renderToken;
  titleEl.textContent = ROUTES[key].title;
  document.title = `BBC - ${ROUTES[key].title}`;
  document.querySelectorAll('.m-tab').forEach((tab) => {
    const active = tab.dataset.tab === (ROUTES[key].tab || key);
    tab.classList.toggle('active', active);
    if (active) tab.setAttribute('aria-current', 'page'); else tab.removeAttribute('aria-current');
  });
  host.onclick = host.oninput = host.onchange = host.onfocusin = host.onsubmit = null;
  document.querySelectorAll('.m-sheet-back').forEach((n) => n.remove());
  showSkeleton();
  try {
    const view = await ROUTES[key].load();
    if (token !== renderToken) return; // 그 사이 다른 탭으로 이동함
    host.replaceChildren();
    view.render(host, { data, toast, reload, season: currentSeason });
    window.scrollTo(0, 0);
  } catch (error) {
    if (token !== renderToken) return;
    host.innerHTML = '<section class="m-card m-empty"><p>화면을 불러오지 못했습니다. 새로고침해 주세요.</p></section>';
    toast(error.message || '화면을 불러오지 못했습니다.', 'danger');
  }
}

async function reload() {
  data = await loadAll({ force: true });
  return data;
}

function applySeason() {
  const todayText = today();
  const stored = (() => { try { return localStorage.getItem('currentSeason'); } catch { return null; } })();
  const seasons = data.seasons || [];
  const season = stored && stored !== 'all'
    ? seasons.find((row) => String(row.id) === stored)
    : seasons.find((row) => row.start_date <= todayText && row.end_date >= todayText);
  currentSeason = season || null;
  document.body.className = document.body.className.replace(/\bseason-\w+/g, '').trim();
  if (season?.kind) document.body.classList.add(`season-${season.kind}`);
}

async function boot() {
  if (booted) return;
  booted = true;
  showSkeleton();
  try {
    await reload();
    applySeason();
    await render();
  } catch (error) {
    booted = false;
    const message = error?.message || '데이터를 불러오지 못했습니다.';
    host.innerHTML = '<section class="m-card m-empty"><p></p><button class="m-btn" id="m-retry" type="button"><span>다시 시도</span><i class="bi bi-arrow-clockwise"></i></button></section>';
    host.querySelector('p').textContent = `데이터를 불러오지 못했습니다. (${message})`;
    host.querySelector('#m-retry').addEventListener('click', boot);
    toast(message, 'danger');
  }
}

function showLogin() {
  data = null;
  booted = false;
  if (!document.querySelector('.auth-overlay')) mountLoginOverlay({ onLogin: boot });
}

async function start() {
  window.__mReady = true;
  if (!SUPABASE_URL || !SUPABASE_PUBLISHABLE_KEY) {
    toast('Supabase 설정(assets/js/config.js)을 확인하세요.', 'warning');
    return;
  }
  window.addEventListener('hashchange', render);
  onAuthChanged((session) => { if (!session) showLogin(); });
  try {
    const session = await getSession();
    if (!session) { showLogin(); return; }
    await boot();
  } catch (error) {
    toast(error.message || 'Supabase 연결에 실패했습니다.', 'danger');
  }
}

start();
