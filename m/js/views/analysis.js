import { filterBy } from '../../../assets/js/data.js';
import { analysis, pairStats } from '../../../assets/js/stats.js';
import { escapeHtml as esc, formatPercent } from '../../../assets/js/util.js';
import { openSheet } from '../ui.js';
import { gradeOf } from '../grade.js';

const read = (k) => { try { return localStorage.getItem(k) || ''; } catch { return ''; } };
const write = (k, v) => { try { localStorage.setItem(k, v); } catch { /* 저장 불가 환경 */ } };
const colorOf = (r) => (r >= 70 ? '#EF4444' : r >= 50 ? '#F59E0B' : r >= 30 ? '#6366F1' : '#3B82F6'); // PC 거미줄과 같은 색 기준
const short = (s) => { const t = String(s); return t.length > 4 ? `${t.slice(0, 4)}…` : t; };
const chips = (list, key, cur) => `<div class="m-chiprow">${list.map(([v, label]) => `<button type="button" class="m-chip${String(v) === String(cur) ? ' on-sel' : ''}" data-${key}="${esc(v)}">${esc(label)}</button>`).join('')}</div>`;

export function render(host, ctx) {
  const { data, season } = ctx;
  const g = gradeOf(data);
  const st = { scope: season ? 'season' : 'all', member: 0, sort: 'rate', period: '10', minGames: 5 };
  const base = () => filterBy({ grade: 'all', seasonId: st.scope === 'season' && season ? season.id : 'all' }, data);

  function chartPoints(tl) {
    if (st.period === '10') return tl.slice(-10);
    if (st.period === '30') { const from = new Date(Date.now() - 30 * 864e5).toISOString().slice(0, 10); return tl.filter((r) => r.date >= from); }
    if (st.period === 'season' && season) return tl.filter((r) => r.date >= season.start_date);
    return tl;
  }

  function partnersHtml(partners) {
    const rows = partners.slice().sort((x, y) => (st.sort === 'games' ? y.played - x.played || y.rate - x.rate : y.rate - x.rate || y.played - x.played));
    return `${chips([['rate', '보정승률 순'], ['games', '경기수 순']], 'sort', st.sort)}${chips([[3, '3경기+'], [5, '5경기+'], [10, '10경기+']], 'min', st.minGames)}
      ${rows.length ? rows.map((p) => `<div class="m-prow${p.played < st.minGames ? ' dim' : ''}"><span class="m-pname">${g(p.id)}${esc(p.name)}</span>
        <div class="m-pbar"><i style="width:${Math.max(2, p.rate)}%;background:${colorOf(p.rate)}"></i></div><b>${formatPercent(p.rate)}</b>
        <small>${p.won}승 ${p.lost}패 · ${p.played}경기${p.played < st.minGames ? ' · 경기 수 적음' : ''}</small></div>`).join('') : '<p class="m-empty-text">복식 기록이 없습니다.</p>'}`;
  }

  function chartHtml(pts) {
    if (!pts.length) return '<p class="m-empty-text">이 기간의 기록이 없습니다.</p>';
    const W = 340; const H = 210; const L = 34; const R = 10; const T = 12; const B = 26; const n = pts.length;
    const x = (i) => (n === 1 ? L + (W - L - R) / 2 : L + ((W - L - R) * i) / (n - 1));
    const y = (v) => T + (H - T - B) * (1 - v / 100);
    const line = (key) => pts.map((p, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)} ${y(p[key]).toFixed(1)}`).join('');
    const grid = [0, 25, 50, 75, 100].map((v) => `<line x1="${L}" x2="${W - R}" y1="${y(v)}" y2="${y(v)}" stroke="currentColor" stroke-opacity=".15"/><text x="${L - 6}" y="${y(v) + 4}" text-anchor="end" font-size="10" fill="currentColor" fill-opacity=".6">${v}</text>`).join('');
    const dots = n <= 30 ? pts.map((p, i) => `<circle cx="${x(i).toFixed(1)}" cy="${y(p.adj_win_rate).toFixed(1)}" r="2.5" fill="#818CF8"/>`).join('') : '';
    return `<svg class="m-chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="승률 추이 그래프" data-n="${n}">${grid}
      <text x="${L}" y="${H - 8}" font-size="10" fill="currentColor" fill-opacity=".6">${esc(pts[0].date.slice(5))}</text>
      <text x="${W - R}" y="${H - 8}" text-anchor="end" font-size="10" fill="currentColor" fill-opacity=".6">${esc(pts[n - 1].date.slice(5))}</text>
      <path d="${line('win_rate')}" fill="none" stroke="#4ADE80" stroke-width="2"/>
      <path d="${line('adj_win_rate')}" fill="none" stroke="#818CF8" stroke-width="2" stroke-dasharray="6 4"/>${dots}
      <line id="m-cur" x1="${x(n - 1)}" x2="${x(n - 1)}" y1="${T}" y2="${H - B}" stroke="currentColor" stroke-opacity=".5"/></svg>
      <p class="m-legend"><span style="color:#4ADE80">━ 승률</span> <span style="color:#818CF8">┅ 보정승률</span> <small>그래프를 눌러 값을 확인하세요</small></p><p class="m-readout" id="m-readout"></p>`;
  }

  function wireChart(pts) {
    const svg = host.querySelector('.m-chart');
    if (!svg) return;
    const W = 340; const L = 34; const R = 10; const n = pts.length;
    const show = (i) => {
      const p = pts[i];
      const x = n === 1 ? L + (W - L - R) / 2 : L + ((W - L - R) * i) / (n - 1);
      const cur = svg.querySelector('#m-cur'); cur.setAttribute('x1', x); cur.setAttribute('x2', x);
      host.querySelector('#m-readout').textContent = `${p.date} · 승률 ${formatPercent(p.win_rate)} · 보정 ${formatPercent(p.adj_win_rate)} · 누적 ${p.cumulative_won}승 ${p.cumulative_played - p.cumulative_won}패 (${p.cumulative_played}경기)`;
    };
    const pick = (e) => {
      const box = svg.getBoundingClientRect();
      if (!box.width) return;
      const px = ((e.clientX - box.left) / box.width) * W;
      show(Math.max(0, Math.min(n - 1, Math.round(n === 1 ? 0 : ((px - L) / (W - L - R)) * (n - 1)))));
    };
    svg.addEventListener('pointerdown', pick);
    svg.addEventListener('pointermove', (e) => { if (e.buttons || e.pointerType === 'touch') pick(e); });
    show(n - 1);
  }

  function radarHtml(me, partners) {
    let list = partners.filter((p) => p.played >= st.minGames);
    if (list.length > 12) list = list.sort((x, y) => y.played - x.played).slice(0, 12);
    list.sort((x, y) => y.rate - x.rate);
    if (!list.length) return `<p class="m-empty-text">${st.minGames}경기 이상 함께한 파트너가 없습니다.</p>`;
    const cx = 200; const cy = 190;
    const nodes = list.map((p, i) => {
      const a = -Math.PI / 2 + (i * 2 * Math.PI) / list.length; const d = 44 + (p.rate / 100) * 112;
      return { p, a, d, x: cx + Math.cos(a) * d, y: cy + Math.sin(a) * d, c: colorOf(p.rate) };
    });
    const rings = [44, 100, 156].map((r) => `<circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="currentColor" stroke-opacity=".2" stroke-dasharray="4 6"/>`).join('');
    const spokes = nodes.map((n) => `<line x1="${cx}" y1="${cy}" x2="${n.x.toFixed(1)}" y2="${n.y.toFixed(1)}" stroke="${n.c}" stroke-width="${1.5 + Math.min(n.p.played, 20) / 8}" stroke-opacity=".8"/>`).join('');
    const dots = nodes.map((n) => {
      const lx = cx + Math.cos(n.a) * (n.d + 14); const ly = cy + Math.sin(n.a) * (n.d + 14);
      const anchor = Math.cos(n.a) > 0.3 ? 'start' : Math.cos(n.a) < -0.3 ? 'end' : 'middle';
      return `<circle cx="${n.x.toFixed(1)}" cy="${n.y.toFixed(1)}" r="6" fill="${n.c}"/><text x="${lx.toFixed(1)}" y="${ly.toFixed(1)}" text-anchor="${anchor}" font-size="11" fill="currentColor"><tspan>${esc(short(n.p.name))}</tspan><tspan x="${lx.toFixed(1)}" dy="12" fill-opacity=".7">${Math.round(n.p.rate)}%</tspan></text>`;
    }).join('');
    return `<svg class="m-radar" viewBox="0 0 400 380" role="img" aria-label="${esc(me.display_name)} 파트너 궁합 거미줄">${rings}${spokes}${dots}
      <circle cx="${cx}" cy="${cy}" r="30" fill="#4f46e5"/><text x="${cx}" y="${cy + 4}" text-anchor="middle" font-size="12" font-weight="700" fill="#fff">${esc(short(me.display_name))}</text></svg>
      <p class="m-legend"><span style="color:#EF4444">70%+</span> <span style="color:#F59E0B">50%+</span> <span style="color:#6366F1">30%+</span> <span style="color:#3B82F6">30% 미만</span> <small>(보정승률, 바깥쪽일수록 높음 · ${st.minGames}경기 이상)</small></p>`;
  }

  function draw() {
    const opened = [...host.querySelectorAll('details')].map((d) => d.open);
    const b = base();
    const members = analysis(b, 10, null).members;
    if (!members.length) { host.innerHTML = '<section class="m-card m-empty"><p>분석할 멤버가 없습니다.</p></section>'; return; }
    if (!members.some((m) => m.id === st.member)) {
      const saved = members.find((m) => m.id === Number(read('m.analysisMember')));
      st.member = (saved || members.slice().sort((x, y) => y.played - x.played)[0]).id;
    }
    const me = members.find((m) => m.id === st.member);
    const pts = chartPoints(analysis(b, 10, st.member).timeline);
    const partners = pairStats(b).filter((p) => p.member1_id === st.member || p.member2_id === st.member).map((p) => ({
      id: p.member1_id === st.member ? p.member2_id : p.member1_id, name: p.member1_id === st.member ? p.member2_name : p.member1_name, played: p.played, won: p.won, lost: p.lost, rate: p.adj_win_rate,
    }));
    const sec = (i, title, body) => `<details class="m-acc"${(opened.length ? opened[i] : i === 0) ? ' open' : ''}><summary>${title}</summary><div class="m-acc-body">${body}</div></details>`;
    host.innerHTML = `${season ? chips([['season', season.name], ['all', '전체 기간']], 'scope', st.scope) : ''}
      <button type="button" class="m-btn m-pick" data-pick="1"><span>${g(me.id)}${esc(me.display_name)} <small class="m-sub">${me.played}경기 · 선수 바꾸기</small></span><i class="bi bi-chevron-down"></i></button>
      ${sec(0, '파트너 궁합', partnersHtml(partners))}
      ${sec(1, '승률 추이', `${chips([['10', '최근 10경기'], ['30', '1개월'], ...(season ? [['season', '시즌']] : []), ['all', '전체']], 'period', st.period)}${chartHtml(pts)}`)}
      ${sec(2, '파트너 궁합 거미줄', radarHtml(me, partners))}`;
    wireChart(pts);
  }

  function pickMember() {
    const members = analysis(base(), 10, null).members.slice().sort((x, y) => y.played - x.played || String(x.display_name).localeCompare(String(y.display_name), 'ko'));
    const { el, close } = openSheet(`<h3 class="m-sheet-title">선수 선택</h3><input class="m-search" type="search" placeholder="이름 검색" aria-label="이름 검색">
      <div class="m-chips">${members.map((m) => `<button type="button" class="m-chip lg${m.id === st.member ? ' on-sel' : ''}" data-id="${m.id}" data-q="${esc(String(m.display_name).toLowerCase())}">${g(m.id)}${esc(m.display_name)} <small>${m.played}</small></button>`).join('')}</div>`);
    el.querySelector('.m-search').addEventListener('input', (e) => {
      const q = e.target.value.trim().toLowerCase();
      el.querySelectorAll('[data-id]').forEach((c) => { c.hidden = Boolean(q) && !c.dataset.q.includes(q); });
    });
    el.addEventListener('click', (e) => {
      const c = e.target.closest('[data-id]');
      if (!c) return;
      st.member = Number(c.dataset.id); write('m.analysisMember', String(st.member));
      close(); draw();
    });
  }

  host.onclick = (e) => {
    const t = e.target.closest('[data-pick],[data-scope],[data-sort],[data-min],[data-period]');
    if (!t) return;
    const d = t.dataset;
    if (d.pick) return pickMember();
    if (d.scope) st.scope = d.scope;
    if (d.sort) st.sort = d.sort;
    if (d.min) st.minGames = Number(d.min);
    if (d.period) st.period = d.period;
    draw();
    return undefined;
  };
  draw();
}
