// 하이라이트 카드(가로 스와이프). 홈과 랭킹 화면에서 함께 쓴다.
import { escapeHtml as esc, formatPercent } from '../../../assets/js/util.js';

const top3 = (list, fn) => (list ?? []).slice(0, 3).map(fn);

export function dayItems(d, g = () => '') {
  return [
    { t: 'BBC Point', rows: top3(d.bbc_points, (p) => [`${g(p.member_id)}${p.member_name}`, `${p.bbc_point}점`]) },
    { t: '어깨 깡패', rows: top3(d.winners, (p) => [`${g(p.member_id)}${p.member_name}`, formatPercent(p.adj_win_rate)]) },
    { t: 'Best Couple', rows: top3(d.best_couples, (p) => [`${g(p.member1_id)}${p.member1_name} & ${g(p.member2_id)}${p.member2_name}`, formatPercent(p.adj_win_rate)]) },
    { t: 'Magic Eraser', rows: top3(d.erasers, (p) => [`${g(p.member_id)}${p.member_name}`, `${p.lost_games}패`]) },
    { t: 'Strong Guy', rows: top3(d.strong_guys, (p) => [`${g(p.member_id)}${p.member_name}`, `${p.total_games}경기`]) },
  ];
}

export function periodItems(h, g = () => '') {
  const nm = (p) => `${g(p.member_id ?? p.id)}${p.member_name}`;
  return [
    { t: 'MVP', rows: top3(h.mvp, (p) => [nm(p), formatPercent(p.adj_win_rate)]) },
    { t: '어깨 깡패', rows: top3(h.winner, (p) => [nm(p), `${p.highlight_count}회`]) },
    { t: 'BBC Point', rows: top3(h.bbc, (p) => [nm(p), `${p.bbc_point}점`]) },
    { t: 'Best Couple', rows: top3(h.couple, (p) => [p.member1_id === undefined ? p.member_name : `${g(p.member1_id)}${p.member1_name ?? ''} & ${g(p.member2_id)}${p.member2_name ?? ''}`, `${formatPercent(p.adj_win_rate)} · ${p.total_games}경기`]) },
    { t: 'Magic Eraser', rows: top3(h.eraser, (p) => [nm(p), `${p.highlight_count}회`]) },
    { t: 'Strong Guy', rows: top3(h.strong, (p) => [nm(p), `${p.total_games}경기`]) },
  ];
}

export function cardsHtml(items) {
  return `<div class="m-hl">${items.map((item) => `<section class="m-hl-card"><h3>${esc(item.t)}</h3>${
    item.rows.length
      ? item.rows.map(([name, value]) => `<div class="m-hl-row"><span>${esc(name)}</span><b>${esc(value)}</b></div>`).join('')
      : '<p class="m-empty-text">기록 없음</p>'}</section>`).join('')}</div>`;
}
