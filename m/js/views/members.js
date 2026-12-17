import { insertMember } from '../../../assets/js/data.js';
import { escapeHtml as esc, today } from '../../../assets/js/util.js';
import { confirmSheet } from '../ui.js';
import { gradeEmoji } from '../grade.js';

const GRADES = ['초심', 'D조', 'C조', 'B조', 'A조', 'S조'];

export function render(host, ctx) {
  let data = ctx.data;
  let saving = false;

  function draw() {
    const recent = [...data.members].sort((x, y) => y.id - x.id).slice(0, 5)
      .map((m) => `<li><strong>${gradeEmoji(m.grade)} ${esc(m.name)}</strong> <span class="m-sub">${esc(m.grade || '초심')}${m.is_guest ? ' · 게스트' : ''}</span></li>`).join('');
    host.innerHTML = `<form class="m-card" id="m-form" autocomplete="off">
      <label class="m-field"><span>이름 *</span><input name="name" maxlength="20" required></label>
      <label class="m-field"><span>닉네임 (선택)</span><input name="nickname" maxlength="20"></label>
      <label class="m-field"><span>급수</span><select name="grade">${GRADES.map((g) => `<option value="${g}"${g === '초심' ? ' selected' : ''}>${gradeEmoji(g)} ${g}</option>`).join('')}</select></label>
      <label class="m-field"><span>가입일</span><input name="joined_at" type="date" value="${esc(today())}"></label>
      <label class="m-check"><input type="checkbox" name="is_guest"><span>게스트</span></label>
      <button class="btn btn-primary m-save" type="submit">멤버 추가</button></form>
      <section class="m-card"><h2 class="m-h">최근 추가한 멤버</h2><ul class="m-plain">${recent || '<li class="m-sub">아직 멤버가 없습니다.</li>'}</ul></section>`;
  }

  host.onsubmit = async (e) => {
    e.preventDefault();
    if (saving) return;
    const f = e.target.elements;
    const name = f.name.value.trim();
    if (!name) { ctx.toast('이름을 입력하세요.', 'warning'); return; }
    if (data.members.some((m) => m.is_active !== false && m.name === name)
      && !await confirmSheet(`'${name}' 멤버가 이미 있습니다. 그래도 추가할까요?`, '추가')) return;
    saving = true;
    try {
      await insertMember({
        name, nickname: f.nickname.value.trim() || null, grade: f.grade.value,
        joined_at: f.joined_at.value || today(), is_guest: f.is_guest.checked,
      });
      data = await ctx.reload();
      ctx.toast(`${name} 추가됨`, 'success');
      draw();
      host.querySelector('[name="name"]').focus();
    } catch (error) { ctx.toast(error.message || '멤버를 추가하지 못했습니다.', 'danger'); } finally { saving = false; }
  };
  draw();
}
