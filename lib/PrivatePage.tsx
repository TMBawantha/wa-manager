import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { neon } from "@neondatabase/serverless";
import { createHash } from "node:crypto";
export default async function PrivatePage() {
  const token = (await cookies()).get("__Host-wa-account")?.value;
  if (!token) redirect("/");
  const sql = neon(process.env.DATABASE_URL!);
  const [valid] =
    await sql`select 1 from wa_sessions join wa_users using(phone) where id=${createHash("sha256").update(token).digest("hex")} and expires>now()`;
  if (!valid) redirect("/");
  return null;
}
