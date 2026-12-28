import { neon } from "@neondatabase/serverless";
import { randomBytes, createHash } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
const key = "__Host-wa";
const reply = (data: object, status = 200) =>
  NextResponse.json(data, {
    status,
    headers: { "Cache-Control": "private, no-store" },
  });
async function route(req: NextRequest) {
  const token = req.cookies.get(key)?.value;
  if (
    req.headers.get("x-wa") !== "workspace" ||
    (req.headers.get("origin") &&
      req.headers.get("origin") !== "https://" + req.headers.get("host"))
  )
    return reply({}, 403);
  if (!token || !/^[a-f0-9]{64}$/.test(token)) {
    if (req.method !== "GET") return reply({}, 401);
    const response = reply({ items: [], rev: -1 });
    response.cookies.set(key, randomBytes(32).toString("hex"), {
      httpOnly: true,
      secure: true,
      sameSite: "lax",
      path: "/",
      maxAge: 31536000,
    });
    return response;
  }
  const visitor = createHash("sha256").update(token).digest("hex");
  const sql = neon(process.env.DATABASE_URL!);
  if (req.method === "GET") {
    const [data] =
      await sql`select rev,items from wa_spaces where visitor=${visitor}`;
    return reply(data || { items: [], rev: -1 });
  }
  const raw = await req.text();
  if (Buffer.byteLength(raw) > 1000000) return reply({}, 413);
  const { items, rev } = JSON.parse(raw) || {};
  if (
    !Number.isSafeInteger(rev) ||
    rev < -1 ||
    !Array.isArray(items) ||
    items.length > 3000 ||
    items.some(
      (i) =>
        !i ||
        !["contacts", "messages", "templates", "campaigns"].includes(i.kind) ||
        !["id", "name", "body", "phone", "status"].every(
          (k) => typeof i[k] === "string",
        ) ||
        typeof i.consent !== "boolean" ||
        !Number.isFinite(i.date) ||
        !Array.isArray(i.targets) ||
        i.targets.some((t: unknown) => typeof t !== "string") ||
        typeof (i.tags ?? "") !== "string",
    )
  )
    return reply({}, 400);
  const json = JSON.stringify(items);
  const [row] =
    rev === -1
      ? await sql`insert into wa_spaces(visitor,rev,items) values(${visitor},0,${json}::jsonb) on conflict do nothing returning rev`
      : await sql`update wa_spaces set items=${json}::jsonb,rev=rev+1,updated=now() where visitor=${visitor} and rev=${rev} returning rev`;
  return row ? reply(row) : reply({}, 409);
}
export async function GET(req: NextRequest) {
  try {
    return await route(req);
  } catch (e) {
    return reply({}, e instanceof SyntaxError ? 400 : 503);
  }
}
export const PUT = GET;
