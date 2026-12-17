import { createHash } from "crypto";
import { put } from "@vercel/blob";

// Support messages from the floating "Help" window.
// 1) Every message is saved first as a private JSON file in the Blob store ("support/..."),
//    so nothing is lost even if email forwarding is down.
// 2) Then it is forwarded by email to the team (SUPPORT_TO, plus SUPPORT_CC).
// The visitor's address is set as Reply-To, so answering the email answers the visitor.

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const SUPPORT_TO = process.env.SUPPORT_TO || "raison@aiwanpet.com";
const SUPPORT_CC = process.env.SUPPORT_CC || "xinxy220@gmail.com";

export async function POST(request: Request) {
  let body: { email?: unknown; message?: unknown; name?: unknown; page?: unknown; company?: unknown };
  try {
    body = await request.json();
  } catch {
    return Response.json({ ok: false, error: "Bad request" }, { status: 400 });
  }

  // Honeypot: real people never see or fill this field.
  if (typeof body.company === "string" && body.company.trim() !== "") {
    return Response.json({ ok: true });
  }

  const email = typeof body.email === "string" ? body.email.trim() : "";
  const message = typeof body.message === "string" ? body.message.trim() : "";
  const name = typeof body.name === "string" ? body.name.trim().slice(0, 80) : "";
  const page = typeof body.page === "string" ? body.page.slice(0, 200) : "";

  if (!email || email.length > 254 || !EMAIL.test(email)) {
    return Response.json({ ok: false, error: "Please enter a valid email so we can reply." }, { status: 400 });
  }
  if (message.length < 5) {
    return Response.json({ ok: false, error: "Please write your question." }, { status: 400 });
  }
  if (message.length > 3000) {
    return Response.json({ ok: false, error: "That message is too long. Please shorten it." }, { status: 400 });
  }

  const createdAt = new Date().toISOString();
  const country = request.headers.get("x-vercel-ip-country") ?? null;
  const id = createHash("sha256").update(`${email}|${message}|${createdAt}`).digest("hex").slice(0, 16);

  let saved = false;
  try {
    await put(
      `support/${createdAt.replace(/[:.]/g, "-")}-${id}.json`,
      JSON.stringify({ email, name, message, page, country, createdAt }),
      { access: "private", contentType: "application/json", addRandomSuffix: false },
    );
    saved = true;
  } catch (err) {
    console.error("support: blob put failed", err);
  }

  let sent = false;
  try {
    const res = await fetch(`https://formsubmit.co/ajax/${encodeURIComponent(SUPPORT_TO)}`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
        Origin: "https://www.aiwanpet.com",
        Referer: "https://www.aiwanpet.com/",
      },
      body: JSON.stringify({
        _subject: `Aiwan support: ${message.slice(0, 60).replace(/\s+/g, " ")}`,
        _cc: SUPPORT_CC,
        _template: "table",
        _captcha: "false",
        name: name || "(no name)",
        email,
        message,
        page,
        country: country ?? "",
        sent_at: createdAt,
      }),
    });
    const data = await res.json().catch(() => ({}));
    sent = res.ok && (data.success === true || data.success === "true");
    if (!sent) console.error("support: forward failed", res.status, JSON.stringify(data).slice(0, 300));
  } catch (err) {
    console.error("support: forward error", err);
  }

  if (!saved && !sent) {
    return Response.json(
      { ok: false, error: "We couldn't send that. Please email raison@aiwanpet.com instead." },
      { status: 500 },
    );
  }
  return Response.json({ ok: true });
}
