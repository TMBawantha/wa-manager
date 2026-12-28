import { neon } from "@neondatabase/serverless";
import { randomBytes, createHash } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { blank, type Item } from "@/lib/store";
const guestContact = ({ id, name, phone, tags, date, consent }: Item) => ({
  ...blank,
  kind: "contacts",
  id,
  name,
  phone,
  tags,
  date,
  consent,
});
const fields = new Set([...Object.keys(blank), "tags"]);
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
  const account = req.cookies.get("__Host-wa-account")?.value;
  const sql = neon(process.env.DATABASE_URL!);
  let phone = "",
    space = "";
  if (account) {
    const [user] =
      await sql`select phone,space from wa_sessions join wa_users using(phone) where id=${createHash("sha256").update(account).digest("hex")} and expires>now()`;
    if (!user) {
      const res = reply({}, 401);
      res.cookies.set("__Host-wa-account", "", {
        secure: true,
        httpOnly: true,
        path: "/",
        maxAge: 0,
      });
      return res;
    }
    phone = user.phone;
    space = user.space;
  }
  if (!space && (!token || !/^[a-f0-9]{64}$/.test(token))) {
    if (req.method !== "GET") return reply({}, 401);
    const fresh = randomBytes(32).toString("hex");
    const response = reply({
      items: [],
      rev: -1,
      scope: createHash("sha256")
        .update("scope" + fresh)
        .digest("hex"),
    });
    response.cookies.set(key, fresh, {
      httpOnly: true,
      secure: true,
      sameSite: "lax",
      path: "/",
      maxAge: 31536000,
    });
    return response;
  }
  const visitor = space || createHash("sha256").update(token!).digest("hex");
  const scope = createHash("sha256")
    .update("scope" + (account || token))
    .digest("hex");
  if (req.method === "GET") {
    const [data] =
      await sql`select rev,items from wa_spaces where visitor=${visitor}`;
    const rows: Item[] = data?.items ?? [];
    return reply({
      items: phone
        ? rows
        : rows.filter((i) => i.kind === "contacts").map(guestContact),
      rev: data?.rev ?? -1,
      scope,
      phone,
    });
  }
  if (req.headers.get("x-scope") !== scope) return reply({}, 409);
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
        typeof (i.birthday ?? "") !== "string" ||
        typeof (i.wished ?? "") !== "string" ||
        typeof (i.tags ?? "") !== "string",
    )
  )
    return reply({}, 400);
  let records: Item[] = items;
  if (!phone) {
    if (
      records.some(
        (i) =>
          i.kind !== "contacts" ||
          i.targets.length ||
          i.body ||
          i.status ||
          Object.keys(i).some((k) => !fields.has(k)),
      )
    )
      return reply({}, 403);
    const [prior] =
      await sql`select rev,items from wa_spaces where visitor=${visitor}`;
    if ((prior?.rev ?? -1) !== rev) return reply({}, 409);
    const old: Item[] = prior?.items ?? [];
    const restricted = old.filter((i) => i.kind !== "contacts");
    const ids = new Set(restricted.map((i) => i.id));
    const contacts = new Map(
      old.filter((i) => i.kind === "contacts").map((i) => [i.id, i]),
    );
    for (const i of records) {
      if (!i.id || ids.has(i.id)) return reply({}, 400);
      ids.add(i.id);
    }
    // Preserve legacy guest records, but never serialize them to the browser.
    records = [
      ...records.map((i) => ({ ...contacts.get(i.id), ...guestContact(i) })),
      ...restricted,
    ];
  }
  const json = JSON.stringify(records);
  if (Buffer.byteLength(json) > 1000000 || records.length > 3000)
    return reply({}, 413);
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
