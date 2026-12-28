"use client";
import { useEffect, useRef, useState } from "react";
import { Cake, Download, Share2, Check, ArrowUpRight } from "lucide-react";
import type { Item } from "@/lib/store";
export function validDay(s: string) {
  if (typeof s !== "string" || !/^\d\d-\d\d$/.test(s)) return false;
  const [m, d] = s.split("-").map(Number);
  return m >= 1 && m <= 12 && d > 0 && d <= new Date(2000, m, 0).getDate();
}
function nextDay(s: string, now: Date) {
  const [m, d] = s.split("-").map(Number);
  const date = (y: number) =>
    new Date(y, m - 1, Math.min(d, new Date(y, m, 0).getDate()));
  const y = now.getFullYear();
  return date(y) < now ? date(y + 1) : date(y);
}
export default function Birthdays({
  template,
  contacts,
  add,
  mark,
  busy,
  send,
}: {
  template: string;
  contacts: Item[];
  add: (contact?: Item) => void;
  mark: (c: Item, key: string) => Promise<void>;
  busy: boolean;
  send: (c: Item, body: string) => void;
}) {
  const [id, pick] = useState(""),
    [theme, color] = useState(0),
    [wish, write] = useState(template),
    [error, err] = useState(""),
    [clock, tick] = useState(Date.now());
  const canvas = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const timer = setInterval(() => tick(Date.now()), 60000);
    return () => clearInterval(timer);
  }, []);
  useEffect(() => write(template), [template]);
  const now = new Date(
    new Date(clock + 19800000).toISOString().slice(0, 10) + "T00:00:00",
  );
  now.setHours(0, 0, 0, 0);
  const list = contacts
    .filter((c) => validDay(c.birthday || ""))
    .map((c) => ({ c, date: nextDay(c.birthday!, now) }))
    .sort((a, b) => +a.date - +b.date);
  const entry = list.find((x) => x.c.id === id) || list[0],
    c = entry?.c;
  const label = (date: Date) =>
    +date === +now
      ? "අද"
      : date.toLocaleDateString("en-GB", { month: "short", day: "numeric" });
  const key = entry ? entry.date.getFullYear() + "-" + c.birthday : "",
    done = c?.wished === key;
  const title = entry?.date
    .toLocaleDateString("en-GB", { day: "2-digit", month: "long" })
    .toUpperCase();
  useEffect(() => {
    const ctx = canvas.current?.getContext("2d");
    if (!ctx || !c) return;
    const [bg, ink, pop] = [
      ["#111113", "#fff", "#c9fb69"],
      ["#ffefdf", "#431e38", "#fa7056"],
      ["#162e77", "#fff", "#93e4ff"],
    ][theme];
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 1080, 1350);
    ctx.fillStyle = pop;
    for (let i = 0; i < 24; i++) {
      ctx.save();
      ctx.translate(540, 445);
      ctx.rotate((Math.PI * i) / 12);
      ctx.beginPath();
      ctx.ellipse(0, -158, 24, 112, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    ctx.fillStyle = ink;
    ctx.textAlign = "center";
    ctx.font = "500 34px sans-serif";
    ctx.fillText(title, 540, 110);
    ctx.font = "bold 82px sans-serif";
    ctx.fillText(
      wish.replaceAll("{{name}}", () => c.name) || "Happy birthday!",
      540,
      892,
      960,
    );
    ctx.fillStyle = pop;
    ctx.font = "bold 100px sans-serif";
    ctx.fillText(c.name, 540, 1050, 950);
    ctx.fillStyle = ink;
    ctx.font = "32px sans-serif";
    ctx.fillText("W I T H   B E S T   W I S H E S", 540, 1240);
  }, [theme, c, title, wish]);
  async function output(share: boolean) {
    err("");
    try {
      const blob = await new Promise<Blob | null>((r) =>
        canvas.current!.toBlob(r),
      );
      if (!blob) throw Error();
      const file = new File([blob], "birthday.png", { type: "image/png" });
      if (share && navigator.canShare?.({ files: [file] })) {
        await navigator.share({ files: [file] });
        return;
      }
      if (share)
        err("මෙම browser එකේ Share නැහැ. PNG එක බාගත කර WhatsApp එකට එක් කරන්න.");
      const a = document.createElement("a");
      a.href = URL.createObjectURL(file);
      a.download = file.name;
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 5000);
    } catch (e) {
      if ((e as Error).name !== "AbortError") err("නැවත උත්සාහ කරන්න.");
    }
  }
  return (
    <article className="birth">
      <h2>
        <Cake /> Birthday Wishes <small>{list.length}</small>
      </h2>
      {!entry ? (
        <>
          <p>Contact එකට උපන් මාසය සහ දිනය දාලා සුබපැතුම් කාඩ් එකක් හදන්න.</p>
        </>
      ) : (
        <>
          <label>
            ළඟම උපන්දින
            <select
              aria-label="Birthdays"
              value={c.id}
              onChange={(e) => {
                pick(e.target.value);
                err("");
              }}
            >
              {list.map(({ c, date }) => (
                <option key={c.id} value={c.id}>
                  {label(date)} · {c.name}{" "}
                  {c.wished === date.getFullYear() + "-" + c.birthday
                    ? "✓"
                    : ""}
                </option>
              ))}
            </select>
          </label>
          <div className="studio">
            <canvas
              aria-label="Birthday card"
              width="1080"
              height="1350"
              ref={canvas}
            />
            <div className="tools">
              <label>
                සුබපැතුම
                <input
                  maxLength={55}
                  value={wish}
                  onChange={(e) => write(e.target.value)}
                />
              </label>
              <div className="choices">
                {["Ink", "Peach", "Blue"].map((v, i) => (
                  <button
                    className="light"
                    key={v}
                    aria-pressed={theme === i}
                    onClick={() => color(i)}
                  >
                    {v}
                  </button>
                ))}
              </div>
              <div className="choices">
                <button className="light" onClick={() => output(false)}>
                  <Download /> PNG
                </button>
                <button onClick={() => output(true)}>
                  <Share2 /> Share
                </button>
              </div>
              {error && <p role="alert">{error}</p>}
              <button
                disabled={!c.consent || busy || !wish.trim() || done}
                onClick={() =>
                  send(
                    c,
                    wish.trim().replaceAll("{{name}}", () => c.name),
                  )
                }
                className="go"
              >
                WhatsApp · Text only <ArrowUpRight />
              </button>
              <button
                className="light"
                disabled={busy}
                onClick={() => mark(c, done ? "" : key)}
              >
                {done ? (
                  <>
                    <Check /> යැවූ බව ඉවත් කරන්න
                  </>
                ) : (
                  "යැවූ බව සලකුණු කරන්න"
                )}
              </button>
            </div>
          </div>
          <p>කාඩ් එක යවන්න Share ඔබන්න. යැවූ පසු ඔබම සලකුණු කරන්න.</p>
        </>
      )}
      <select
        aria-label="Add birthday"
        disabled={busy}
        value=""
        onChange={(e) => {
          if (e.target.value)
            add(contacts.find((x) => x.id === e.target.value));
        }}
      >
        <option value="">+ උපන්දිනයක් එක් කරන්න</option>
        <option value="new">අලුත් Contact එකක්</option>
        {contacts.map((x) => (
          <option key={x.id} value={x.id}>
            {x.name} · +{x.phone}
          </option>
        ))}
      </select>
    </article>
  );
}
