"use client";
import { useState, useEffect, useRef } from "react";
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
  Send,
} from "lucide-react";
import { db, blank, localKey, type Item } from "@/lib/store";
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
  "Manage your audience and messaging consent.",
  "Write drafts and review your outgoing messages.",
  "Plan group messages for opted-in contacts.",
  "Save reusable message text.",
  "Manage your storage and connections.",
];
export default function Workspace({ page }: { page: string }) {
  const [items, set] = useState<Item[]>([]),
    [ready, readySet] = useState(false),
    [user, U] = useState(""),
    [email, E] = useState(""),
    [error, err] = useState(""),
    [query, Q] = useState(""),
    [form, F] = useState(blank),
    [busy, B] = useState(false),
    [password, P] = useState("");
  const rev = useRef(-1),
    dlg = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    let live = true;
    async function start() {
      if (!db) {
        const raw = localStorage.getItem(localKey);
        if (raw) {
          const data = JSON.parse(raw);
          rev.current = data.rev;
          set(data.items);
        }
        readySet(true);
        return;
      }
      const { data, error } = await db.auth.getSession();
      if (error) throw error;
      if (!live) return;
      if (!data.session) {
        U("");
        set([]);
        readySet(true);
        return;
      }
      const u = data.session.user;
      const result = await db
        .from("wa_workspaces")
        .select("records,revision")
        .eq("owner", u.id)
        .maybeSingle();
      if (result.error) throw result.error;
      if (!live) return;
      U(u.id);
      E(u.email || "");
      if (result.data) {
        set(result.data.records);
        rev.current = result.data.revision;
      }
      readySet(true);
    }
    start().catch(() =>
      err(
        "Cannot load this workspace. Check storage or connection and refresh.",
      ),
    );
    const sub = db?.auth.onAuthStateChange((event, s) => {
      if (
        event === "SIGNED_OUT" ||
        (event === "SIGNED_IN" && s && user && s.user.id !== user)
      )
        location.reload();
    });
    return () => {
      live = false;
      sub?.data.subscription.unsubscribe();
    };
  }, [user]);
  const group = (k: string) => items.filter((i) => i.kind === k),
    contacts = group("contacts"),
    messages = group("messages"),
    home = page === "dashboard",
    idx = pages.indexOf(page),
    kind = form.kind;
  function open(k: string, data: Partial<Item> = {}) {
    err("");
    P("");
    F({ ...blank, kind: k, ...data });
    dlg.current?.showModal();
  }
  function patch(v: Partial<Item>) {
    F({ ...form, ...v });
  }
  async function save(next: Item[]) {
    const revision = rev.current + 1;
    if (db) {
      const table = db.from("wa_workspaces"),
        row = { owner: user, records: next, revision };
      const result = await (
        revision === 0
          ? table.insert(row)
          : table.update(row).eq("owner", user).eq("revision", rev.current)
      )
        .select("revision")
        .single();
      if (result.error)
        throw Error(
          "Save failed. Refresh to check for changes from another session.",
        );
    } else {
      if (
        (JSON.parse(localStorage.getItem(localKey) || "{}").rev ?? -1) !==
        rev.current
      )
        throw Error("Workspace changed. Refresh before saving.");
      localStorage.setItem(
        localKey,
        JSON.stringify({ items: next, rev: revision }),
      );
    }
    rev.current = revision;
    set(next);
  }
  const eligible = contacts.filter(
    (c) => c.consent && form.targets.includes(c.id),
  );
  async function run(action: string) {
    if (busy) return;
    B(true);
    err("");
    try {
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
          phone: form.phone.replace(/[\s()+-]/g, ""),
          status: "",
        };
        if (kind !== "messages" && !item.name) throw Error("Add a name.");
        if (kind === "contacts") {
          if (!/^[1-9]\d{7,14}$/.test(item.phone))
            throw Error("Use 8–15 digits including the country code.");
          if (rest.some((i) => i.kind === "contacts" && i.phone === item.phone))
            throw Error("Number already saved.");
        } else if (!item.body || item.body.length > 4096)
          throw Error("Write a message first.");
        if (kind === "messages" || kind === "campaigns") {
          item.status = "Draft";
          if (kind === "messages") {
            const c = contacts.find((c) => c.id === item.targets[0]);
            item.name = c?.name || "Unassigned";
            item.phone = c?.phone || "";
          } else item.targets = eligible.map((c) => c.id);
        }
        if (action === "send") {
          if (!password || !eligible.length)
            throw Error("Select opted-in contacts and enter the API password.");
          if (
            !confirm(
              "Send now to " +
                eligible.length +
                " recipient(s)? WhatsApp charges may apply.",
            )
          )
            return;
          let accepted = 0;
          item.status = "Attempted • check Meta";
          await save([{ ...item }, ...rest]);
          for (const c of eligible) {
            try {
              const res = await fetch("/api/send", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                  to: c.phone,
                  body: item.body,
                  password,
                }),
              });
              if (!res.ok) {
                item.status =
                  accepted +
                  " accepted • " +
                  ((await res.json()).error || "Stopped");
                break;
              }
              accepted++;
            } catch {
              item.status = accepted + " accepted • check Meta";
              break;
            }
          }
          if (accepted === eligible.length)
            item.status = "Accepted • " + accepted;
          if (
            !accepted &&
            item.status.startsWith("0 accepted • API setup incomplete")
          ) {
            await save(items);
            throw Error("WhatsApp API setup incomplete. Save a draft instead.");
          }
        }
        await save([{ ...item }, ...rest]);
      }
      dlg.current?.close();
      P("");
      Q("");
    } catch (e) {
      err(e instanceof Error ? e.message : "Could not save.");
    } finally {
      B(false);
    }
  }
  const shown = (home ? items.slice(0, 6) : group(page)).filter((i) =>
    [i.name, i.phone, i.body]
      .join(" ")
      .toLowerCase()
      .includes(query.toLowerCase()),
  );
  const Icon = icons[idx],
    locked = !!form.status && form.status !== "Draft";
  if (!ready) return <main>{error || "Loading workspace…"}</main>;
  if (db && !user)
    return (
      <main>
        <h1>WA Manager</h1>
        <form
          className="panel"
          onSubmit={async (e) => {
            e.preventDefault();
            const r = await db!.auth.signInWithOtp({
              email,
              options: { emailRedirectTo: location.origin },
            });
            err(r.error?.message || "Check your email for the sign-in link.");
          }}
        >
          <label>
            Email
            <input
              type="email"
              required
              value={email}
              onChange={(e) => E(e.target.value)}
            />
          </label>
          <button>Email sign-in link</button>
          {error}
        </form>
      </main>
    );
  return (
    <>
      <header>
        <strong>
          <b>
            <MessagesSquare size={19} />
          </b>
          WA Manager
        </strong>
        <small>
          {user ? <Cloud /> : <Monitor />}
          {user ? "Cloud" : "Local only"}
        </small>
      </header>
      <nav>
        {pages.map((p, i) => {
          const I = icons[i];
          return (
            <Link
              key={p}
              href={i ? "/" + p : "/"}
              aria-current={page === p ? "page" : undefined}
            >
              <I />
              {p}
            </Link>
          );
        })}
      </nav>
      <main>
        <section>
          <div>
            <h1>{page}</h1>
            <p>{details[idx]}</p>
          </div>
          {page !== "settings" && (
            <button onClick={() => open(home ? "contacts" : page)}>
              <Plus />
              {home ? "Add contact" : "New " + singular[page]}
            </button>
          )}
        </section>
        {home && (
          <div className="stats">
            {pages.slice(1, 5).map((p, i) => {
              const I = icons[i + 1];
              return (
                <Link href={"/" + p} key={p}>
                  <span>
                    <I />
                    {p}
                    <ArrowUpRight />
                  </span>
                  <strong>{group(p).length}</strong>
                </Link>
              );
            })}
          </div>
        )}
        {page === "settings" ? (
          <article className="panel">
            <h2>Workspace storage</h2>
            <p>
              {user
                ? "Supabase · " + email
                : "This browser only. Clearing site data removes your records. Supabase is not connected."}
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
            {user && (
              <button onClick={() => db?.auth.signOut()}>Sign out</button>
            )}
            <h2>WhatsApp Cloud API</h2>
            <p>
              Sending requires server credentials and your API password. Drafts
              work offline after the page loads. Use free-form messages only
              within an active customer service window. Templates here are saved
              text, not Meta-approved templates.
            </p>
          </article>
        ) : (
          <article>
            <div className="bar">
              <h2>{home ? "Recent activity" : page}</h2>
              {!home && (
                <label className="search">
                  <Search />
                  <input
                    aria-label="Search"
                    placeholder="Search…"
                    value={query}
                    onChange={(e) => Q(e.target.value)}
                  />
                </label>
              )}
            </div>
            {!shown.length ? (
              <div className="empty">
                <b>
                  <Icon />
                </b>
                <h2>
                  {query
                    ? "No matches"
                    : home
                      ? "Start with a contact"
                      : "No " + page + " yet"}
                </h2>
                <p>
                  {query
                    ? "Try another search."
                    : home
                      ? "Add your first contact to start writing messages."
                      : "Use the button above to create your first " +
                        singular[page] +
                        "."}
                </p>
                {home && (
                  <button className="light" onClick={() => open("contacts")}>
                    <Plus />
                    Add contact
                  </button>
                )}
              </div>
            ) : (
              shown.map((i) => {
                const I = icons[pages.indexOf(i.kind)];
                return (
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
                      <p>{i.body || "+" + i.phone}</p>
                    </div>
                    <small>
                      {i.status ||
                        (i.kind === "contacts"
                          ? i.consent
                            ? "Opted in"
                            : "No consent"
                          : "Template")}
                      <br />
                      {new Date(i.date).toLocaleDateString()}
                    </small>
                    <ChevronRight />
                  </button>
                );
              })
            )}
          </article>
        )}
        {error && !dlg.current?.open && <p role="alert">{error}</p>}
      </main>
      <dialog
        ref={dlg}
        onCancel={(e) => {
          if (busy) e.preventDefault();
        }}
        onClose={() => {
          P("");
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
                Name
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
                  Phone with country code
                  <input
                    type="tel"
                    required
                    value={form.phone}
                    onChange={(e) =>
                      patch({ phone: e.target.value, consent: false })
                    }
                  />
                </label>
                <label className="check">
                  <input
                    type="checkbox"
                    checked={form.consent}
                    onChange={(e) => patch({ consent: e.target.checked })}
                  />
                  Has agreed to receive messages
                </label>
              </>
            ) : (
              <>
                {kind === "messages" && (
                  <label>
                    Recipient
                    <select
                      value={form.targets[0] || ""}
                      onChange={(e) => patch({ targets: [e.target.value] })}
                    >
                      <option value="">Choose contact</option>
                      {contacts.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.name} +{c.phone}
                        </option>
                      ))}
                    </select>
                  </label>
                )}
                {kind === "campaigns" && (
                  <div>
                    Opted-in recipients ({eligible.length})
                    {!contacts.some((c) => c.consent) && (
                      <p>Add consenting contacts first.</p>
                    )}
                    {contacts
                      .filter((c) => c.consent)
                      .map((c) => (
                        <label className="check" key={c.id}>
                          <input
                            type="checkbox"
                            checked={form.targets.includes(c.id)}
                            onChange={(e) =>
                              patch({
                                targets: e.target.checked
                                  ? [...form.targets, c.id]
                                  : form.targets.filter((t) => t !== c.id),
                              })
                            }
                          />
                          {c.name} +{c.phone}
                        </label>
                      ))}
                  </div>
                )}
                {kind !== "templates" && group("templates").length > 0 && (
                  <select
                    aria-label="Insert template"
                    value=""
                    onChange={(e) =>
                      patch({ body: form.body + e.target.value })
                    }
                  >
                    <option value="">Insert template</option>
                    {group("templates").map((t) => (
                      <option key={t.id} value={t.body}>
                        {t.name}
                      </option>
                    ))}
                  </select>
                )}
                <label>
                  Message
                  <textarea
                    required
                    rows={5}
                    maxLength={4096}
                    value={form.body}
                    onChange={(e) => patch({ body: e.target.value })}
                  />
                </label>
                {kind !== "templates" && !locked && (
                  <label>
                    API password · only for sending
                    <input
                      type="password"
                      autoComplete="off"
                      value={password}
                      onChange={(e) => P(e.target.value)}
                    />
                  </label>
                )}
              </>
            )}
          </fieldset>
          {error && <p role="alert">{error}</p>}
          <footer>
            {form.id && (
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
                  ? "Save draft"
                  : "Save"}
              </button>
            )}
            {!locked && ["messages", "campaigns"].includes(kind) && (
              <button
                type="button"
                disabled={busy || !password || !eligible.length}
                onClick={() => run("send")}
              >
                <Send />
                Send
              </button>
            )}
          </footer>
        </form>
      </dialog>
    </>
  );
}
