const CONTACT_EMAIL = "kivimagi@gmail.com";
const contactAttempts = new Map<string, number[]>();

export function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

export function isRateLimited(ip: string): boolean {
  const now = Date.now();
  const windowMs = 60 * 60 * 1000;
  const maxAttempts = 5;
  const attempts = (contactAttempts.get(ip) || []).filter(
    (stamp) => now - stamp < windowMs,
  );
  attempts.push(now);
  contactAttempts.set(ip, attempts);
  return attempts.length > maxAttempts;
}

export function resetContactRateLimit(): void {
  contactAttempts.clear();
}

export function clientIp(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for") ?? "";
  return forwarded.split(",")[0]?.trim() || "local";
}

export async function sendContactEmail({
  name,
  email,
  message,
}: {
  name: string;
  email: string;
  message: string;
}): Promise<void> {
  const res = await fetch("https://api.brevo.com/v3/smtp/email", {
    method: "POST",
    headers: {
      "api-key": process.env.BREVO_API_KEY ?? "",
      "Content-Type": "application/json",
      Accept: "application/json",
    },
    body: JSON.stringify({
      sender: { name: "Order Up Contact Form", email: CONTACT_EMAIL },
      to: [{ email: CONTACT_EMAIL }],
      replyTo: { email, name },
      subject: `New contact form message from ${name}`,
      textContent: `From: ${name} <${email}>\n\n${message}`,
    }),
  });
  if (!res.ok) {
    const body = await res.text().catch(() => "");
    throw new Error(`Brevo API error ${res.status}: ${body}`);
  }
}

export type ContactBody = {
  name?: unknown;
  email?: unknown;
  message?: unknown;
  website?: unknown;
  formLoadedAt?: unknown;
};

export function contactSilentDrop(body: ContactBody): boolean {
  if (body.website) return true;
  if (!body.formLoadedAt || Date.now() - Number(body.formLoadedAt) < 2000) {
    return true;
  }
  return false;
}

export function validateContact(
  body: ContactBody,
): { ok: true; name: string; email: string; message: string } | { ok: false; error: string } {
  const name = typeof body.name === "string" ? body.name : "";
  const email = typeof body.email === "string" ? body.email : "";
  const message = typeof body.message === "string" ? body.message : "";

  if (!name || !email || !message) {
    return { ok: false, error: "Please fill in all fields." };
  }
  if (!isValidEmail(email)) {
    return { ok: false, error: "Please enter a valid email address." };
  }
  if (message.length > 5000) {
    return { ok: false, error: "Message is too long." };
  }
  return { ok: true, name, email, message };
}
