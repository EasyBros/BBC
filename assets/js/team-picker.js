// PC 경기 입력: 팀 단위로 선수 2명을 한 번에 고르는 창.
// 기존 선택 박스(a1, a2, b1, b2)를 그대로 두고, 이 창이 그 값을 채워 준다. (저장/수정 로직은 그대로)
const CSS = `
.team-pick-bar{display:flex;gap:10px;flex-wrap:wrap;margin:12px 0}
.tp-back{position:fixed;inset:0;z-index:2000;display:flex;align-items:center;justify-content:center;padding:16px;background:rgba(0,0,0,.55)}
.tp-dialog{width:min(560px,100%);max-height:85vh;overflow:auto;padding:18px;color:var(--text,#e6edf3);background:var(--modal,#161b22);border:1px solid var(--border,#30363d);border-radius:14px}
.tp-dialog h3{margin:0 0 6px;font-size:18px;font-weight:800}
.tp-count{margin:0 0 10px;color:var(--muted,#8b949e);font-size:14px}
.tp-chips{display:flex;flex-wrap:wrap;gap:8px;margin:12px 0}
.tp-chip{min-height:40px;padding:0 14px;color:inherit;background:var(--surface,#0d1117);border:1px solid var(--border,#30363d);border-radius:20px;cursor:pointer}
.tp-chip:hover:not(:disabled){border-color:var(--primary,#3fb950)}
.tp-chip.sel{color:#fff;background:var(--primary,#3fb950);border-color:var(--primary,#3fb950);font-weight:700}
.tp-chip:disabled{opacity:.35;cursor:not-allowed}
.tp-chip[hidden]{display:none}
.tp-actions{display:flex;justify-content:flex-end;gap:8px}`;

export function mountTeamPickers({ form, getMembers, emoji, esc }) {
  if (!form || form.querySelector('.team-pick-bar')) return;
  if (!document.getElementById('team-picker-style')) {
    const style = document.createElement('style');
    style.id = 'team-picker-style';
    style.textContent = CSS;
    document.head.append(style);
  }
  const bar = document.createElement('div');
  bar.className = 'team-pick-bar';
  bar.innerHTML = '<button type="button" class="btn btn-outline-primary" data-pick-team="a">👥 A팀 선수 2명 선택</button><button type="button" class="btn btn-outline-primary" data-pick-team="b">👥 B팀 선수 2명 선택</button>';
  form.querySelector('.player-score-grid').before(bar);
  bar.addEventListener('click', (event) => {
    const button = event.target.closest('[data-pick-team]');
    if (button) openPicker(button.dataset.pickTeam, button);
  });

  const field = (key) => form.elements[key];

  function openPicker(team, trigger) {
    const keys = [`${team}1`, `${team}2`];
    const otherIds = new Set(['a1', 'a2', 'b1', 'b2'].filter((k) => !keys.includes(k)).map((k) => Number(field(k).value)).filter(Boolean));
    let chosen = keys.map((k) => Number(field(k).value)).filter(Boolean);
    const members = getMembers();
    const label = team === 'a' ? 'A팀' : 'B팀';
    const back = document.createElement('div');
    back.className = 'tp-back';
    back.innerHTML = `<div class="tp-dialog" role="dialog" aria-modal="true" aria-label="${label} 선수 2명 선택"><h3>${label} 선수 2명 선택</h3><p class="tp-count"></p>
      <input class="form-control tp-search" type="search" placeholder="이름 검색" aria-label="이름 검색">
      <div class="tp-chips">${members.map((m) => `<button type="button" class="tp-chip" data-id="${esc(m.id)}" data-q="${esc(`${m.name} ${m.nickname || ''}`.toLowerCase())}"${otherIds.has(Number(m.id)) ? ' disabled' : ''}>${emoji(m.grade)} ${esc(m.name)}${m.nickname ? ` (${esc(m.nickname)})` : ''}</button>`).join('')}</div>
      <div class="tp-actions"><button type="button" class="btn btn-outline-secondary" data-clear>선택 해제</button><button type="button" class="btn btn-primary" data-done>완료</button></div></div>`;
    document.body.append(back);
    const nameOf = (id) => members.find((m) => Number(m.id) === id)?.name ?? '?';
    const sync = () => {
      back.querySelectorAll('[data-id]').forEach((chip) => chip.classList.toggle('sel', chosen.includes(Number(chip.dataset.id))));
      back.querySelector('.tp-count').textContent = `${chosen.length}/2 선택됨${chosen.length ? ` · ${chosen.map(nameOf).join(', ')}` : ''}`;
    };
    let closed = false;
    const close = () => {
      if (closed) return;
      closed = true;
      back.remove();
      document.removeEventListener('keydown', onKey);
      keys.forEach((k, i) => {
        field(k).value = chosen[i] ? String(chosen[i]) : '';
        field(k).dispatchEvent(new Event('change', { bubbles: true }));
      });
      // A팀 2명을 고르면 B팀이 비어 있을 때 이어서 연다
      if (chosen.length === 2 && team === 'a' && !(field('b1').value && field('b2').value)) openPicker('b', trigger);
      else trigger?.focus();
    };
    const onKey = (event) => { if (event.key === 'Escape') close(); };
    document.addEventListener('keydown', onKey);
    back.addEventListener('click', (event) => {
      const chip = event.target.closest('[data-id]');
      if (chip) {
        if (chip.disabled) return;
        const id = Number(chip.dataset.id);
        if (chosen.includes(id)) chosen = chosen.filter((x) => x !== id);
        else { chosen.push(id); if (chosen.length > 2) chosen.shift(); } // 3번째를 고르면 먼저 고른 선수가 교체됨
        sync();
        if (chosen.length === 2) close();
      } else if (event.target.closest('[data-clear]')) { chosen = []; close(); }
      else if (event.target.closest('[data-done]') || event.target === back) close();
    });
    back.querySelector('.tp-search').addEventListener('input', (event) => {
      const q = event.target.value.trim().toLowerCase();
      back.querySelectorAll('[data-id]').forEach((chip) => { chip.hidden = Boolean(q) && !chip.dataset.q.includes(q); });
    });
    sync();
    back.querySelector('.tp-search').focus();
  }
}
