"use client";

import { useState } from "react";
import posthog from "posthog-js";

type Status = "idle" | "sending" | "done" | "error";

// Floating "Help" button + small support window. Messages go to /api/support,
// which emails the team. The visitor's email is only used to reply.
export default function Support() {
  const [open, setOpen] = useState(false);
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [status, setStatus] = useState<Status>("idle");
  const [error, setError] = useState("");

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const company = (new FormData(e.currentTarget).get("company") as string) || "";
    setStatus("sending");
    setError("");
    try {
      const res = await fetch("/api/support", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, message, company, page: window.location.pathname }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.ok) {
        setStatus("error");
        setError(data.error || "Something went wrong. Please try again.");
        return;
      }
      setStatus("done");
      setMessage("");
      posthog.capture("support_message_sent", { page: window.location.pathname });
    } catch {
      setStatus("error");
      setError("Something went wrong. Please try again.");
    }
  }

  return (
    <div className="fixed bottom-5 right-5 z-50 flex flex-col items-end gap-3">
      {open && (
        <div
          role="dialog"
          aria-label="Contact support"
          className="w-[min(92vw,360px)] bg-white rounded-3xl shadow-warm border border-black/5 p-5"
        >
          <div className="flex items-start justify-between gap-3 mb-3">
            <div>
              <p className="font-semibold text-ink text-[17px]">How can we help?</p>
              <p className="text-[13px] text-muted mt-0.5">Ask us anything. We reply by email, usually within a day.</p>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Close"
              className="text-muted hover:text-ink text-xl leading-none px-1"
            >
              ×
            </button>
          </div>

          {status === "done" ? (
            <div className="py-4">
              <p className="text-[15px] font-medium text-ink" role="status">
                <span className="inline-block w-2 h-2 rounded-full bg-emerald-400 mr-2 align-middle" />
                Thanks, we got your message. We'll reply to your email soon.
              </p>
              <button
                type="button"
                onClick={() => setStatus("idle")}
                className="mt-3 text-[13px] text-brand hover:underline"
              >
                Send another message
              </button>
            </div>
          ) : (
            <form onSubmit={onSubmit} noValidate className="space-y-2.5">
              <div className="hidden" aria-hidden="true">
                <label>
                  Company
                  <input type="text" name="company" tabIndex={-1} autoComplete="off" />
                </label>
              </div>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Your email"
                autoComplete="email"
                required
                className="w-full rounded-xl border border-black/10 px-3.5 py-2.5 text-[15px] text-ink outline-none focus:border-brand"
              />
              <textarea
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Your question"
                rows={4}
                maxLength={3000}
                required
                className="w-full rounded-xl border border-black/10 px-3.5 py-2.5 text-[15px] text-ink outline-none focus:border-brand resize-none"
              />
              {status === "error" && (
                <p className="text-[13px] text-red-600" role="alert">
                  {error}
                </p>
              )}
              <button
                type="submit"
                disabled={status === "sending"}
                className="w-full bg-brand text-white font-medium rounded-full py-2.5 hover:bg-brand-dark transition-colors disabled:opacity-60"
              >
                {status === "sending" ? "Sending…" : "Send message"}
              </button>
            </form>
          )}
        </div>
      )}

      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        className="bg-brand text-white font-medium text-[15px] pl-4 pr-5 py-3 rounded-full shadow-soft hover:bg-brand-dark transition-colors flex items-center gap-2"
      >
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M21 11.5a8.5 8.5 0 0 1-12.6 7.4L3 20l1.2-5A8.5 8.5 0 1 1 21 11.5Z" />
        </svg>
        Help
      </button>
    </div>
  );
}
