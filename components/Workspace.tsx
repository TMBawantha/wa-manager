"use client";
import { useState, useEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import { FileUp, Download, ChevronDown } from "lucide-react";
import {
  Planner,
  Timing,
  caption,
  birthday,
  todaySL,
  occurrence,
} from "./Planner";
import Birthdays, { validDay } from "./Birthdays";
import Account from "./Account";
import Link from "next/link";
import {
  LayoutDashboard,
  Users,
  MessageSquare,
  Megaphone,
  Files,
  Settings,
  Plus,
  Search,
  X,
  ArrowUpRight,
  MessagesSquare,
  Monitor,
  Cloud,
  ChevronRight,
} from "lucide-react";
import { blank, type Item } from "@/lib/store";
import Papa from "papaparse";
const normalize = (v: string) =>
  v.replace(/[\s()+-]/g, "").replace(/^0(\d{9})$/, "94$1");
const render = (body: string, name: string) =>
  body.replaceAll("{{name}}", () => name);
const headers = { "X-WA": "workspace", "Content-Type": "application/json" };
const pages = [
    "dashboard",
    "contacts",
    "messages",
    "campaigns",
    "templates",
    "settings",
  ],
  icons = [LayoutDashboard, Users, MessageSquare, Megaphone, Files, Settings];
const singular: Record<string, string> = {
  contacts: "contact",
  messages: "message",
  campaigns: "campaign",
  templates: "template",
};
const details = [
  "An overview of your messaging workspace.",
  "Contact එක ඔබන්න හෝ වමට swipe කරන්න.",
  "History එකේ පෙන්වන්නේ WhatsApp විවෘත කිරීමට උත්සාහ කළ වේලාවයි.",
  "එකඟ වූ අය සඳහා පණිවිඩ සැලසුම් කරන්න.",
  "නැවත භාවිත කරන පණිවිඩ මෙතැන තබන්න.",
  "ඔබේ දත්ත සහ Demo සැකසුම් බලන්න.",
];
export default function Workspace() {
  const [chosenTemplate, chooseTemplate] = useState("");
  const [search, find] = useState(""),
    [tag, filterTag] = useState(""),
    [preview, show] = useState(""),
    [active, start] = useState("");
  const queue = useRef<HTMLDialogElement>(null),
    editor = useRef<HTMLTextAreaElement>(null);
  const picker = useRef<HTMLInputElement>(null),
    [csvOpen, toggleCsv] = useState(false),
    [file, pick] = useState<File | null>(null);
  const path = usePathname();
  const page = path === "/" ? "dashboard" : path.slice(1);
  const channel = useRef<BroadcastChannel | null>(null);
  const editing = useRef(-1);
  const generation = useRef(0);
  const [syncError, sync] = useState("");
  useEffect(() => {
    Q("");
    H("All");
    N("");
  }, [page]);

  const [items, set] = useState<Item[]>([]),
    [recipient, choose] = useState(""),
    [text, write] = useState(""),
    [ready, readySet] = useState(false),
    [filter, H] = useState("All"),
    [notice, N] = useState(""),
    [error, err] = useState(""),
    [query, Q] = useState(""),
    [form, F] = useState(blank),
    [busy, B] = useState(false);
  const [quick, quickSet] = useState(false),
    [num, numberSet] = useState(""),
    [recent, recentSet] = useState<string[]>([]),
    [stored, storedSet] = useState(true);
  const composer = useRef<HTMLTextAreaElement>(null);
  const scope = useRef(""),
    [phone, user] = useState("");
  const rev = useRef(-1),
    dlg = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    let live = true;
    function resetSession() {
      document.body.style.visibility = "hidden";
      location.replace("/");
    }
    const changed = (e: StorageEvent) => {
      if (e.key === "wa-session-change") resetSession();
    };
    const hide = () => {
      document.body.style.visibility = "hidden";
    };
    window.addEventListener("storage", changed);
    window.addEventListener("pagehide", hide);
    async function refresh() {
      const ticket = ++generation.current;
      try {
        const r = await fetch("/api/workspace", { headers, cache: "no-store" });
        if (r.status === 401) {
          resetSession();
          return;
        }
        if (!r.ok) throw Error();
        const data = await r.json();
        if (!live || ticket !== generation.current) return;
        if (scope.current && scope.current !== data.scope) {
          resetSession();
          return;
        }
        if (!scope.current)
          try {
            const draft = JSON.parse(
              localStorage.getItem("wa-compose:" + data.scope) || "{}",
            );
            if (draft.quick === true) quickSet(true);
            if (typeof draft.text === "string")
              write(draft.text.slice(0, 4096));
            if (typeof draft.recipient === "string") choose(draft.recipient);
            if (Array.isArray(draft.recent))
              recentSet(draft.recent.slice(0, 5));
          } catch {
            storedSet(false);
          }
        scope.current = data.scope;
        user(data.phone || "");
        if (rev.current !== data.rev) {
          rev.current = data.rev;
          set(data.items);
        }
        sync("");
        readySet(true);
      } catch {
        if (live && ticket === generation.current)
          sync("දත්ත යාවත්කාලීන කළ නොහැක. නැවත උත්සාහ කරන්න.");
      }
    }
    const bc =
      typeof BroadcastChannel === "function"
        ? new BroadcastChannel("wa-changes")
        : null;
    channel.current = bc;
    if (bc)
      bc.onmessage = (e) => (e.data === "account" ? resetSession() : refresh());
    const visible = () => {
      if (document.visibilityState === "visible") refresh();
    };
    const restore = (event: PageTransitionEvent) => {
      if (event.persisted) location.reload();
    };
    document.addEventListener("visibilitychange", visible);
    window.addEventListener("pageshow", restore);
    refresh();
    return () => {
      live = false;
      window.removeEventListener("storage", changed);
      window.removeEventListener("pagehide", hide);
      bc?.close();
      channel.current = null;
      document.removeEventListener("visibilitychange", visible);
      window.removeEventListener("pageshow", restore);
    };
  }, []);
  useEffect(() => {
    if (ready && !phone && !["dashboard", "contacts"].includes(page))
      location.replace("/");
  }, [ready, phone, page]);
  useEffect(() => {
    if (!ready) return;
    try {
      localStorage.setItem(
        "wa-compose:" + scope.current,
        JSON.stringify({
          text,
          quick,
          recipient: quick ? "" : recipient,
          recent,
        }),
      );
      storedSet(true);
    } catch {
      storedSet(false);
    }
  }, [ready, text, recipient, recent, quick]);
  function selectPerson(id: string) {
    choose(id);
    quickSet(false);
    if (id) {
      recentSet((old) => [id, ...old.filter((x) => x !== id)].slice(0, 5));
      composer.current?.focus();
    }
  }
  const [today, daySet] = useState(todaySL),
    [runDay, setDay] = useState("");
  useEffect(() => {
    const timer = setInterval(() => daySet(todaySL()), 30000);
    return () => clearInterval(timer);
  }, []);
  const seed =
    phone && !items.some((i) => i.id === birthday.id) ? [birthday] : [];
  if (!pages.includes(page)) return null;
  const group = (k: string) => [...seed, ...items].filter((i) => i.kind === k),
    contacts = group("contacts"),
    messages = group("messages"),
    home = page === "dashboard",
    idx = pages.indexOf(page),
    kind = form.kind;
  function open(k: string, data: Partial<Item> = {}) {
    err("");
    find("");
    filterTag("");
    show("");
    editing.current = rev.current;
    chooseTemplate("");
    F({
      ...blank,
      kind: k,
      ...data,
      when: data.repeat ? data.when || today : data.when,
    });
    dlg.current?.showModal();
  }
  function patch(v: Partial<Item>) {
    F({ ...form, ...v });
  }
  const snapshotRevision = rev.current;
  async function save(next: Item[]) {
    const r = await fetch("/api/workspace", {
      method: "PUT",
      headers: { ...headers, "X-Scope": scope.current },
      body: JSON.stringify({ items: next, rev: snapshotRevision }),
    });
    if (!r.ok)
      throw Error(
        r.status === 409
          ? "Workspace changed. Reload before saving."
          : r.status === 413
            ? "Workspace too large. Export and reduce records."
            : "Save failed. Check cookies and reload.",
      );
    const saved = await r.json();
    channel.current?.postMessage("changed");
    if (rev.current > saved.rev) throw Error("දත්ත වෙනස් වී ඇත. නැවත බලන්න.");
    generation.current++;
    sync("");
    rev.current = saved.rev;
    set(next);
  }
  async function csv(file: File) {
    B(true);
    err("");
    N("");
    try {
      if (file.size > 1000000) throw Error("1 MB හෝ ඊට අඩු ගොනුවක් තෝරන්න.");
      const result = Papa.parse<Record<string, string>>(await file.text(), {
        header: true,
        delimiter: ",",
        skipEmptyLines: "greedy",
        transformHeader: (h) => h.trim().toLowerCase(),
      });
      if (
        result.errors.length ||
        !result.meta.fields?.includes("phone") ||
        !result.meta.fields.includes("name")
      )
        throw Error("name සහ phone තීරු බලන්න. කොමා සහිත අගයන් උද්ධෘත ලකුණු තුළ තබන්න.");
      const seen = new Set(contacts.map((c) => c.phone)),
        added: Item[] = [];
      for (const row of result.data) {
        if (phone && row.birthday?.trim() && !validDay(row.birthday.trim()))
          throw Error("Birthday සඳහා MM-DD භාවිත කරන්න.");
        const numberValue = normalize(row.phone),
          name = row.name.trim();
        if (
          !name ||
          name.length > 100 ||
          !/^[1-9]\d{7,14}$/.test(numberValue) ||
          seen.has(numberValue)
        )
          continue;
        seen.add(numberValue);
        added.push({
          ...blank,
          kind: "contacts",
          id: crypto.randomUUID(),
          name,
          phone: numberValue,
          ...(phone ? { birthday: row.birthday?.trim() || "" } : {}),
          tags: row.tags?.trim() || "",
          date: Date.now(),
        });
      }
      if (added.length) await save([...added, ...items]);
      pick(null);
      Q("");
      N(
        added.length +
          " ක් එක් කළා · " +
          (result.data.length - added.length) +
          " ක් මඟ හැරුණා (වැරදි හෝ නැවත තිබෙන අංක)",
      );
    } catch (e) {
      err((e as Error).message);
    } finally {
      B(false);
    }
  }
  const selected = contacts.filter((c) => form.targets.includes(c.id));
  const eligible = contacts.filter(
    (c) => c.consent && form.targets.includes(c.id),
  );
  const digits = normalize(num);
  const person = quick
    ? /^[1-9]\d{7,14}$/.test(digits)
      ? {
          name: contacts.find((c) => c.phone === digits)?.name || "",
          phone: digits,
        }
      : undefined
    : contacts.find((c) => c.id === recipient);
  const missingName = !!(text.includes("{{name}}") && !person?.name);
  const hint = !person
    ? quick
      ? "රටේ කේතය සමඟ අංකයක් හෝ 07X XXX XXXX දෙන්න."
      : "Contact එකක් තෝරන්න හෝ Quick Send භාවිත කරන්න."
    : !text.trim()
      ? "පණිවිඩය ලියන්න."
      : missingName
        ? "නමක් නැති නිසා {{name}} වෙනුවට නම ලියන්න."
        : "";
  const tagsOf = (c: Item) =>
    (c.tags || "")
      .split(/[,;]/)
      .map((t) => t.trim())
      .filter(Boolean);
  const opted = contacts.filter((c) => c.consent);
  const matches = opted.filter(
    (c) =>
      (!tag || tagsOf(c).includes(tag)) &&
      [c.name, c.phone, c.tags]
        .join(" ")
        .toLowerCase()
        .includes(search.trim().toLowerCase()),
  );
  const all =
    matches.length > 0 && matches.every((c) => form.targets.includes(c.id));
  const samples =
    kind === "campaigns"
      ? eligible
      : kind === "templates"
        ? contacts
        : selected;
  const sample = samples.find((c) => c.id === preview) || samples[0];
  const source = group("campaigns").find((i) => i.id === active);
  const campaign = source && occurrence(source, runDay, opted);
  const audience = opted.filter((c) => campaign?.targets.includes(c.id));
  const done = audience.filter((c) => campaign?.done?.includes(c.id));
  const pending = audience.filter(
    (c) =>
      !campaign?.done?.includes(c.id) && !campaign?.skipped?.includes(c.id),
  );
  const skipped = audience.filter((c) => campaign?.skipped?.includes(c.id));
  const current = pending.find((c) => c.id === campaign?.current) || pending[0];
  function launch(id: string, d = today) {
    setDay(d);
    err("");
    start(id);
    dlg.current?.close();
    queue.current?.showModal();
  }
  async function advance(
    mode: "open" | "done" | "skip" | "revisit",
    c = current,
  ) {
    if (!campaign || busy || !c?.consent || !audience.includes(c)) return;
    B(true);
    err("");
    try {
      const next = { ...campaign, current: c.id };
      const progress = () => ({
        done: next.done,
        skipped: next.skipped,
        current: next.current,
      });
      const rows = items.map((i) =>
        i.id === active
          ? i.repeat
            ? { ...i, runs: { ...i.runs, [runDay]: progress() } }
            : next
          : mode === "done" && campaign.repeat === "birthday" && i.id === c.id
            ? { ...i, wished: runDay.slice(0, 4) + "-" + c.birthday }
            : i,
      );
      if (mode === "open") {
        const body = render(campaign.body, c.name);
        if (
          !/^[1-9]\d{7,14}$/.test(c.phone) ||
          !body.trim() ||
          body.length > 4096
        )
          throw Error("අංකය හෝ පණිවිඩය පරීක්ෂා කරන්න.");
        // A successful revision-checked write confirms the consenting snapshot is still current.
        await save([
          {
            ...blank,
            id: crypto.randomUUID(),
            kind: "messages",
            name: c.name,
            phone: c.phone,
            targets: [c.id],
            body,
            date: Date.now(),
            status: "Demo · link requested",
          },
          ...rows,
        ]);
        location.assign(
          "https://wa.me/" + c.phone + "?text=" + encodeURIComponent(body),
        );
        return;
      }
      next.skipped = (campaign.skipped || []).filter((id) => id !== c.id);
      if (mode === "skip") next.skipped.push(c.id);
      if (mode === "done") next.done = [...(campaign.done || []), c.id];
      if (mode !== "revisit")
        next.current = pending.find((p) => p.id !== c.id)?.id || "";
      await save(
        rows.map((i) =>
          i.id === active && i.repeat
            ? { ...i, runs: { ...i.runs, [runDay]: progress() } }
            : i,
        ),
      );
    } catch (e) {
      err(e instanceof Error ? e.message : "Save failed");
    } finally {
      B(false);
    }
  }
  async function run(action: string, input = form) {
    const form = input,
      kind = input.kind;
    if (busy) return;
    B(true);
    err("");
    try {
      if (dlg.current?.open && editing.current !== rev.current)
        throw Error(
          "වෙනත් tab එකක දත්ත වෙනස් වී ඇත. ඔබ ලියූ දේ පිටපත් කර නැවත විවෘත කරන්න.",
        );
      let rest = items.filter((i) => i.id !== form.id);
      if (action === "delete") {
        if (!confirm("Delete this " + singular[kind] + "?")) return;
        await save(
          rest.map((i) => ({
            ...i,
            targets: i.targets.filter((t) => t !== form.id),
          })),
        );
      } else {
        const item = {
          ...form,
          id: form.id || crypto.randomUUID(),
          date: Date.now(),
          name: form.name.trim(),
          body: form.body.trim(),
          phone: normalize(form.phone),
          status: "",
        };
        if (item.repeat && !item.when) throw Error("දිනය තෝරන්න.");
        if (kind !== "messages" && !item.name) throw Error("Add a name.");
        if (kind === "contacts") {
          if (item.birthday && !validDay(item.birthday))
            throw Error("මාසය සහ දිනය පරීක්ෂා කරන්න. උදා. 08-25");
          if (!/^[1-9]\d{7,14}$/.test(item.phone))
            throw Error("රටේ කේතය සමඟ අංක 8–15ක් යොදන්න.");
          if (rest.some((i) => i.kind === "contacts" && i.phone === item.phone))
            throw Error("මේ අංකය දැනටමත් තියෙනවා.");
        } else if (!item.body || item.body.length > 4096)
          throw Error("Write a message first.");
        if (kind === "messages" || kind === "campaigns") {
          item.status = "Draft";
          if (kind === "messages") {
            const c = contacts.find((c) => c.id === item.targets[0]);
            item.name = c?.name || "Unassigned";
            item.phone = c?.phone || "";
          } else {
            item.targets = eligible.map((c) => c.id);
            if (action === "start") item.current ??= "";
            if (action === "start" && !item.targets.length)
              throw Error("Contact එකක් තෝරන්න.");
            item.done = item.done?.filter((id) => item.targets.includes(id));
            item.skipped = item.skipped?.filter((id) =>
              item.targets.includes(id),
            );
          }
        }
        if (action === "demo") {
          const c = contacts.find((c) => c.id === item.targets[0]);
          if (!c) throw Error("Choose a contact first.");
          const body = render(item.body, c.name);
          const url =
            "https://wa.me/" + c.phone + "?text=" + encodeURIComponent(body);
          if (phone)
            await save([
              { ...item, body, status: "Demo · link requested" },
              ...rest,
            ]);
          window.location.assign(url);
          return;
        }
        await save([{ ...item }, ...rest]);
        if (kind === "campaigns" && item.repeat) {
          window.dispatchEvent(
            new CustomEvent("wa-date", {
              detail:
                item.repeat === "once" || item.when! > today
                  ? item.when
                  : today,
            }),
          );
          if (
            page === "templates" &&
            !(action === "start" && occurrence(item, today, opted))
          )
            window.location.assign("/campaigns");
        }
        if (action === "start" && occurrence(item, today, opted))
          launch(item.id);
        if (home && kind === "contacts") {
          dlg.current?.close();
          selectPerson(item.id);
        }
      }
      dlg.current?.close();
      Q("");
    } catch (e) {
      err(e instanceof Error ? e.message : "Could not save.");
    } finally {
      B(false);
    }
  }
  const shown = (home ? items.slice(0, 6) : group(page)).filter(
    (i) =>
      (page !== "messages" ||
        filter === "All" ||
        (filter === "History" ? i.status !== "Draft" : i.status === "Draft")) &&
      [i.name, i.phone, i.body, i.tags, i.status]
        .join(" ")
        .toLowerCase()
        .includes(query.toLowerCase()),
  );
  const Icon = icons[idx],
    locked = !!form.status && form.status !== "Draft";
  if (ready && !phone && idx > 1) return null;
  if (!ready) return <main>{syncError || error || "විස්තර ගනිමින්…"}</main>;
  return (
    <>
      <header>
        <strong>
          <b>
            <MessagesSquare size={19} />
          </b>
          WA Manager
        </strong>
        <Account workspaceScope={scope.current} phone={phone} disabled={busy} />
        {phone && (
          <Link
            href="/settings"
            className="mobile-settings"
            aria-label="Settings"
            aria-current={page === "settings" ? "page" : undefined}
          >
            <Settings />
          </Link>
        )}
      </header>
      <nav>
        {(phone ? pages : pages.slice(0, 2)).map((p, i) => {
          const I = icons[i];
          return (
            <Link
              key={p}
              href={i ? "/" + p : "/"}
              aria-current={page === p ? "page" : undefined}
            >
              <I />
              {
                [
                  "ලියන්න",
                  "Contacts",
                  "Messages",
                  "Campaigns",
                  "Templates",
                  "Settings",
                ][i]
              }
            </Link>
          );
        })}
      </nav>
      <main>
        {home ? (
          <div className="compose" lang="si">
            <div className="heading">
              <h1>පණිවිඩයක් ලියන්න</h1>
              <small>Demo</small>
            </div>
            <article>
              <div className="step">
                <b>1</b>කාටද?
              </div>
              <div className="switcher">
                <button
                  className={quick ? "light" : ""}
                  aria-pressed={!quick}
                  onClick={() => quickSet(false)}
                >
                  Contacts
                </button>
                <button
                  className={quick ? "" : "light"}
                  aria-pressed={quick}
                  onClick={() => quickSet(true)}
                >
                  Quick Send
                </button>
              </div>
              {quick ? (
                <label>
                  අංකය • Save වෙන්නේ නැහැ
                  <input
                    type="tel"
                    autoComplete="off"
                    maxLength={26}
                    placeholder="07X XXX XXXX"
                    value={num}
                    onChange={(e) => numberSet(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" && person)
                        composer.current?.focus();
                    }}
                  />
                </label>
              ) : (
                <>
                  {recent.some((id) => contacts.some((c) => c.id === id)) && (
                    <div className="recents" aria-label="Recent contacts">
                      {recent.map((id) => {
                        const c = contacts.find((c) => c.id === id);
                        return (
                          c && (
                            <button
                              key={id}
                              className="light"
                              onClick={() => selectPerson(id)}
                            >
                              {c.name} · {c.phone.slice(-4)}
                            </button>
                          )
                        );
                      })}
                    </div>
                  )}
                  {contacts.length > 0 && (
                    <select
                      aria-label="Contact"
                      value={recipient}
                      onChange={(e) => selectPerson(e.target.value)}
                    >
                      <option value="">Contact එකක් තෝරන්න</option>
                      {contacts.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.name} · +{c.phone}
                        </option>
                      ))}
                    </select>
                  )}
                  <button
                    disabled={busy}
                    className={contacts.length ? "light" : "add"}
                    onClick={() => open("contacts")}
                  >
                    <Plus /> Contact එකක් එක් කරන්න
                  </button>
                </>
              )}
              <div className="step">
                <b>2</b>පණිවිඩය
              </div>
              <textarea
                ref={composer}
                aria-label="Message"
                rows={4}
                maxLength={4096}
                placeholder="මෙතැන ලියන්න…"
                value={text}
                onChange={(e) => write(e.target.value)}
              />
              {text && (
                <div className="draftLine">
                  <small>
                    {stored
                      ? "මේ browser එකේ draft එක තබා ඇත"
                      : "Draft එක save වුණේ නැහැ"}
                  </small>
                  <button className="light" onClick={() => write("")}>
                    හිස් කරන්න
                  </button>
                </div>
              )}
              {phone && text.trim() && (
                <button
                  className="light"
                  disabled={busy}
                  onClick={() => open("templates", { body: text })}
                >
                  Template එකක් ලෙස තබන්න
                </button>
              )}
              {phone && (
                <details>
                  <summary>නම හෝ Template එකක් ඇතුළත් කරන්න</summary>
                  <button
                    className="light"
                    onClick={() =>
                      write((v) => (v + " {{name}}").slice(0, 4096))
                    }
                  >
                    ලබන්නාගේ නම එකතු කරන්න
                  </button>
                  {group("templates").map((t) => (
                    <button
                      className="light"
                      key={t.id}
                      onClick={() => write((v) => (v + t.body).slice(0, 4096))}
                    >
                      {t.name}
                    </button>
                  ))}
                  <Link href="/templates">Templates හදන්න →</Link>
                </details>
              )}
              {text.trim() && (
                <div className="chatPreview">
                  <small>
                    WhatsApp preview {person && " · +" + person.phone}
                  </small>
                  <div dir="auto">
                    {person?.name ? render(text, person.name) : text}
                  </div>
                </div>
              )}
              {hint && <p role="status">{hint}</p>}
              <button
                className="go"
                disabled={busy || !!hint}
                onClick={() =>
                  quick && person
                    ? window.location.assign(
                        "https://wa.me/" +
                          person.phone +
                          "?text=" +
                          encodeURIComponent(render(text.trim(), person.name)),
                      )
                    : run("demo", {
                        ...blank,
                        kind: "messages",
                        targets: [recipient],
                        body: text,
                      })
                }
              >
                <MessagesSquare /> WhatsApp විවෘත කරන්න <ArrowUpRight />
              </button>
              <p>
                පණිවිඩය යවන්න WhatsApp එකේ <strong>Send</strong> ඔබන්න.
              </p>
            </article>
            {!phone && (
              <details className="benefits">
                <summary>Register කළාම ලැබෙන්නේ මොනවාද?</summary>
                <p>
                  Templates නැවත භාවිත කරන්න. Campaign එක නවත්තපු තැනින් අරඹන්න.
                  Birthday Wishes සහ History බලන්න.
                </p>
                <button
                  onClick={() =>
                    document
                      .querySelector<HTMLButtonElement>(
                        ".authActions button:last-child",
                      )
                      ?.click()
                  }
                >
                  Register
                </button>
              </details>
            )}
            <div className="extras">
              <Link href="/contacts">Contacts සහ CSV</Link>
              {phone && <Link href="/messages">පණිවිඩ ඉතිහාසය →</Link>}
            </div>
          </div>
        ) : (
          <>
            {" "}
            <section>
              <div>
                <h1>{page}</h1>
                <p>{details[idx]}</p>
              </div>
              {page !== "settings" && (
                <button onClick={() => open(page)}>
                  <Plus />
                  {"New " + singular[page]}
                </button>
              )}
            </section>
            {page === "campaigns" && (
              <Planner
                rows={group("campaigns")}
                people={opted}
                today={today}
                create={(when) => open("campaigns", { when, repeat: "once" })}
                start={launch}
              />
            )}
            {page === "templates" && (
              <Birthdays
                template={
                  group("templates").find((t) => t.id === birthday.id)?.body ||
                  birthday.body
                }
                contacts={contacts}
                busy={busy}
                add={(contact) => open("contacts", contact)}
                mark={async (c, key) => {
                  B(true);
                  try {
                    await save(
                      items.map((i) =>
                        i.id === c.id ? { ...i, wished: key } : i,
                      ),
                    );
                  } catch (e) {
                    err((e as Error).message);
                  } finally {
                    B(false);
                  }
                }}
                send={(c, body) =>
                  run("demo", {
                    ...blank,
                    kind: "messages",
                    targets: [c.id],
                    body,
                  })
                }
              />
            )}
            {page === "settings" ? (
              <article className="panel">
                {!phone && (
                  <details className="benefits">
                    <summary>Register කළාම ලැබෙන්නේ මොනවාද?</summary>
                    <p>
                      Templates නැවත භාවිත කරන්න. Campaign එක නවත්තපු තැනින් අරඹන්න.
                      Birthday Wishes සහ History බලන්න.
                    </p>
                    <button
                      onClick={() =>
                        document
                          .querySelector<HTMLButtonElement>(
                            ".authActions button:last-child",
                          )
                          ?.click()
                      }
                    >
                      Register
                    </button>
                  </details>
                )}
                <div className="extras">
                  <Link href="/templates">Templates →</Link>
                  <Link href="/campaigns">Campaigns →</Link>
                </div>
                <h2>Workspace storage</h2>
                <p>
                  {phone
                    ? "ගිණුමේ දත්ත ඕනෑම device එකකින් Login කර බලන්න පුළුවන්."
                    : "Guest දත්ත මේ browser එකට අදාළයි. Cookies මැකීමට පෙර දත්ත බාගන්න."}
                </p>
                <button
                  className="light"
                  onClick={() => {
                    const a = document.createElement("a");
                    a.href = URL.createObjectURL(
                      new Blob([JSON.stringify(items, null, 2)], {
                        type: "application/json",
                      }),
                    );
                    a.download = "wa-manager.json";
                    a.click();
                    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
                  }}
                >
                  Export data
                </button>
                <h2>Demo mode</h2>
                <p>
                  පණිවිඩය යවන්න WhatsApp එකේ Send ඔබන්න. History එකේ සටහන් වන්නේ link
                  එක විවෘත කිරීමට ගත් උත්සාහයයි.{" "}
                </p>
              </article>
            ) : (
              <article>
                <div className="bar">
                  <label className="search">
                    <Search />
                    <input
                      aria-label="Search"
                      placeholder="සොයන්න…"
                      value={query}
                      onChange={(e) => Q(e.target.value)}
                    />
                  </label>
                  {page === "messages" && (
                    <select
                      aria-label="Filter messages"
                      value={filter}
                      onChange={(e) => H(e.target.value)}
                    >
                      <option value="All">සියල්ල</option>
                      <option>Drafts</option>
                      <option>History</option>
                    </select>
                  )}
                  {page === "contacts" && (
                    <button
                      className="light"
                      disabled={busy}
                      aria-expanded={csvOpen}
                      aria-controls="csvPanel"
                      onClick={() => toggleCsv(!csvOpen)}
                    >
                      <FileUp />
                      Import CSV
                      <ChevronDown />
                    </button>
                  )}
                </div>
                {page === "contacts" && csvOpen && (
                  <div id="csvPanel">
                    <h2>CSV එකෙන් Contacts එකතු කරන්න</h2>
                    <p>
                      පළමු පේළියේ <code>name</code> සහ <code>phone</code> අවශ්‍යයි.{" "}
                      <code>tags</code>
                      {phone && ", birthday (MM-DD)"} කැමති නම් එක් කරන්න.
                    </p>
                    <div className="fileActions">
                      <input
                        hidden
                        ref={picker}
                        type="file"
                        accept=".csv,text/csv"
                        aria-label="CSV file"
                        onChange={(e) => {
                          const f = e.target.files?.[0];
                          if (f) {
                            pick(f);
                            N("");
                            err("");
                          }
                          e.target.value = "";
                        }}
                      />
                      <button
                        className="light"
                        disabled={busy}
                        onClick={() => picker.current?.click()}
                      >
                        <FileUp />
                        {file ? "ගොනුව වෙනස් කරන්න" : "CSV ගොනුව තෝරන්න"}
                      </button>
                      <a
                        download="contacts.csv"
                        href={
                          "data:text/csv;charset=utf-8,%EF%BB%BFname%2Cphone%2Ctags" +
                          (phone ? "%2Cbirthday" : "") +
                          "%0D%0A"
                        }
                      >
                        <Download /> හිස් CSV ආකෘතිය
                      </a>
                    </div>
                    {file && (
                      <div className="chosen">
                        <strong>{file.name}</strong>
                        <button disabled={busy} onClick={() => csv(file)}>
                          {busy ? "එක් කරමින්…" : "Import කරන්න"}
                        </button>
                      </div>
                    )}
                    <p>
                      උපරිම 1 MB. පරීක්ෂණ අංක පමණක් භාවිත කරන්න. පණිවිඩ ලැබීමට එකඟතාව
                      වෙනම සලකුණු කරන්න.
                    </p>
                  </div>
                )}
                {notice && <p role="status">{notice}</p>}
                {!shown.length ? (
                  <div className="empty">
                    <b>
                      <Icon />
                    </b>
                    <h2>
                      {query
                        ? "ගැළපෙන ප්‍රතිඵල නැහැ"
                        : page === "messages" && filter !== "All"
                          ? filter + " නැහැ"
                          : "තවම " + page + " නැහැ"}
                    </h2>
                    <p>
                      {query
                        ? "වෙනත් වචනයක් සොයන්න."
                        : page === "contacts"
                          ? "එක අංකයක් හෝ CSV ගොනුවකින් අංක කිහිපයක් එක් කරන්න."
                          : page === "messages"
                            ? "පණිවිඩයක් ලියා Draft එකක් ලෙස තබාගන්න."
                            : "ඉහළ බොත්තමෙන් පළමු " + singular[page] + " එක හදන්න."}
                    </p>
                  </div>
                ) : (
                  shown.map((i) => {
                    const I = icons[pages.indexOf(i.kind)];
                    return (
                      <div
                        key={i.id}
                        className={i.kind === "contacts" ? "swipeRow" : ""}
                      >
                        <button
                          className="row"
                          key={i.id}
                          onClick={() => open(i.kind, i)}
                        >
                          <b>
                            <I />
                          </b>
                          <div>
                            <strong>{i.name}</strong>
                            <p>
                              {i.body || "+" + i.phone}{" "}
                              {i.tags && " · " + i.tags}
                            </p>
                          </div>
                          <small>
                            {i.kind === "campaigns" && i.current !== undefined
                              ? "Progress"
                              : i.status ||
                                (i.kind === "contacts"
                                  ? i.consent
                                    ? "Opted in"
                                    : "No consent"
                                  : "Template")}
                            <br />
                            {caption(i) ||
                              (i.date ? new Date(i.date).toLocaleString() : "")}
                          </small>
                          <ChevronRight />
                        </button>
                        {i.kind === "contacts" && (
                          <div className="swipeTools">
                            <button
                              disabled={busy}
                              onClick={() => open(i.kind, i)}
                            >
                              Edit
                            </button>
                            <button
                              disabled={busy}
                              className="danger"
                              onClick={() => run("delete", i)}
                            >
                              Delete
                            </button>
                          </div>
                        )}
                        {i.kind === "templates" && (
                          <div className="actions">
                            <button
                              disabled={busy}
                              className="light"
                              onClick={() => open("messages", { body: i.body })}
                            >
                              Use for one
                            </button>
                            <button
                              disabled={busy}
                              onClick={() =>
                                open("campaigns", {
                                  name: i.name,
                                  body: i.body,
                                  repeat: i.repeat,
                                  when: i.when || today,
                                })
                              }
                            >
                              Start campaign
                            </button>
                          </div>
                        )}
                        {i.kind === "campaigns" && i.repeat && (
                          <div className="actions">
                            <span>{caption(i)}</span>
                            {occurrence(i, today, opted) && (
                              <button onClick={() => launch(i.id)}>
                                අද · Queue
                              </button>
                            )}
                          </div>
                        )}
                        {i.kind === "campaigns" && !i.repeat && (
                          <div className="actions">
                            <span>
                              {
                                i.targets.filter((id) => i.done?.includes(id))
                                  .length
                              }
                              /{i.targets.length} done
                            </span>
                            <button
                              disabled={busy}
                              onClick={() =>
                                i.targets.length
                                  ? launch(i.id)
                                  : open(i.kind, i)
                              }
                            >
                              {i.current !== undefined
                                ? "Resume"
                                : "Start campaign"}
                            </button>
                          </div>
                        )}
                      </div>
                    );
                  })
                )}
              </article>
            )}
          </>
        )}
        {syncError && <p role="alert">{syncError}</p>}
        {error && !dlg.current?.open && <p role="alert">{error}</p>}
      </main>
      <dialog
        ref={queue}
        onCancel={(e) => {
          if (busy) e.preventDefault();
        }}
        onClose={() => {
          start("");
          err("");
        }}
      >
        <section>
          <h2>{campaign?.name || "Campaign"}</h2>
          <button
            className="light"
            disabled={busy}
            onClick={() => queue.current?.close()}
            aria-label="Close campaign"
          >
            <X />
          </button>
        </section>
        {campaign ? (
          <fieldset disabled={busy}>
            <strong>
              {done.length}/{audience.length} done · {skipped.length} skipped
            </strong>
            <progress value={done.length} max={audience.length || 1} />
            {campaign.targets.length > audience.length && (
              <small>එකඟතාව නැති අය ඉවත් කර ඇත.</small>
            )}
            {current ? (
              <>
                <div className="preview">
                  <small>
                    {current.name} · +{current.phone}
                  </small>
                  <div>{render(campaign.body, current.name)}</div>
                </div>
                <button className="go" onClick={() => advance("open")}>
                  WhatsApp විවෘත කරන්න <ArrowUpRight />
                </button>
                <small>
                  WhatsApp එකේ Send ඔබා නැවත මෙතැනට එන්න. Done ඔබේ සටහනක් පමණයි.
                </small>
                <button className="light" onClick={() => advance("done")}>
                  Mark done &amp; Next
                </button>
                <button className="light" onClick={() => advance("skip")}>
                  Skip
                </button>
              </>
            ) : (
              <p>{audience.length ? "තවත් අය ඉතිරි නැහැ." : "එකඟ වූ අය තෝරන්න."}</p>
            )}
            {skipped.map((c) => (
              <button
                className="light"
                key={c.id}
                onClick={() => advance("revisit", c)}
              >
                Revisit · {c.name}
              </button>
            ))}
            <button
              className="light"
              onClick={() => {
                queue.current?.close();
                open("campaigns", source);
              }}
            >
              Edit campaign
            </button>
          </fieldset>
        ) : (
          <p>Campaign එක නැහැ.</p>
        )}
        {error && <p role="alert">{error}</p>}
      </dialog>
      <dialog
        ref={dlg}
        onCancel={(e) => {
          if (busy) e.preventDefault();
        }}
        onClose={() => {
          err("");
        }}
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!locked) run("save");
          }}
        >
          <section>
            <h2>
              {form.id ? "" : "New "}
              {singular[kind]}
            </h2>
            <button
              type="button"
              className="light"
              aria-label="Close"
              disabled={busy}
              onClick={() => dlg.current?.close()}
            >
              <X />
            </button>
          </section>
          <fieldset disabled={busy || locked}>
            {kind !== "messages" && (
              <label>
                නම
                <input
                  required
                  maxLength={100}
                  value={form.name}
                  onChange={(e) => patch({ name: e.target.value })}
                />
              </label>
            )}
            {kind === "contacts" ? (
              <>
                <label>
                  WhatsApp අංකය (07X XXX XXXX හෝ +94…)
                  <input
                    type="tel"
                    required
                    value={form.phone}
                    onChange={(e) =>
                      patch({ phone: e.target.value, consent: false })
                    }
                  />
                </label>
                {phone && (
                  <label>
                    උපන්දිනය · MM-DD (අවශ්‍ය නම්)
                    <input
                      aria-label="Birthday"
                      placeholder="08-25"
                      maxLength={5}
                      value={form.birthday || ""}
                      onChange={(e) =>
                        patch({ birthday: e.target.value, wished: "" })
                      }
                    />
                  </label>
                )}
                <label>
                  Tags (අවශ්‍ය නම්)
                  <input
                    placeholder="Retail, Colombo"
                    maxLength={180}
                    value={form.tags || ""}
                    onChange={(e) => patch({ tags: e.target.value })}
                  />
                </label>
                <label className="check">
                  <input
                    type="checkbox"
                    checked={form.consent}
                    onChange={(e) => patch({ consent: e.target.checked })}
                  />
                  පණිවිඩ ලැබීමට එකඟ වී ඇත
                </label>
              </>
            ) : (
              <>
                {kind === "messages" && (
                  <label>
                    කාටද?
                    <select
                      value={form.targets[0] || ""}
                      onChange={(e) => patch({ targets: [e.target.value] })}
                    >
                      <option value="">Contact එකක් තෝරන්න</option>
                      {contacts.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.name} +{c.phone}
                        </option>
                      ))}
                    </select>
                  </label>
                )}
                {kind === "campaigns" && (
                  <div className="audience">
                    <strong>එකඟ වූ අය · තෝරා ඇත {eligible.length}</strong>
                    {!opted.length ? (
                      <p>Contacts වලින් මුලින්ම එකඟතාව සටහන් කරන්න.</p>
                    ) : (
                      <>
                        <input
                          placeholder="නම, අංකය හෝ tag"
                          aria-label="Search contacts"
                          value={search}
                          onChange={(e) => find(e.target.value)}
                        />
                        <select
                          aria-label="Filter tag"
                          value={tag}
                          onChange={(e) => filterTag(e.target.value)}
                        >
                          <option value="">All tags</option>
                          {Array.from(new Set(opted.flatMap(tagsOf))).map(
                            (t) => (
                              <option key={t}>{t}</option>
                            ),
                          )}
                        </select>
                        <button
                          className="light"
                          type="button"
                          disabled={!matches.length}
                          onClick={() =>
                            patch({
                              targets: all
                                ? form.targets.filter(
                                    (id) => !matches.some((c) => c.id === id),
                                  )
                                : Array.from(
                                    new Set([
                                      ...form.targets,
                                      ...matches.map((c) => c.id),
                                    ]),
                                  ),
                            })
                          }
                        >
                          {all ? "Clear filtered" : "Select all filtered"} (
                          {matches.length})
                        </button>
                        <div className="choices">
                          {matches.map((c) => (
                            <label className="check" key={c.id}>
                              <input
                                type="checkbox"
                                checked={form.targets.includes(c.id)}
                                onChange={(e) =>
                                  patch({
                                    targets: e.target.checked
                                      ? [...form.targets, c.id]
                                      : form.targets.filter(
                                          (id) => id !== c.id,
                                        ),
                                  })
                                }
                              />
                              {c.name} +{c.phone}
                            </label>
                          ))}
                        </div>
                      </>
                    )}
                    {form.done?.length ? (
                      <small>
                        වෙනස් කළත් කලින් Done කළ අය නැවත ඇතුළත් වෙන්නේ නැහැ.
                      </small>
                    ) : null}
                  </div>
                )}
                {(kind === "campaigns" || kind === "templates") && (
                  <Timing item={form} patch={patch} />
                )}
                {kind !== "templates" && group("templates").length > 0 && (
                  <select
                    aria-label="Insert template"
                    value={kind === "campaigns" ? chosenTemplate : ""}
                    onChange={(e) => {
                      chooseTemplate(e.target.value);
                      const t = group("templates").find(
                        (x) => x.id === e.target.value,
                      );
                      if (t)
                        patch(
                          kind === "campaigns"
                            ? {
                                body: t.body,
                                name: form.name || t.name,
                                repeat: t.repeat || form.repeat,
                                when: t.repeat
                                  ? t.when || form.when || today
                                  : form.when,
                              }
                            : { body: form.body + t.body },
                        );
                    }}
                  >
                    <option value="">Insert template</option>
                    {group("templates").map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.name}
                      </option>
                    ))}
                  </select>
                )}
                <label>
                  පණිවිඩය
                  <textarea
                    required
                    ref={editor}
                    rows={4}
                    maxLength={4096}
                    value={form.body}
                    onChange={(e) => patch({ body: e.target.value })}
                  />
                </label>
                {!locked && (
                  <button
                    className="light"
                    type="button"
                    disabled={form.body.length > 4088}
                    onClick={() => {
                      const el = editor.current!;
                      const pos = el.selectionStart;
                      patch({
                        body:
                          form.body.slice(0, pos) +
                          "{{name}}" +
                          form.body.slice(el.selectionEnd),
                      });
                      requestAnimationFrame(() => {
                        el.focus();
                        el.setSelectionRange(pos + 8, pos + 8);
                      });
                    }}
                  >
                    + නම ඇතුළත් කරන්න
                  </button>
                )}
                {kind !== "messages" && samples.length > 0 && (
                  <select
                    aria-label="Preview contact"
                    value={sample.id}
                    onChange={(e) => show(e.target.value)}
                  >
                    {samples.map((c) => (
                      <option key={c.id} value={c.id}>
                        Preview · {c.name} +{c.phone}
                      </option>
                    ))}
                  </select>
                )}
                <div className="preview">
                  <small>
                    Phone preview · {sample?.name || form.name || "WhatsApp"}
                  </small>
                  <div>
                    {locked
                      ? form.body
                      : render(form.body, sample?.name || "{{name}}") ||
                        "Type a message…"}
                  </div>
                </div>
                {!locked && (
                  <small>
                    Send ඔබන්නේ WhatsApp එකේදී. පරීක්ෂණ අංක පමණක් භාවිත කරන්න.
                  </small>
                )}
                {kind === "messages" && !locked && (
                  <button
                    type="button"
                    disabled={!selected.length || !form.body.trim()}
                    className="go"
                    onClick={() => run("demo")}
                  >
                    WhatsApp විවෘත කරන්න
                  </button>
                )}
              </>
            )}
            {kind === "campaigns" && (
              <button
                type="button"
                disabled={
                  !eligible.length || !form.body.trim() || !form.name.trim()
                }
                onClick={() => run("start")}
              >
                {form.repeat
                  ? "Schedule"
                  : form.current !== undefined
                    ? "Resume"
                    : "Start"}{" "}
                ({eligible.length})
              </button>
            )}
          </fieldset>
          {error && <p role="alert">{error}</p>}
          <footer>
            {form.id && form.id !== birthday.id && (
              <button
                type="button"
                className="danger"
                disabled={busy}
                onClick={() => run("delete")}
              >
                Delete
              </button>
            )}
            {!locked && (
              <button disabled={busy}>
                {["messages", "campaigns"].includes(kind)
                  ? "Draft එක තබන්න"
                  : "Save කරන්න"}
              </button>
            )}
          </footer>
        </form>
      </dialog>
    </>
  );
}
