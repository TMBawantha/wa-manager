import { useState, useEffect } from "react";
import { blank, type Item } from "@/lib/store";
export const birthday = {
  ...blank,
  id: "builtin-birthday",
  kind: "templates",
  name: "Birthday Wishes",
  repeat: "birthday",
  body: "සුබ උපන්දිනයක් {{name}}! 🎂",
};
export const todaySL = () =>
  new Date(Date.now() + 19800000).toISOString().slice(0, 10);
const labels: Record<string, string> = {
  once: "එක් වරක්",
  annual: "වසරකට වරක්",
  birthday: "උපන්දිනයට",
};
export const caption = (i: Item) =>
  i.repeat ? labels[i.repeat] + (i.when ? " · "+i.when : "") : "";
export function Timing({
  item,
  patch,
}: {
  item: Item;
  patch: (x: Partial<Item>) => void;
}) {
  return (
    <>
      <label>
        කාලසටහන · Sri Lanka
        <select
          aria-label="Schedule"
          value={item.repeat || ""}
          onChange={(e) =>
            patch({
              repeat: e.target.value,
              when: e.target.value ? item.when || todaySL() : "",
            })
          }
        >
          <option value="">දිනයක් නැත</option>
          {Object.entries(labels).map(([v, l]) => (
            <option key={v} value={v}>
              {l}
            </option>
          ))}
        </select>
      </label>
      {item.repeat && (
        <label>
          {item.repeat === "once" ? "දිනය" : "ආරම්භක දිනය"}
          <input
            type="date"
            required
            value={item.when || todaySL()}
            onChange={(e) => patch({ when: e.target.value })}
          />
        </label>
      )}
      <small>
        {item.kind === "templates" ? "Start campaign ඔබා ලබන්නන් තෝරන්න. " : ""}
        නියමිත දිනට ලැයිස්තුව හැදේ. Send ඔබම කරන්න.
      </small>
    </>
  );
}
export function occurrence(i: Item, d: string, people: Item[]) {
  if (!i.repeat) return i;
  if (!d || d < (i.when || "") || (i.repeat === "once" && d !== i.when)) return;
  const matches = (md?: string) =>
    md === d.slice(5) ||
    (md === "02-29" &&
      d.endsWith("02-28") &&
      new Date(d + "T00:00Z").getUTCFullYear() % 4 !== 0);
  if (i.repeat === "annual" && !matches(i.when?.slice(5))) return;
  const targets =
    i.repeat === "birthday"
      ? people
          .filter((c) => i.targets.includes(c.id) && matches(c.birthday))
          .map((c) => c.id)
      : i.targets;
  if (!targets.length) return;
  const run = i.runs?.[d];
  const done = new Set(run?.done);
  if (i.repeat === "birthday")
    people.forEach((c) => {
      if (c.wished === d.slice(0, 4) + "-" + c.birthday) done.add(c.id);
    });
  return {
    ...i,
    targets,
    done: [...done],
    skipped: run?.skipped || [],
    current: run?.current || "",
  };
}
export function Planner({
  rows,
  people,
  today,
  create,
  start,
}: {
  rows: Item[];
  people: Item[];
  today: string;
  create: (d: string) => void;
  start: (id: string, d: string) => void;
}) {
  const [selected, set] = useState(""); useEffect(()=>{const pick=(e:Event)=>set((e as CustomEvent).detail);window.addEventListener("wa-date",pick);return ()=>window.removeEventListener("wa-date",pick)},[]);
  const date = selected || today;
  const month = date.slice(0, 7);
  const first = new Date(month + "-01T00:00Z");
  const move = (n: number) => {
    const x = new Date(first);
    x.setUTCMonth(x.getUTCMonth() + n);
    set(x.toISOString().slice(0, 10));
  };
  const events = (d: string) =>
    rows
      .filter((i) => i.repeat)
      .flatMap((i) => {
        const r = occurrence(i, d, people);
        return r ? [r] : [];
      });
  const agenda = events(date);
  return (
    <article className="birth planner">
      <div className="bar">
        <strong>
          {first.toLocaleString("en-GB", {
            month: "long",
            year: "numeric",
            timeZone: "UTC",
          })}
        </strong>
        <button className="light" onClick={() => set("")}>
          අද
        </button>
        <button
          className="light"
          aria-label="Previous month"
          onClick={() => move(-1)}
        >
          ‹
        </button>
        <button
          className="light"
          aria-label="Next month"
          onClick={() => move(1)}
        >
          ›
        </button>
      </div>
      <div className="month">
        {"Su Mo Tu We Th Fr Sa".split(" ").map((w) => (
          <small key={w}>{w}</small>
        ))}
        {Array.from(
          {
            length: new Date(
              Date.UTC(first.getUTCFullYear(), first.getUTCMonth() + 1, 0),
            ).getUTCDate(),
          },
          (_, j) => {
            const d = month + "-" + String(j + 1).padStart(2, "0"),
              list = events(d);
            return (
              <button
                key={d}
                aria-label={d}
                aria-pressed={d === date}
                aria-current={today === d ? "date" : undefined}
                style={{ gridColumn: j ? undefined : first.getUTCDay() + 1 }}
                onClick={() => set(d)}
              >
                {j + 1}
                {list.length > 0 && (
                  <span>
                    {list[0].name}
                    {list.length > 1 ? " +" + (list.length - 1) : ""}
                  </span>
                )}
              </button>
            );
          },
        )}
      </div>
      <div className="bar">
        <strong>{date} · LK</strong>
        <button onClick={() => create(date)}>+ Schedule</button>
      </div>
      {!agenda.length && <p>මේ දිනට සැලසුම් නැහැ.</p>}
      {agenda.map((i) => {
        const ids = people.filter((c) => i.targets.includes(c.id));
        return (
          <button
            className="light event"
            key={i.id}
            disabled={date > today || !ids.length}
            onClick={() => start(i.id, date)}
          >
            {i.name} · {ids.filter((c) => i.done?.includes(c.id)).length}/
            {ids.length} {date <= today ? "· Queue" : "· Scheduled"}
          </button>
        );
      })}
      <small>Sri Lanka · නියමිත දිනට Queue විවෘත කරන්න. Send අතින් කරන්න.</small>
    </article>
  );
}
