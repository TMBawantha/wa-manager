import { neon } from "@neondatabase/serverless";
import { NextRequest, NextResponse } from "next/server";
import { randomBytes, createHash, scrypt, timingSafeEqual } from "node:crypto";
const hash = (s: string) => createHash("sha256").update(s).digest("hex");
const random = () => randomBytes(32).toString("hex");
const derive = (p: string, s: string) =>
  new Promise<Buffer>((ok, fail) =>
    scrypt(
      p,
      s,
      64,
      { N: 131072, r: 8, p: 1, maxmem: 192 * 1024 * 1024 },
      (e, k) => (e ? fail(e) : ok(k)),
    ),
  );
const key = "__Host-wa-account";
function reply(status: number, token?: string) {
  const res = NextResponse.json(
    { ok: status === 200 },
    { status, headers: { "Cache-Control": "no-store" } },
  );
  if (token !== undefined)
    res.cookies.set(key, token, {
      secure: true,
      httpOnly: true,
      sameSite: "lax",
      path: "/",
      maxAge: token ? 2592000 : 0,
    });
  return res;
}
export async function POST(req: NextRequest) {
  try {
    if (
      req.headers.get("origin") !== "https://" + req.headers.get("host") ||
      req.headers.get("x-wa") !== "workspace"
    )
      return reply(403);
    const sql = neon(process.env.DATABASE_URL!);
    const { action, phone, password } = await req.json();
    const old = req.cookies.get(key)?.value;
    if (action === "logout") {
      if (old) await sql`delete from wa_sessions where id=${hash(old)}`;
      return reply(200, "");
    }
    if (
      !["login", "register"].includes(action) ||
      typeof phone !== "string" ||
      !/^[1-9]\d{7,14}$/.test(phone) ||
      typeof password !== "string" ||
      password.length < 12 ||
      password.length > 128
    )
      return reply(400);
    const ip =
      req.headers.get("x-vercel-forwarded-for") ||
      req.headers.get("x-real-ip") ||
      "unknown";
    const counts =
      await sql`insert into wa_attempts as a values(${hash("ip" + ip)},1,now()+interval '10 minutes'),(${hash("number" + phone)},1,now()+interval '10 minutes') on conflict(id) do update set attempts=case when a.expires<now() then 1 else a.attempts+1 end,expires=case when a.expires<now() then now()+interval '10 minutes' else a.expires end returning attempts`;
    if (counts.some((c) => c.attempts > 10)) return reply(429);
    const [user] =
      await sql`select password_hash from wa_users where phone=${phone}`;
    const [salt, stored] = (
      action === "login" && user ? user.password_hash : random()
    ).split(":");
    const result = await derive(password, salt);
    if (action === "register") {
      const [created] =
        await sql`insert into wa_users values(${phone},${salt + ":" + result.toString("hex")},${random()}) on conflict do nothing returning space`;
      if (!created) return reply(409);
    } else if (!stored || !timingSafeEqual(result, Buffer.from(stored, "hex")))
      return reply(401);
    const token = random();
    await sql.transaction([
      sql`delete from wa_sessions where expires<now() or id=${hash(old || "")}`,
      sql`insert into wa_sessions values(${hash(token)},${phone},now()+interval '30 days')`,
      sql`delete from wa_attempts where expires<now()`,
    ]);
    return reply(200, token);
  } catch {
    return reply(503);
  }
}
