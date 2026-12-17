import { filterBy } from '../../../assets/js/data.js';
import { memberStats, pairStats, periodHighlight, dailyHighlights } from '../../../assets/js/stats.js';
import { escapeHtml as esc, formatPercent } from '../../../assets/js/util.js';
import { cardsHtml, dayItems, periodItems } from './hl.js';
import { gradeOf, gradeEmoji } from '../grade.js';

const GRADES = ['all', 'S조', 'A조', 'B조', 'C조', 'D조', '초심'];
const METRICS = [['win', '승률 순'], ['bbc', 'BBC 포인트 순'], ['pair', '복식조 순']];
const PERIODS = [['day', '최근 모임일'], ['week', '주간'], ['month', '월간'], ['season', '시즌']];
const read = (k) => { try { return localStorage.getItem(k) || ''; } catch { return ''; } };
const write = (k, v) => { try { localStorage.setItem(k, v); } catch { /* 저장 불가 환경 */ } };

export function render(host, ctx) {
  const { data, season } = ctx;
  const g = gradeOf(data);
  const saved = read('currentGrade');
  const st = { view: 'rank', scope: season ? 'season' : 'all', metric: 'win', period: 'day', grade: GRADES.includes(saved) ? saved : 'all' };

  const base = (scope) => filterBy({ grade: st.grade, seasonId: scope === 'season' && season ? season.id : 'all' }, data);
  const chips = (list, key, current) => `<div class="m-chiprow">${list.map(([v, label]) => `<button type="button" class="m-chip${v === current ? ' on-sel' : ''}" data-${key}="${esc(v)}">${esc(label)}</button>`).join('')}</div>`;

  function rankRows() {
    const b = base(st.scope);
    let rows;
    if (st.metric === 'pair') {
      rows = pairStats(b).filter((r) => r.played >= 5).map((r) => ({ name: `${g(r.member1_id)}${r.member1_name} & ${g(r.member2_id)}${r.member2_name}`, sub: `${r.won}승 ${r.lost}패 · ${r.played}경기`, val: formatPercent(r.adj_win_rate) }));
    } else {
      const ms = memberStats(b);
      if (st.metric === 'bbc') {
        rows = ms.filter((r) => r.played > 0).sort((x, y) => y.bbc_point - x.bbc_point || y.won - x.won)
          .map((r) => ({ name: g(r.id) + r.display_name, sub: `${r.won}승 ${r.lost}패 · ${r.played}경기`, val: `${r.bbc_point}점` }));
      } else {
        rows = ms.filter((r) => r.played >= 10).sort((x, y) => y.adj_win_rate - x.adj_win_rate || y.played - x.played)
          .map((r) => ({ name: g(r.id) + r.display_name, sub: `${r.won}승 ${r.lost}패 · ${r.played}경기 · 승률 ${formatPercent(r.win_rate)}`, val: formatPercent(r.adj_win_rate) }));
      }
    }
    const note = { win: '보정 승률 · 10경기부터 순위를 매깁니다', bbc: '승리 3점, 패배 1점', pair: '복식 보정 승률 · 5경기부터 순위를 매깁니다' }[st.metric];
    return `<p class="m-hint">${note}</p>${rows.length ? rows.map((r, i) => `<div class="m-rank${i < 3 ? ' top' : ''}"><span class="m-rk">${i + 1}</span><div class="m-rname"><b>${esc(r.name)}</b><small>${esc(r.sub)}</small></div><strong class="m-rval">${esc(r.val)}</strong></div>`).join('') : '<p class="m-empty-text">표시할 기록이 없습니다.</p>'}`;
  }

  function highlightBody() {
    const b = base('season');
    if (st.period === 'day') {
      const d = dailyHighlights(b)[0];
      return d ? `<p class="m-hint">${esc(d.date)} 모임</p>${cardsHtml(dayItems(d, g))}` : '<p class="m-empty-text">기록이 없습니다.</p>';
    }
    if (!season) return '<p class="m-empty-text">시즌 정보가 없습니다.</p>';
    let index = null;
    if (st.period !== 'season') {
      const lists = periodHighlight(b, st.period, 1, season);
      index = (st.period === 'week' ? lists.available_weeks : lists.available_months)[0];
      if (!index) return '<p class="m-empty-text">기록이 없습니다.</p>';
    }
    const r = periodHighlight(b, st.period, index, season);
    if (!r.period_summary.total_games) return '<p class="m-empty-text">이 기간의 기록이 없습니다.</p>';
    const label = st.period === 'season' ? season.name : r.period_summary.label;
    return `<p class="m-hint">${esc(label)} · ${r.period_summary.total_games}경기</p>${cardsHtml(periodItems(r.highlights, g))}`;
  }

  function draw() {
    const rank = st.view === 'rank';
    host.innerHTML = `${chips([['rank', '랭킹'], ['hl', '하이라이트']], 'view', rank ? 'rank' : 'hl')}
      ${chips(GRADES.map((gr) => [gr, gr === 'all' ? '전체 급수' : `${gradeEmoji(gr)} ${gr}`]), 'grade', st.grade)}
      ${rank ? chips([['season', season ? season.name : '시즌'], ['all', '전체 기간']].filter((c) => season || c[0] === 'all'), 'scope', st.scope) + chips(METRICS, 'metric', st.metric) : chips(PERIODS.filter((p) => season || p[0] === 'day'), 'period', st.period)}
      <section class="m-card">${rank ? rankRows() : highlightBody()}</section>`;
  }

  host.onclick = (e) => {
    const t = e.target.closest('[data-view],[data-grade],[data-scope],[data-metric],[data-period]');
    if (!t) return;
    const d = t.dataset;
    if (d.view) st.view = d.view === 'hl' ? 'hl' : 'rank';
    if (d.grade) { st.grade = d.grade; write('currentGrade', st.grade); }
    if (d.scope) st.scope = d.scope;
    if (d.metric) st.metric = d.metric;
    if (d.period) st.period = d.period;
    draw();
  };
  draw();
}
