"use client";
import { useState, useRef } from "react";
export default function Account({
  phone,
  disabled,
  workspaceScope,
}: {
  phone: string;
  disabled: boolean;
  workspaceScope:string;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const [register, mode] = useState(false),
    [busy, set] = useState(false),
    [error, err] = useState("");
  async function submit(form: HTMLFormElement) {
    const data = new FormData(form);
    const number = String(data.get("phone"))
      .replace(/[\s()+-]/g, "")
      .replace(/^0(\d{9})$/, "94$1");
    set(true);
    err("");
    try {
      const r = await fetch("/api/account", {
        method: "POST",
        headers: { "Content-Type": "application/json", "X-WA": "workspace" },
        body: JSON.stringify({
          phone: number,
          password: data.get("password"),
          action: phone ? "logout" : register ? "register" : "login",
        }),
      });
      if (r.ok) {
        form.reset();
        document.body.style.visibility = "hidden";
        try {
          if(phone) localStorage.removeItem("wa-compose:"+workspaceScope);
          localStorage.setItem("wa-session-change", crypto.randomUUID());
        } catch {}
        if (typeof BroadcastChannel === "function") {
          const bc = new BroadcastChannel("wa-changes");
          bc.postMessage("account");
          bc.close();
        }
        location.replace("/");
        return;
      }
      err(
        r.status === 429
          ? "මිනිත්තු 10කින් නැවත උත්සාහ කරන්න."
          : r.status === 409
            ? "මේ අංකය දැනටමත් භාවිතයේ. Login කරන්න."
            : r.status === 401
              ? "අංකය හෝ මුරපදය වැරදියි."
              : r.status === 400
                ? "රටේ කේතය සමඟ අංකය පරීක්ෂා කරන්න."
                : "නැවත උත්සාහ කරන්න.",
      );
    } catch {
      err("සම්බන්ධතාව පරීක්ෂා කරන්න.");
    } finally {
      set(false);
    }
  }
  return (
    <>
      <div className="authActions">
        <button
          disabled={disabled}
          className="accountBtn light"
          onClick={() => ref.current?.showModal()}
        >
          {phone ? "•• " + phone.slice(-4) : "Login"}
        </button>
        {!phone && (
          <button
            disabled={disabled}
            onClick={() => {
              mode(true);
              ref.current?.showModal();
            }}
          >
            Register
          </button>
        )}
      </div>
      <dialog
        ref={ref}
        className="accountBox"
        onClose={() => {
          ref.current?.querySelector("form")?.reset();
          err("");
          mode(false);
        }}
        onCancel={(e) => {
          if (busy) e.preventDefault();
        }}
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            submit(e.currentTarget);
          }}
        >
          <section>
            <h2>{phone ? "මගේ ගිණුම" : register ? "ගිණුමක් හදන්න" : "Login"}</h2>
            <button
              type="button"
              className="light"
              aria-label="Close"
              disabled={busy}
              onClick={() => ref.current?.close()}
            >
              ×
            </button>
          </section>
          {phone ? (
            <strong>+{phone}</strong>
          ) : (
            <>
              <label>
                Mobile number
                <input
                  type="tel"
                  name="phone"
                  autoComplete="username"
                  placeholder="07X XXX XXXX"
                  required
                  maxLength={24}
                />
              </label>
              <label>
                මුරපදය (අවම අකුරු 12)
                <input
                  type="password"
                  name="password"
                  autoComplete={register ? "new-password" : "current-password"}
                  required
                  minLength={12}
                  maxLength={128}
                />
              </label>
              <p>
                අංකය Login සඳහා පමණයි. SMS හෝ OTP නැහැ. මුරපදය අමතක වුණොත් නැවත
                ලබාගන්න බැහැ.
              </p>
            </>
          )}
          <p>
            Guest Contacts ගිණුමට මාරු වෙන්නේ නැහැ. ගිණුම මාරු කිරීමට පෙර ලියමින් සිටින දේ
            Save කරන්න.
          </p>
          {error && <p role="alert">{error}</p>}
          <button disabled={busy}>
            {busy
              ? "…"
              : phone
                ? "Logout"
                : register
                  ? "Create account"
                  : "Login"}
          </button>
          {!phone && (
            <button
              type="button"
              className="light"
              disabled={busy}
              onClick={() => {
                mode(!register);
                err("");
              }}
            >
              {register ? "Login කරන්න" : "අලුත් ගිණුමක් හදන්න"}
            </button>
          )}
        </form>
      </dialog>
    </>
  );
}
