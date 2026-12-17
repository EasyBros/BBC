import { filterBy } from '../../../assets/js/data.js';
import { dashboardStats, dailyHighlights, memberStats } from '../../../assets/js/stats.js';
import { escapeHtml as esc, formatPercent, today } from '../../../assets/js/util.js';
import { cardsHtml, dayItems } from './hl.js';
import { gradeOf } from '../grade.js';

export function render(host, ctx) {
  const { data, season } = ctx;
  const g = gradeOf(data);
  const all = filterBy({ grade: 'all', seasonId: 'all' }, data);
  const dash = dashboardStats(all);
  const last = dash.recent_sessions[0];
  const day = dash.today_highlights || dailyHighlights(all)[0];
  const sb = filterBy({ grade: 'all', seasonId: season ? season.id : 'all' }, data);
  const top = memberStats(sb).filter((r) => r.played >= 10)
    .sort((x, y) => y.adj_win_rate - x.adj_win_rate || y.played - x.played).slice(0, 5);

  const summary = last
    ? `<div class="m-kv"><div><dt>${last.date === today() ? '오늘' : esc(last.date)}</dt><dd>${last.game_count}경기</dd></div><div><dt>출석</dt><dd>${last.attendee_count}명</dd></div><div><dt>누적</dt><dd>${dash.total_games}경기</dd></div></div>`
    : '<p class="m-empty-text">아직 모임 기록이 없습니다.</p>';

  host.innerHTML = `<section class="m-card"><h2 class="m-h">${last && last.date === today() ? '오늘 모임' : '최근 모임'}</h2>${summary}
      <div class="m-actions"><a class="btn btn-primary" href="#/input">경기 입력하기</a><a class="btn btn-outline-secondary" href="#/rank">전체 랭킹</a></div></section>
    ${day ? `<section class="m-card"><h2 class="m-h">${esc(day.date)} 하이라이트</h2>${cardsHtml(dayItems(day, g))}</section>` : ''}
    <section class="m-card"><h2 class="m-h">${esc(season ? season.name : '전체')} 보정 승률 TOP 5</h2>${
      top.length ? top.map((r, i) => `<div class="m-rank${i < 3 ? ' top' : ''}"><span class="m-rk">${i + 1}</span><div class="m-rname"><b>${g(r.id)}${esc(r.display_name)}</b><small>${r.won}승 ${r.lost}패 · ${r.played}경기</small></div><strong class="m-rval">${formatPercent(r.adj_win_rate)}</strong></div>`).join('')
        : '<p class="m-empty-text">10경기 이상 뛴 멤버가 아직 없습니다.</p>'}</section>`;
}
