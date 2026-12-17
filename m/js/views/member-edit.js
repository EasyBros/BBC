import { updateMember } from '../../../assets/js/data.js';
import { escapeHtml as esc, today } from '../../../assets/js/util.js';
import { openSheet, confirmSheet } from '../ui.js';
import { gradeOf, gradeEmoji } from '../grade.js';

const GRADES = ['초심', 'D조', 'C조', 'B조', 'A조', 'S조'];

export function render(host, ctx) {
  let data = ctx.data;
  let g = gradeOf(data);
  let query = '';
  let saving = false;

  const active = () => data.members.filter((m) => m.is_active !== false)
    .sort((x, y) => String(x.name).localeCompare(String(y.name), 'ko'));
  const matches = (m) => { const q = query.trim().toLowerCase(); return !q || `${m.name} ${m.nickname || ''}`.toLowerCase().includes(q); };

  function rows() {
    const list = active().filter(matches);
    if (!list.length) return '<p class="m-empty-text">검색 결과가 없습니다.</p>';
    return list.map((m) => `<button type="button" class="m-mrow" data-id="${m.id}">
      <span class="m-mname">${g(m.id)}${esc(m.name)}${m.nickname ? ` <span class="m-nick">(${esc(m.nickname)})</span>` : ''}</span>
      <i class="bi bi-pencil"></i>
      <small>${esc(m.grade)} · 가입 ${esc(m.joined_at)}${m.is_guest ? ' · 게스트' : ''}</small></button>`).join('');
  }

  function draw() {
    host.innerHTML = `<input class="m-search" id="me-search" type="search" placeholder="이름·닉네임 검색" value="${esc(query)}" aria-label="멤버 검색">
      <p class="m-hint">수정할 멤버를 누르세요 (활성 멤버 ${active().length}명)</p>
      <section class="m-card m-mlist" id="me-list">${rows()}</section>`;
  }

  async function save(m, form, close) {
    const f = form.elements;
    const name = f.name.value.trim();
    if (!name) { ctx.toast('이름을 입력하세요.', 'warning'); return; }
    const prev = { name: m.name, nickname: m.nickname || null, grade: m.grade, joined_at: m.joined_at, is_guest: Boolean(m.is_guest) };
    const next = { name, nickname: f.nickname.value.trim() || null, grade: f.grade.value, joined_at: f.joined_at.value || m.joined_at, is_guest: f.is_guest.checked };
    const patch = {};
    Object.keys(next).forEach((k) => { if (next[k] !== prev[k]) patch[k] = next[k]; });
    if (!Object.keys(patch).length) { ctx.toast('변경된 내용이 없습니다.', 'info'); return; }
    const others = data.members.filter((o) => o.id !== m.id && o.is_active !== false);
    // 닉네임/이름이 겹치면 텍스트 일괄 입력에서 이름 매칭이 모호해지므로 확인을 받는다.
    if (patch.nickname && others.some((o) => (o.nickname || '') === patch.nickname || o.name === patch.nickname)
      && !await confirmSheet(`'${patch.nickname}' 닉네임/이름을 쓰는 멤버가 이미 있습니다. 그래도 저장할까요?`, '저장')) return;
    if (patch.name && others.some((o) => o.name === patch.name)
      && !await confirmSheet(`'${patch.name}' 이름의 멤버가 이미 있습니다. 그래도 저장할까요?`, '저장')) return;
    if (saving) return;
    saving = true;
    try {
      await updateMember(m.id, patch);
      data = await ctx.reload();
      g = gradeOf(data);
      ctx.toast(`${name} 정보를 수정했습니다.`, 'success');
      close();
      const list = host.querySelector('#me-list');
      if (list) list.innerHTML = rows();
    } catch (error) {
      ctx.toast(error.message || '멤버 정보를 수정하지 못했습니다.', 'danger');
    } finally { saving = false; }
  }

  function edit(id) {
    const m = data.members.find((x) => x.id === id);
    if (!m) return;
    const { el, close } = openSheet(`<h3 class="m-sheet-title">${g(m.id)}${esc(m.name)} 정보 수정</h3>
      <form id="me-form" autocomplete="off">
        <label class="m-field"><span>닉네임 (비우면 닉네임 없음)</span><input name="nickname" maxlength="20" value="${esc(m.nickname || '')}"></label>
        <label class="m-field"><span>이름 *</span><input name="name" maxlength="20" required value="${esc(m.name)}"></label>
        <label class="m-field"><span>급수</span><select name="grade">${GRADES.map((x) => `<option value="${x}"${x === m.grade ? ' selected' : ''}>${gradeEmoji(x)} ${x}</option>`).join('')}</select></label>
        <label class="m-field"><span>가입일</span><input name="joined_at" type="date" value="${esc(m.joined_at || today())}"></label>
        <label class="m-check"><input type="checkbox" name="is_guest"${m.is_guest ? ' checked' : ''}><span>게스트</span></label>
        <p class="m-hint">닉네임은 이름 옆에 (닉네임)으로 표시되고, 텍스트 일괄 입력에서 이름 대신 쓸 수 있습니다.</p>
        <div class="m-sheet-actions"><button type="button" class="m-btn" data-cancel><span>취소</span></button><button type="submit" class="btn btn-primary m-save">저장</button></div>
      </form>`);
    const form = el.querySelector('#me-form');
    form.addEventListener('submit', (e) => { e.preventDefault(); save(m, form, close); });
    el.querySelector('[data-cancel]').addEventListener('click', close);
    form.elements.nickname.focus();
  }

  host.onclick = (e) => { const row = e.target.closest('[data-id]'); if (row) edit(Number(row.dataset.id)); };
  host.oninput = (e) => {
    if (e.target.id !== 'me-search') return;
    query = e.target.value;
    host.querySelector('#me-list').innerHTML = rows();
  };
  draw();
}
