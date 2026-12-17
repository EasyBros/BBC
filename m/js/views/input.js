import { callRpc } from '../../../assets/js/data.js';
import { escapeHtml as esc, today } from '../../../assets/js/util.js';
import { openSheet, confirmSheet } from '../ui.js';
import { gradeOf } from '../grade.js';

const SLOTS = ['a1', 'a2', 'b1', 'b2'];
const clamp = (n) => Math.min(30, Math.max(0, Math.round(n) || 0));

export function render(host, ctx) {
  let data = ctx.data;
  let g = gradeOf(data);
  const st = { date: today(), pick: { a1: 0, a2: 0, b1: 0, b2: 0 }, a: 0, b: 0, saving: false };
  const member = (id) => data.members.find((m) => m.id === id);
  const session = () => data.sessions.find((s) => s.date === st.date);

  function games() {
    const s = session();
    if (!s) return [];
    const map = new Map();
    for (const row of data.v_game_players) {
      if (row.session_id !== s.id) continue;
      const g = map.get(row.game_id) || { id: row.game_id, at: row.played_at, sa: row.team_a_score, sb: row.team_b_score, a: [], b: [] };
      (row.team === 'A' ? g.a : g.b).push(row.member_id);
      map.set(row.game_id, g);
    }
    return [...map.values()].sort((x, y) => String(x.at).localeCompare(String(y.at)));
  }

  function problem() {
    if (!st.pick.a1 || !st.pick.a2) return 'A팀 선수를 선택하세요';
    if (!st.pick.b1 || !st.pick.b2) return 'B팀 선수를 선택하세요';
    if (st.a === st.b) return '점수를 입력하세요 (동점은 저장할 수 없습니다)';
    return '';
  }

  const slotBtn = (k) => {
    const m = member(st.pick[k]);
    return `<button type="button" class="m-slot${m ? '' : ' empty'}" data-team="${k[0]}">${m ? g(m.id) + esc(m.name) : '선수 선택'}</button>`;
  };
  const team = (k, label) => `<div class="m-team"><h2 class="m-h">${label}</h2>
    <div class="m-slots">${slotBtn(k + '1')}${slotBtn(k + '2')}</div>
    <div class="m-score"><button type="button" class="m-step" data-step="${k}:-1" aria-label="${label} 점수 내리기">−</button>
    <input id="s-${k}" type="text" inputmode="numeric" pattern="[0-9]*" value="${st[k]}" aria-label="${label} 점수">
    <button type="button" class="m-step" data-step="${k}:1" aria-label="${label} 점수 올리기">+</button>
    <button type="button" class="m-chip" data-set="${k}:21">21점</button></div></div>`;
  const names = (ids) => ids.map((id) => g(id) + esc(member(id)?.name ?? '?')).join('·');

  function draw() {
    const list = games();
    const rows = list.map((g, i) => `<div class="m-game"><span class="m-game-no">#${i + 1}</span>
      <div class="m-game-body"><div class="${g.sa > g.sb ? 'win' : ''}"><span>${names(g.a)}</span><b>${g.sa}</b></div>
      <div class="${g.sb > g.sa ? 'win' : ''}"><span>${names(g.b)}</span><b>${g.sb}</b></div></div>
      <button type="button" class="m-icon" data-del="${g.id}" aria-label="경기 #${i + 1} 삭제"><i class="bi bi-trash"></i></button></div>`).join('');
    host.innerHTML = `<section class="m-card"><label class="m-field"><span>날짜</span><input id="f-date" type="date" value="${esc(st.date)}"></label></section>
      <section class="m-card">${team('a', 'A팀')}${team('b', 'B팀')}<button type="button" class="m-link" data-act="reset">선수 다시 선택</button></section>
      <section class="m-card"><h2 class="m-h">${esc(st.date)} 경기 (${list.length})</h2>${rows || '<p class="m-empty-text">아직 입력된 경기가 없습니다.</p>'}</section>
      <div class="m-spacer"></div>
      <div class="m-savebar"><p id="f-hint" class="m-hint"></p><button id="f-save" type="button" class="btn btn-primary m-save">저장</button></div>`;
    refreshSave();
  }

  function refreshSave() {
    const button = host.querySelector('#f-save');
    if (!button) return;
    const msg = problem();
    button.disabled = Boolean(msg) || st.saving;
    button.textContent = st.saving ? '저장 중…' : '저장';
    host.querySelector('#f-hint').textContent = msg;
  }

  function setScore(k, value) {
    st[k] = clamp(value);
    host.querySelector(`#s-${k}`).value = st[k];
    refreshSave();
  }

  // 팀 단위 선택: 한 번에 2명을 고른다. 두 번째를 고르면 시트가 닫히고, B팀이 비어 있으면 이어서 열린다.
  function pickTeam(team) {
    const keys = [`${team}1`, `${team}2`];
    const otherIds = new Set(SLOTS.filter((k) => !keys.includes(k)).map((k) => st.pick[k]).filter(Boolean));
    let chosen = keys.map((k) => st.pick[k]).filter(Boolean);
    const s = session();
    const present = new Set(data.attendance.filter((r) => s && r.session_id === s.id).map((r) => r.member_id));
    const members = data.members.filter((m) => m.is_active !== false)
      .sort((x, y) => (present.has(y.id) - present.has(x.id)) || String(x.name).localeCompare(String(y.name), 'ko'));
    const chips = members.map((m) => `<button type="button" class="m-chip lg${present.has(m.id) ? ' on' : ''}" data-id="${m.id}" data-q="${esc(`${m.name} ${m.nickname || ''}`.toLowerCase())}"${otherIds.has(m.id) ? ' disabled' : ''}>${g(m.id)}${esc(m.name)}</button>`).join('');
    const label = team === 'a' ? 'A팀' : 'B팀';
    let closedByApply = false;
    const apply = () => {
      if (closedByApply) return;
      closedByApply = true;
      keys.forEach((k, i) => { st.pick[k] = chosen[i] || 0; });
      draw();
      if (chosen.length === 2 && team === 'a' && !(st.pick.b1 && st.pick.b2)) pickTeam('b');
    };
    const { el, close } = openSheet(`<h3 class="m-sheet-title">${label} 선수 2명 선택</h3>
      <p class="m-hint" data-count></p>
      <input class="m-search" type="search" placeholder="이름 검색" aria-label="이름 검색">
      <div class="m-chips">${chips || '<p class="m-empty-text">멤버가 없습니다. 더보기에서 멤버를 추가하세요.</p>'}</div>
      ${present.size ? '<p class="m-hint">● 표시는 오늘 출석한 멤버입니다</p>' : ''}
      <div class="m-sheet-actions">${chosen.length ? '<button type="button" class="m-btn" data-clear="1"><span>선택 해제</span></button>' : ''}<button type="button" class="m-btn" data-close="1"><span>완료</span></button></div>`, { onClose: apply });
    const sync = () => {
      el.querySelectorAll('[data-id]').forEach((c) => c.classList.toggle('on-sel', chosen.includes(Number(c.dataset.id))));
      el.querySelector('[data-count]').textContent = `${chosen.length}/2 선택됨${chosen.length ? ' · ' + chosen.map((id) => g(id) + (member(id)?.name ?? '?')).join(', ') : ''}`;
    };
    sync();
    el.querySelector('.m-search').addEventListener('input', (e) => {
      const q = e.target.value.trim().toLowerCase();
      el.querySelectorAll('[data-id]').forEach((chip) => { chip.hidden = Boolean(q) && !chip.dataset.q.includes(q); });
    });
    el.addEventListener('click', (e) => {
      const chip = e.target.closest('[data-id]');
      if (chip) {
        if (chip.disabled) return;
        const id = Number(chip.dataset.id);
        if (chosen.includes(id)) chosen = chosen.filter((x) => x !== id);
        else { chosen.push(id); if (chosen.length > 2) chosen.shift(); }
        sync();
        if (chosen.length === 2) close();
      } else if (e.target.closest('[data-clear]')) { chosen = []; close(); }
      else if (e.target.closest('[data-close]')) close();
    });
  }

  async function save() {
    if (problem() || st.saving) return;
    st.saving = true;
    refreshSave();
    try {
      const s = session() || await callRpc('ensure_session', { p_date: st.date });
      const ids = SLOTS.map((k) => st.pick[k]);
      await callRpc('create_game', {
        p_session_id: s.id, p_team_a_name: 'A팀', p_team_b_name: 'B팀',
        p_team_a: ids.slice(0, 2), p_team_b: ids.slice(2), p_score_a: st.a, p_score_b: st.b, p_comment: null,
      });
      data = await ctx.reload(); g = gradeOf(data);
      ctx.toast(`경기 #${games().length} 저장됨`, 'success');
      st.a = 0; st.b = 0; // 선수는 그대로 두고 점수만 초기화 (같은 멤버로 계속 입력)
    } catch (error) {
      ctx.toast(error.message || '경기를 저장하지 못했습니다.', 'danger');
    } finally { st.saving = false; draw(); }
  }

  async function removeGame(id) {
    const index = games().findIndex((g) => g.id === id) + 1;
    if (!await confirmSheet(`경기 #${index}을 삭제할까요?`, '삭제')) return;
    try {
      await callRpc('delete_game', { p_game_id: id });
      data = await ctx.reload(); g = gradeOf(data);
      ctx.toast(`경기 #${index} 삭제됨`, 'success');
    } catch (error) { ctx.toast(error.message || '경기를 삭제하지 못했습니다.', 'danger'); }
    draw();
  }

  host.onclick = (e) => {
    const t = e.target.closest('[data-team],[data-step],[data-set],[data-del],[data-act],#f-save');
    if (!t) return;
    if (t.dataset.team) pickTeam(t.dataset.team);
    else if (t.dataset.step) { const [k, d] = t.dataset.step.split(':'); setScore(k, st[k] + Number(d)); }
    else if (t.dataset.set) { const [k, v] = t.dataset.set.split(':'); setScore(k, Number(v)); }
    else if (t.dataset.del) removeGame(Number(t.dataset.del));
    else if (t.dataset.act === 'reset') { SLOTS.forEach((k) => { st.pick[k] = 0; }); draw(); }
    else if (t.id === 'f-save') save();
  };
  host.oninput = (e) => {
    const m = /^s-([ab])$/.exec(e.target.id);
    if (m) { st[m[1]] = clamp(Number(e.target.value.replace(/\D/g, ''))); refreshSave(); }
  };
  host.onchange = (e) => {
    if (e.target.id === 'f-date' && e.target.value) { st.date = e.target.value; draw(); }
    else if (/^s-[ab]$/.test(e.target.id)) e.target.value = st[e.target.id.slice(2)];
  };
  host.onfocusin = (e) => { if (/^s-[ab]$/.test(e.target.id)) e.target.select(); };
  draw();
}
