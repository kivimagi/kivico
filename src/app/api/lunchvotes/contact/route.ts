import {
  clientIp,
  contactSilentDrop,
  isRateLimited,
  sendContactEmail,
  validateContact,
  type ContactBody,
} from "@/lib/lunchvotes-contact";

export async function POST(request: Request) {
  let body: ContactBody = {};
  try {
    body = (await request.json()) as ContactBody;
  } catch {
    body = {};
  }

  if (contactSilentDrop(body)) {
    return Response.json({ ok: true });
  }

  const validated = validateContact(body);
  if (!validated.ok) {
    return Response.json({ error: validated.error }, { status: 400 });
  }

  if (isRateLimited(clientIp(request))) {
    return Response.json(
      { error: "Too many messages sent recently. Please try again later." },
      { status: 429 },
    );
  }

  try {
    await sendContactEmail({
      name: validated.name,
      email: validated.email,
      message: validated.message,
    });
    return Response.json({ ok: true });
  } catch (err) {
    console.error("Email send failed:", err);
    return Response.json(
      {
        error:
          "Something went wrong sending your message. Please try again in a bit.",
      },
      { status: 500 },
    );
  }
}
