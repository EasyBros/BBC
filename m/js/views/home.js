export function render(host, ctx) {
  const { data } = ctx;
  const members = data.members.filter((row) => row.is_active !== false).length;
  const games = new Set(data.v_game_players.map((row) => row.game_id)).size;
  host.innerHTML = `<section class="m-card"><h2 class="m-h">데이터 연결 확인</h2>
    <dl class="m-kv"><div><dt>멤버</dt><dd>${members}명</dd></div><div><dt>모임</dt><dd>${data.sessions.length}회</dd></div><div><dt>경기</dt><dd>${games}건</dd></div></dl></section>
    <section class="m-card m-empty"><p>홈 화면은 단계 3에서 구현합니다.</p></section>`;
}
