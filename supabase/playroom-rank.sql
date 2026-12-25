-- 랭킹. playroom.sql과 playroom-shop.sql 다음에 실행해요. 여러 번 실행해도 괜찮아요.
-- 이긴 판마다 트로피가 쌓이고, 트로피가 많은 순서로 줄을 세워요. 샵에서 쓰는 포인트와는 따로예요.
-- 게임은 id로만 구분하니 새 게임이 생겨도 여기는 고칠 것이 없어요.

-- 한 판에 받는 트로피: 순한맛 1, 보통맛 2, 매운맛 3, 친구와 3. 바꾸면 js/rank.js의 설명도 같이 바꿔요
create or replace function playroom.cups(p_won boolean, p_duo boolean, p_level text) returns int
language sql immutable set search_path = '' as $$
  select case when not p_won then 0 when p_duo or p_level = 'hard' then 3 when p_level = 'normal' then 2 else 1 end
$$;

-- 누적 기록에 트로피 칸을 더하고, 이미 한 판이 있으면 처음 한 번만 채워요
do $$ begin
  if not exists (select 1 from information_schema.columns where table_schema = 'playroom' and table_name = 'tally' and column_name = 'cups') then
    alter table playroom.tally add column cups int not null default 0;
    update playroom.tally t set cups = s.n
      from (select user_id, game, sum(playroom.cups(won, duo, level)) as n from playroom.play group by user_id, game) s
      where t.user_id = s.user_id and t.game = s.game and t.role = '';
  end if;
end $$;

-- 판이 새로 저장될 때마다 그 게임 전체 줄(역할이 빈 줄)에 더해요. 줄이 아직 없으면 만들고, 나머지 칸은 이어서 save가 채워요
create or replace function playroom.add_cups() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into playroom.tally as t (user_id, game, role, cups)
    values (new.user_id, new.game, '', playroom.cups(new.won, new.duo, new.level))
    on conflict (user_id, game, role) do update set cups = t.cups + excluded.cups;
  return null;
end $$;
create or replace trigger cups after insert on playroom.play for each row when (new.won) execute function playroom.add_cups();

-- 랭킹 읽기: 게임 id를 주면 그 게임만, 비우면 전부 더해서. 50등까지와 내 줄을 돌려줘요.
-- 다른 사람 것은 닉네임, 승수, 트로피와 시상대에 설 때 입을 옷만 나가요. 로그인 아이디와 계정 번호는 내보내지 않아요.
create or replace function playroom.ranking(p_game text) returns jsonb
language sql stable security definer set search_path = '' as $$
  with s as (
    select user_id, sum(cups) as cups, sum(wins) as wins, greatest(sum(games), 1) as games
    from playroom.tally where role = '' and (coalesce(p_game, '') = '' or game = p_game)
    group by user_id having sum(cups) > 0
  ), r as (
    select s.*, rank() over w as no, row_number() over (order by cups desc, wins / games::numeric desc, user_id) as n
    from s window w as (order by cups desc, wins / games::numeric desc)
  ), t as (
    select r.*, r.user_id is not distinct from (select auth.uid()) as me,
      left(coalesce(nullif(btrim(u.raw_user_meta_data ->> 'name'), ''), '플레이어'), 20) as name,
      coalesce((select case when a.role = 'man' then 'man' else 'girl' end from playroom.tally a
        where a.user_id = r.user_id and a.role in ('man', 'crew', 'girl') group by 1 order by sum(a.games) desc limit 1), 'man') as who
    from r join auth.users u on u.id = r.user_id
    where r.n <= 50 or r.user_id = (select auth.uid())
  )
  select jsonb_build_object('total', (select count(*) from s), 'list', coalesce(jsonb_agg(jsonb_build_object(
    'no', t.no, 'name', t.name, 'cups', t.cups, 'wins', t.wins, 'games', t.games, 'me', t.me, 'who', t.who,
    'wear', case when t.n <= 3 then left(p.kit -> t.who ->> 'wear', 12) end) order by t.n), '[]'::jsonb))
  from t join playroom.player p on p.user_id = t.user_id
$$;

revoke all on function playroom.cups(boolean, boolean, text), playroom.add_cups(), playroom.ranking(text) from public;
grant usage on schema playroom to anon; -- 랭킹은 로그인 전에도 볼 수 있어요. 표는 여전히 아무도 직접 못 봐요
grant execute on function playroom.ranking(text) to anon, authenticated;

create or replace function public.playroom_rank(game text) returns jsonb
language sql stable security invoker set search_path = '' as $$ select playroom.ranking(game) $$;
revoke all on function public.playroom_rank(text) from public, service_role;
grant execute on function public.playroom_rank(text) to anon, authenticated;
