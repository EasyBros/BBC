// PC와 같은 급수 이모지(assets/js/grade-ui.js)를 이름 앞에 붙인다. 모르는 멤버는 빈 문자열.
import { gradeEmoji } from '../../assets/js/grade-ui.js';

export function gradeOf(data) {
  const grades = new Map(data.members.map((m) => [m.id, m.grade]));
  return (id) => (grades.has(id) ? `${gradeEmoji(grades.get(id))} ` : '');
}
export { gradeEmoji };
