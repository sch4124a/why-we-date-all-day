-- 게임 기록 저장소. 게임은 id(영어 소문자)로 구분하고, 새 게임이 생겨도 여기는 고칠 것이 없어요.
-- 이 데이터베이스는 다른 앱과 같이 쓰므로 게임 것은 전부 playroom 스키마 안에 두고,
-- 바깥(public)에는 playroom_ 으로 시작하는 창구 함수 두 개만 냅니다.
-- 표에는 아무도 직접 손댈 수 없고, 로그인한 사람은 아래 함수로 자기 기록만 읽고 씁니다.

create schema playroom;
grant usage on schema playroom to authenticated;

create table playroom.player (
  user_id uuid primary key references auth.users (id) on delete cascade,
  day date not null default current_date,
  day_games int not null default 0,
  created_at timestamptz not null default now()
);

-- 누적 기록: 게임과 역할마다 한 줄, 역할이 빈 줄은 그 게임 전체
create table playroom.tally (
  user_id uuid not null references playroom.player (user_id) on delete cascade,
  game text not null,
  role text not null,
  games int not null default 0,
  wins int not null default 0,
  duo_games int not null default 0,
  duo_wins int not null default 0,
  clean_wins int not null default 0,    -- 점수(물린 횟수) 0으로 이긴 판
  best_secs numeric(6, 1),              -- 이긴 판 중 가장 빠른 시간
  best_score numeric(9, 1),             -- 가장 높은 점수
  streak int not null default 0,
  best_streak int not null default 0,
  primary key (user_id, game, role)
);

-- 최근 판 (게임마다 50판, 한 사람에 모두 400판까지만 보관)
create table playroom.play (
  user_id uuid not null references playroom.player (user_id) on delete cascade,
  id uuid not null,                     -- 휴대폰이 붙인 번호. 같은 판이 두 번 와도 한 번만 세요
  game text not null check (game ~ '^[a-z]{1,12}$'),
  played_at timestamptz not null,
  duo boolean not null,
  role text not null check (role ~ '^[a-z]{1,12}$'),
  level text check (level ~ '^[a-z0-9]{1,12}$'),
  map text check (map ~ '^[a-z0-9]{1,12}$'),
  won boolean not null,
  score numeric(9, 1) not null check (score between 0 and 1000000),
  secs numeric(6, 1) not null check (secs between 0 and 3600),
  primary key (user_id, id)
);
create index play_recent on playroom.play (user_id, game, played_at desc);

-- 이름 가입 횟수 제한용 (하루 지나면 지움). 접속 주소는 되돌릴 수 없게 바꿔서 넣어요
create table playroom.join_log (
  id bigint generated always as identity primary key,
  ip_hash text not null,
  at timestamptz not null default now()
);
create index join_log_at on playroom.join_log (at);

alter table playroom.player enable row level security;
alter table playroom.tally enable row level security;
alter table playroom.play enable row level security;
alter table playroom.join_log enable row level security;

-- 내 기록 읽기
create function playroom.me(p_game text) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  uid uuid := (select auth.uid());
  nm text;
begin
  if uid is null then raise exception 'login required' using errcode = '42501'; end if;
  select coalesce(nullif(btrim(m ->> 'name'), ''), nullif(btrim(m ->> 'full_name'), ''), '플레이어')
    into nm from (select u.raw_user_meta_data as m from auth.users u where u.id = uid) x;
  if nm is null then raise exception 'login required' using errcode = '42501'; end if;
  return jsonb_build_object(
    'name', left(nm, 20),
    'tally', coalesce((
      select jsonb_object_agg(case t.role when '' then 'all' else t.role end, to_jsonb(t) - 'user_id' - 'game' - 'role')
      from playroom.tally t where t.user_id = uid and t.game = p_game), '{}'::jsonb),
    'recent', coalesce((
      select jsonb_agg(to_jsonb(g) order by g.at desc) from (
        select played_at as at, duo, role, level, map, won, score, secs
        from playroom.play where user_id = uid and game = p_game order by played_at desc limit 10
      ) g), '[]'::jsonb)
  );
end $$;

-- 끝난 판 저장하고 p_game 기록 돌려받기. 한 번에 30판, 하루 300판까지
create function playroom.save(p_plays jsonb, p_game text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := (select auth.uid());
  used int;
  e jsonb;
  g playroom.play;
  got boolean;
begin
  if uid is null then raise exception 'login required' using errcode = '42501'; end if;
  if jsonb_typeof(p_plays) is distinct from 'array' or jsonb_array_length(p_plays) > 30 then
    raise exception 'bad plays' using errcode = '22023';
  end if;
  insert into playroom.player (user_id) values (uid) on conflict do nothing;
  select case when day = current_date then day_games else 0 end into used
    from playroom.player where user_id = uid for update;

  for e in select x from jsonb_array_elements(p_plays) with ordinality t (x, i) order by i loop
    exit when used >= 300;
    begin
      g := null;
      g.user_id := uid;
      g.id := (e ->> 'id')::uuid;
      g.game := e ->> 'game';
      g.played_at := greatest(least(coalesce((e ->> 'at')::timestamptz, now()), now()), now() - interval '60 days');
      g.duo := coalesce((e ->> 'duo')::boolean, false);
      g.role := e ->> 'role';
      g.level := e ->> 'level';
      g.map := e ->> 'map';
      g.won := (e ->> 'won')::boolean;
      g.score := coalesce((e ->> 'score')::numeric, 0);
      g.secs := coalesce((e ->> 'secs')::numeric, 0);
      if (select count(*) from playroom.tally where user_id = uid) >= 100 and not exists (
        select 1 from playroom.tally where user_id = uid and game = g.game and role = g.role
      ) then raise check_violation; end if; -- 없는 게임 이름을 마구 만들어 채우지 못하게
      insert into playroom.play select g.* on conflict do nothing;
      got := found;
    exception when data_exception or integrity_constraint_violation then
      got := false;                     -- 이상한 판 하나 때문에 나머지까지 못 남기지 않게
    end;
    continue when not got;
    used := used + 1;

    insert into playroom.tally as t
      (user_id, game, role, games, wins, duo_games, duo_wins, clean_wins, best_secs, best_score, streak, best_streak)
    select uid, g.game, r, 1, g.won::int, g.duo::int, (g.duo and g.won)::int, (g.won and g.score = 0)::int,
      case when g.won then g.secs end, g.score, g.won::int, g.won::int
    from unnest(array['', g.role]) r
    on conflict (user_id, game, role) do update set
      games = t.games + 1,
      wins = t.wins + excluded.wins,
      duo_games = t.duo_games + excluded.duo_games,
      duo_wins = t.duo_wins + excluded.duo_wins,
      clean_wins = t.clean_wins + excluded.clean_wins,
      best_secs = least(t.best_secs, excluded.best_secs),
      best_score = greatest(t.best_score, excluded.best_score),
      streak = case when g.won then t.streak + 1 else 0 end,
      best_streak = greatest(t.best_streak, case when g.won then t.streak + 1 else 0 end);
  end loop;

  update playroom.player set day = current_date, day_games = used where user_id = uid;
  delete from playroom.play where user_id = uid and id in (
    select o.id from (
      select id, row_number() over (partition by game order by played_at desc, id) as k,
        row_number() over (order by played_at desc, id) as n
      from playroom.play where user_id = uid
    ) o where o.k > 50 or o.n > 400
  );
  return playroom.me(p_game);
end $$;

-- 이름으로 가입해도 되는지 (가입 창구만 불러요): 한 주소에서 한 시간 20번, 전체 하루 300번
create function playroom.may_join(p_ip_hash text) returns boolean
language plpgsql set search_path = '' as $$
begin
  perform pg_advisory_xact_lock(hashtext('playroom.join'));
  delete from playroom.join_log where at < now() - interval '1 day';
  if (select count(*) from playroom.join_log) >= 300
    or (select count(*) from playroom.join_log where ip_hash = p_ip_hash and at > now() - interval '1 hour') >= 20
  then return false; end if;
  insert into playroom.join_log (ip_hash) values (p_ip_hash);
  return true;
end $$;

revoke all on function playroom.me(text), playroom.save(jsonb, text), playroom.may_join(text) from public;
grant execute on function playroom.me(text), playroom.save(jsonb, text) to authenticated;

-- 게임이 부르는 창구. 부른 사람 권한 그대로 돌고, 로그인한 사람만 부를 수 있어요
create function public.playroom_me(game text) returns jsonb
language sql stable security invoker set search_path = '' as $$ select playroom.me(game) $$;
create function public.playroom_save(plays jsonb, game text) returns jsonb
language sql security invoker set search_path = '' as $$ select playroom.save(plays, game) $$;
revoke all on function public.playroom_me(text), public.playroom_save(jsonb, text) from public, anon, service_role;
grant execute on function public.playroom_me(text), public.playroom_save(jsonb, text) to authenticated;
