// 게임 가입 창구. 아이디, 비밀번호, 닉네임으로 가입하기(join)와 계정 지우기(leave) 두 가지만 해요.
// 이 프로젝트의 메일 발송은 팀원에게만 되어서, 메일 확인이 필요한 일반 가입 대신 여기서 계정을 만들어요.
// 로그인 확인은 함수 안에서 직접 하므로 verify_jwt는 꺼 둡니다.
import postgres from "npm:postgres@3.4.7";

const URL_ = Deno.env.get("SUPABASE_URL")!;
const secret = () => {
  try { return JSON.parse(Deno.env.get("SUPABASE_SECRET_KEYS") ?? "").default as string; } catch { return ""; }
};
const KEY = secret() || Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const admin: Record<string, string> = KEY.startsWith("sb_") ? { apikey: KEY } : { apikey: KEY, authorization: `Bearer ${KEY}` };
const sql = postgres(Deno.env.get("SUPABASE_DB_URL")!, { prepare: false, max: 1, idle_timeout: 20, connect_timeout: 10 });

const reply = (body: unknown, status = 200) =>
  new Response(body === null ? null : JSON.stringify(body), {
    status,
    headers: {
      "content-type": "application/json; charset=utf-8",
      "cache-control": "no-store",
      "access-control-allow-origin": "*",
      "access-control-allow-headers": "authorization, apikey, content-type",
      "access-control-allow-methods": "POST",
      "access-control-max-age": "86400",
    },
  });

const sha = async (s: string) =>
  [...new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s)))].map((x) => x.toString(16).padStart(2, "0")).join("");
// js/account.js의 mailOf와 똑같아야 해요. 실제로는 메일이 갈 수 없는 주소예요
const mailOf = async (id: string) => `${(await sha(id.toLowerCase())).slice(0, 40)}@player.playroom.invalid`;

async function join(b: Record<string, unknown>, req: Request) {
  const id = typeof b.id === "string" ? b.id.toLowerCase() : "";
  const name = typeof b.name === "string" ? b.name.normalize("NFC").trim() : ""; // 닉네임. 겹쳐도 돼요
  const password = typeof b.password === "string" ? b.password : "";
  if (!/^[a-z0-9_]{4,16}$/.test(id)) return reply({ err: "id" }, 400);
  if (!/^[\p{L}\p{N}_ ]{1,10}$/u.test(name)) return reply({ err: "name" }, 400);
  if (password.length < 8 || new TextEncoder().encode(password).length > 72) return reply({ err: "password" }, 400);
  const ip = req.headers.get("cf-connecting-ip") ?? req.headers.get("x-forwarded-for")?.split(",")[0].trim() ?? "";
  const [{ ok }] = await sql`select playroom.may_join(${(await sha(KEY + ip)).slice(0, 32)}) as ok`;
  if (!ok) return reply({ err: "slow" }, 429);
  const r = await fetch(`${URL_}/auth/v1/admin/users`, {
    method: "POST",
    headers: { ...admin, "content-type": "application/json" },
    body: JSON.stringify({
      email: await mailOf(id), password, email_confirm: true,
      user_metadata: { name, login: id }, app_metadata: { app: "playroom" },
    }),
  });
  if (r.ok) return reply({ ok: true });
  const e = await r.json().catch(() => ({}));
  const code = e.error_code ?? e.code;
  if (code === "email_exists" || code === "user_already_exists") return reply({ err: "taken" }, 409);
  if (code === "weak_password") return reply({ err: "password" }, 400);
  console.error("join", r.status, code);
  return reply({ err: "server" }, 500);
}

async function leave(req: Request) {
  const authorization = req.headers.get("authorization") ?? "";
  const who = await fetch(`${URL_}/auth/v1/user`, { headers: { apikey: KEY, authorization } });
  const user = who.ok ? await who.json() : null;
  if (!user?.id || user.role !== "authenticated") return reply({ err: "login" }, 401);
  const r = await fetch(`${URL_}/auth/v1/admin/users/${user.id}`, { method: "DELETE", headers: admin });
  if (!r.ok) { console.error("leave", r.status); return reply({ err: "server" }, 500); }
  return reply({ ok: true }); // 기록은 계정과 함께 지워져요 (on delete cascade)
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return reply(null, 204);
  if (req.method !== "POST") return reply({ err: "bad" }, 405);
  try {
    const text = await req.text();
    const b = text.length < 2000 ? JSON.parse(text) : null;
    if (b?.op === "join") return await join(b, req);
    if (b?.op === "leave") return await leave(req);
    return reply({ err: "bad" }, 400);
  } catch (e) {
    if (e instanceof SyntaxError) return reply({ err: "bad" }, 400);
    console.error("playroom", (e as Error)?.message);
    return reply({ err: "server" }, 500);
  }
});
