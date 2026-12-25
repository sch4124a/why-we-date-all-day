-- 친구에게 포인트 선물하기. playroom.sql과 playroom-shop.sql 다음에 실행해요. 여러 번 실행해도 괜찮고, 이미 있는 포인트와 기록은 바꾸지 않아요.
-- 게임해서 모은 포인트만 보낼 수 있어요. 가입 선물 100과 선물로 받은 것은 다시 보낼 수 없어서, 계정을 여러 개 만들어 몰아주지 못해요.
-- 하루에 보내는 것도 받는 것도 300까지. 숫자를 바꾸면 js/goods.js의 GIFT도 같이 바꿔요.

create table if not exists playroom.gift (
  id uuid primary key,                  -- 휴대폰이 붙인 번호. 두 번 눌러도 한 번만 보내요
  sender uuid references playroom.player (user_id) on delete set null,
  receiver uuid not null references playroom.player (user_id) on delete cascade,
  amount int not null check (amount between 10 and 300 and amount % 10 = 0),
  at timestamptz not null default now(),
  seen boolean not null default false   -- 받은 사람이 알림을 봤는지
);
create index if not exists gift_receiver on playroom.gift (receiver, at desc);
create index if not exists gift_sender on playroom.gift (sender, at desc);
alter table playroom.gift enable row level security; -- 정책이 없으니 아래 함수로만 읽고 써요
alter table playroom.player
  add column if not exists look_day date not null default '2000-01-01', -- 아이디 찾기 하루 한도용
  add column if not exists look_today int not null default 0;

create or replace function playroom.nick(p_uid uuid) returns text
language sql stable set search_path = '' as $$
  select left(coalesce((select nullif(btrim(raw_user_meta_data ->> 'name'), '') from auth.users where id = p_uid), '플레이어'), 20)
$$;
create or replace function playroom.today() returns timestamptz -- 한국 시간으로 오늘이 시작한 때
language sql stable set search_path = '' as $$ select date_trunc('day', now() at time zone 'Asia/Seoul') at time zone 'Asia/Seoul' $$;

-- 지금 보낼 수 있는 포인트. 물건은 받은 포인트부터 쓴 것으로 쳐요
create or replace function playroom.can_gift(p_uid uuid) returns int
language sql stable set search_path = '' as $$
  select greatest(0, least(p.points,
    p.points - 100 + (select coalesce(sum(paid), 0) from playroom.owned where user_id = p_uid) - (select coalesce(sum(amount), 0) from playroom.gift where receiver = p_uid),
    300 - (select coalesce(sum(amount), 0) from playroom.gift where sender = p_uid and at >= playroom.today())))::int
  from playroom.player p where p.user_id = p_uid
$$;

-- 내 지갑에 두 가지를 더해요: 지금 보낼 수 있는 포인트(can)와 아직 못 본 선물(gifts). 나머지는 playroom-shop.sql과 같아요
create or replace function playroom.wallet(p_uid uuid) returns jsonb
language sql stable set search_path = '' as $$
  select jsonb_build_object(
    'points', coalesce(max(p.points), 100),
    'today', coalesce(max(p.pay_today) filter (where p.pay_day = (now() at time zone 'Asia/Seoul')::date), 0),
    'owned', coalesce((select jsonb_object_agg(o.item, o.paid) from playroom.owned o where o.user_id = p_uid), '{}'::jsonb),
    'kit', coalesce((select k.kit from playroom.player k where k.user_id = p_uid), '{}'::jsonb),
    'can', coalesce(playroom.can_gift(p_uid), 0),
    'gifts', coalesce((select jsonb_agg(jsonb_build_object('name', case when g.sender is null then '떠난 친구' else playroom.nick(g.sender) end, 'points', g.amount, 'at', g.at) order by g.at)
      from (select * from playroom.gift where receiver = p_uid and not seen order by at limit 20) g), '[]'::jsonb))
  from playroom.player p where p.user_id = p_uid
$$;

-- 아이디로 한 명 찾기. 똑같이 적어야 나오고 하루 50번까지만. 못 찾으면 null
-- 닉네임과 같이 있는 metadata의 아이디는 본인이 바꿀 수 있으니 보지 않고, 로그인 주소(js/account.js의 mailOf)로 찾아요
create or replace function playroom.find(p_uid uuid, p_login text) returns uuid
language plpgsql set search_path = '' as $$
begin
  insert into playroom.player (user_id) values (p_uid) on conflict do nothing;
  update playroom.player set look_day = current_date, look_today = case when look_day = current_date then look_today else 0 end + 1
    where user_id = p_uid and (look_day <> current_date or look_today < 50);
  if not found then raise exception 'slow' using errcode = 'P0001'; end if;
  return (select id from auth.users where is_sso_user = false and raw_app_meta_data ->> 'app' = 'playroom'
    and email = left(encode(sha256(convert_to(lower(btrim(p_login)), 'UTF8')), 'hex'), 40) || '@player.playroom.invalid');
end $$;

create or replace function playroom.friend(p_login text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := (select auth.uid());
  rid uuid;
begin
  if uid is null then raise exception 'login required' using errcode = '42501'; end if;
  rid := playroom.find(uid, p_login);
  if rid is null then return jsonb_build_object('err', 'none'); end if;
  if rid = uid then return jsonb_build_object('err', 'self'); end if;
  return jsonb_build_object('name', playroom.nick(rid));
end $$;

-- 보내기. 안 되는 까닭은 err로 돌려주고, 잘 되면 새 지갑을 돌려줘요
create or replace function playroom.send_gift(p_id uuid, p_login text, p_amount int) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := (select auth.uid());
  rid uuid;
begin
  if uid is null then raise exception 'login required' using errcode = '42501'; end if;
  if p_id is null or p_amount is null or p_amount not between 10 and 300 or p_amount % 10 <> 0 then return jsonb_build_object('err', 'bad'); end if;
  perform pg_advisory_xact_lock(hashtext('playroom.gift')); -- 선물은 한 번에 하나씩. 서로 동시에 보내도 엉키지 않아요
  if exists (select 1 from playroom.gift where id = p_id and sender = uid) then return playroom.wallet(uid); end if;
  rid := playroom.find(uid, p_login);
  if rid is null then return jsonb_build_object('err', 'none'); end if;
  if rid = uid then return jsonb_build_object('err', 'self'); end if;
  perform 1 from playroom.player where user_id = uid for update;
  if p_amount > playroom.can_gift(uid) then return jsonb_build_object('err', 'short'); end if;
  if p_amount + (select coalesce(sum(amount), 0) from playroom.gift where receiver = rid and at >= playroom.today()) > 300 then return jsonb_build_object('err', 'full'); end if;
  insert into playroom.player (user_id) values (rid) on conflict do nothing;
  insert into playroom.gift (id, sender, receiver, amount) values (p_id, uid, rid, p_amount);
  update playroom.player set points = points - p_amount where user_id = uid;
  update playroom.player set points = points + p_amount where user_id = rid;
  return playroom.wallet(uid);
end $$;

-- 주고받은 선물 최근 10개. 시각을 주면 그때까지 받은 것은 본 것으로 적어요
create or replace function playroom.gift_box(p_seen timestamptz) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare uid uuid := (select auth.uid());
begin
  if uid is null then raise exception 'login required' using errcode = '42501'; end if;
  update playroom.gift set seen = true where receiver = uid and not seen and at <= p_seen;
  return coalesce((select jsonb_agg(jsonb_build_object('out', x.sender is not distinct from uid, 'points', x.amount, 'at', x.at,
      'name', case when x.sender is null then '떠난 친구' when x.sender = uid then playroom.nick(x.receiver) else playroom.nick(x.sender) end) order by x.at desc)
    from (select * from playroom.gift where receiver = uid or sender = uid order by at desc limit 10) x), '[]'::jsonb);
end $$;

revoke all on function playroom.nick(uuid), playroom.today(), playroom.can_gift(uuid), playroom.wallet(uuid), playroom.find(uuid, text),
  playroom.friend(text), playroom.send_gift(uuid, text, int), playroom.gift_box(timestamptz) from public;
grant execute on function playroom.friend(text), playroom.send_gift(uuid, text, int), playroom.gift_box(timestamptz) to authenticated;

create or replace function public.playroom_friend(login text) returns jsonb
language sql security invoker set search_path = '' as $$ select playroom.friend(login) $$;
create or replace function public.playroom_gift(id uuid, login text, amount int) returns jsonb
language sql security invoker set search_path = '' as $$ select playroom.send_gift(id, login, amount) $$;
create or replace function public.playroom_gift_box(seen timestamptz) returns jsonb
language sql security invoker set search_path = '' as $$ select playroom.gift_box(seen) $$;
revoke all on function public.playroom_friend(text), public.playroom_gift(uuid, text, int), public.playroom_gift_box(timestamptz) from public, anon, service_role;
grant execute on function public.playroom_friend(text), public.playroom_gift(uuid, text, int), public.playroom_gift_box(timestamptz) to authenticated;
