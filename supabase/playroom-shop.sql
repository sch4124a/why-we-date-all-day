-- 아이템 샵과 포인트. playroom.sql을 실행한 다음에 한 번 실행해요.
-- 포인트는 기록이 저장될 때 서버가 쌓고, 산 물건은 영수증(무엇을 얼마에 샀는지)으로 남겨요.
-- 물건 목록과 가격표는 js/goods.js에 있어요. 서버는 물건 이름을 따지지 않으니 새 물건이 생겨도 여기는 고칠 것이 없어요.
-- 게임은 영수증의 값이 가격표보다 적으면 가진 것으로 치지 않아요. 그래서 싸게 산 척해도 소용이 없어요.

alter table playroom.player
  add column points int not null default 100 check (points >= 0), -- 처음 선물 100
  add column pay_day date not null default '2000-01-01',          -- 하루 한도용 (한국 날짜)
  add column pay_today int not null default 0,
  add column kit jsonb not null default '{}';                     -- 골라 둔 차림. 다른 휴대폰에서 로그인해도 그대로 입어요

create table playroom.owned (
  user_id uuid not null references playroom.player (user_id) on delete cascade,
  item text not null,
  paid int not null,
  bought_at timestamptz not null default now(),
  primary key (user_id, item)
);
alter table playroom.owned enable row level security; -- 정책이 없으니 아래 함수로만 읽고 써요

-- 판이 새로 저장될 때마다: 끝까지 하면 10, 이기면 10 더, 친구와 하면 10 더. 하루 300까지
create function playroom.pay() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  today date := (now() at time zone 'Asia/Seoul')::date;
  used int;
  got int;
begin
  select case when pay_day = today then pay_today else 0 end into used
    from playroom.player where user_id = new.user_id for update;
  got := greatest(0, least(10 + 10 * new.won::int + 10 * new.duo::int, 300 - used));
  update playroom.player set points = points + got, pay_day = today, pay_today = used + got
    where user_id = new.user_id;
  return null;
end $$;
create trigger pay after insert on playroom.play for each row execute function playroom.pay();

-- 내 지갑: 남은 포인트, 오늘 쌓은 포인트, 산 물건, 골라 둔 차림
create function playroom.wallet(p_uid uuid) returns jsonb
language sql stable set search_path = '' as $$
  select jsonb_build_object(
    'points', coalesce(max(p.points), 100),
    'today', coalesce(max(p.pay_today) filter (where p.pay_day = (now() at time zone 'Asia/Seoul')::date), 0),
    'owned', coalesce((select jsonb_object_agg(o.item, o.paid) from playroom.owned o where o.user_id = p_uid), '{}'::jsonb),
    'kit', coalesce((select k.kit from playroom.player k where k.user_id = p_uid), '{}'::jsonb))
  from playroom.player p where p.user_id = p_uid
$$;

-- 사기. 같은 물건을 두 번 눌러도 한 번만 내고, 예전에 덜 냈으면 모자란 만큼만 내요
create function playroom.buy(p_item text, p_price int) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := (select auth.uid());
  had int;
  cost int;
begin
  if uid is null then raise exception 'login required' using errcode = '42501'; end if;
  if p_item is null or p_item !~ '^[a-z0-9-]{1,24}$' or p_price is null or p_price not between 10 and 10000 then
    raise exception 'bad item' using errcode = '22023';
  end if;
  insert into playroom.player (user_id) values (uid) on conflict do nothing;
  perform 1 from playroom.player where user_id = uid for update;
  select paid into had from playroom.owned where user_id = uid and item = p_item;
  cost := p_price - coalesce(had, 0);
  if cost > 0 then
    update playroom.player set points = points - cost where user_id = uid and points >= cost;
    if not found then raise exception 'not enough points' using errcode = '22003'; end if;
    insert into playroom.owned (user_id, item, paid) values (uid, p_item, p_price)
      on conflict (user_id, item) do update set paid = excluded.paid;
  end if;
  return playroom.wallet(uid);
end $$;

-- 차림 적어 두기. 가진 물건인지, 예산 안인지는 게임이 시작할 때마다 다시 봐요
create function playroom.dress(p_kit jsonb) returns void
language plpgsql security definer set search_path = '' as $$
declare uid uuid := (select auth.uid());
begin
  if uid is null then raise exception 'login required' using errcode = '42501'; end if;
  if p_kit is null or jsonb_typeof(p_kit) <> 'object' or length(p_kit::text) > 1000 then raise exception 'bad kit' using errcode = '22023'; end if;
  insert into playroom.player (user_id, kit) values (uid, p_kit) on conflict (user_id) do update set kit = excluded.kit;
end $$;

-- 내 기록 읽기에 지갑을 더해요. 기록을 저장한 뒤에도 새 포인트가 바로 돌아가요 (나머지는 playroom.sql과 같아요)
alter function playroom.me(text) rename to me_record;
revoke all on function playroom.me_record(text) from authenticated;
create function playroom.me(p_game text) returns jsonb
language sql stable security definer set search_path = '' as $$
  select playroom.me_record(p_game) || jsonb_build_object('wallet', playroom.wallet((select auth.uid())))
$$;

revoke all on function playroom.pay(), playroom.wallet(uuid), playroom.buy(text, int), playroom.dress(jsonb), playroom.me(text) from public;
grant execute on function playroom.buy(text, int), playroom.dress(jsonb), playroom.me(text) to authenticated;

create function public.playroom_buy(item text, price int) returns jsonb
language sql security invoker set search_path = '' as $$ select playroom.buy(item, price) $$;
create function public.playroom_dress(kit jsonb) returns void
language sql security invoker set search_path = '' as $$ select playroom.dress(kit) $$;
revoke all on function public.playroom_buy(text, int), public.playroom_dress(jsonb) from public, anon, service_role;
grant execute on function public.playroom_buy(text, int), public.playroom_dress(jsonb) to authenticated;
