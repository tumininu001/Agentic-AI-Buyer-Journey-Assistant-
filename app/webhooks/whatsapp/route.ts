import { createHmac, timingSafeEqual } from "node:crypto";
import { allRows, getDatabase, nowIso } from "@/lib/db";
import { handleError, HttpError } from "@/lib/http";

export const runtime = "nodejs";

type WhatsAppMessage = {
  id?: unknown;
  from?: unknown;
  timestamp?: unknown;
  type?: unknown;
  [key: string]: unknown;
};
type WhatsAppPayload = {
  entry?: Array<{ changes?: Array<{ value?: { contacts?: unknown[]; messages?: WhatsAppMessage[] } }> }>;
};

function normalizePhone(value: string) {
  return value.replace(/\D/g, "");
}

function messageText(message: WhatsAppMessage): { messageType: string; body: string } {
  const messageType = typeof message.type === "string" ? message.type : "unknown";
  const content = message[messageType] && typeof message[messageType] === "object"
    ? message[messageType] as Record<string, unknown> : {};
  let body: unknown = content.body ?? content.caption ?? content.text;
  if (messageType === "interactive") {
    const reply = (content.button_reply ?? content.list_reply) as Record<string, unknown> | undefined;
    body = reply?.title ?? reply?.description ?? body;
  }
  if (messageType === "button") body = content.text ?? body;
  const text = typeof body === "string" && body ? body : "[" + messageType.charAt(0).toUpperCase() + messageType.slice(1) + " message received]";
  return { messageType, body: text.slice(0, 4000) };
}

function messageTimestamp(value: unknown) {
  const seconds = Number(value);
  if (Number.isFinite(seconds) && seconds > 0) return new Date(seconds * 1000).toISOString();
  return nowIso();
}

function contactNames(value: unknown[]): Map<string, string> {
  const names = new Map<string, string>();
  for (const item of value) {
    if (!item || typeof item !== "object") continue;
    const contact = item as Record<string, unknown>;
    const profile = contact.profile && typeof contact.profile === "object" ? contact.profile as Record<string, unknown> : {};
    if (typeof contact.wa_id === "string") names.set(contact.wa_id, typeof profile.name === "string" ? profile.name : "");
  }
  return names;
}

function findOrCreateBuyer(phone: string, name: string, at: string): number {
  const normalized = normalizePhone(phone);
  const existing = allRows("SELECT id, phone FROM buyers");
  const found = existing.find((row) => normalizePhone(String(row.phone ?? "")) === normalized);
  if (found) return Number(found.id);
  const label = name.trim() || "WhatsApp lead " + normalized.slice(-4);
  const result = getDatabase().prepare(
    "INSERT INTO buyers (name, phone, email, budget, preferred_location, requirement, stage, source, updated_at) " +
    "VALUES (?, ?, NULL, 0, 'Not yet provided', '', 'New inquiry', 'WhatsApp', ?)"
  ).run(label, normalized ? "+" + normalized : phone, at);
  return Number(result.lastInsertRowid);
}

export function GET(request: Request) {
  const expectedToken = process.env.WHATSAPP_VERIFY_TOKEN ?? "";
  if (!expectedToken) return Response.json({ detail: "WhatsApp webhook verification is not configured." }, { status: 503 });
  const params = new URL(request.url).searchParams;
  const providedToken = params.get("hub.verify_token") ?? "";
  if (params.get("hub.mode") === "subscribe" && providedToken.length === expectedToken.length &&
      timingSafeEqual(Buffer.from(providedToken), Buffer.from(expectedToken))) {
    return new Response(params.get("hub.challenge") ?? "", { status: 200, headers: { "Content-Type": "text/plain" } });
  }
  return Response.json({ detail: "WhatsApp webhook verification failed." }, { status: 403 });
}

export async function POST(request: Request) {
  const appSecret = process.env.META_APP_SECRET ?? "";
  if (!appSecret) return Response.json({ detail: "WhatsApp webhook signature verification is not configured." }, { status: 503 });
  const rawBody = await request.text();
  const supplied = request.headers.get("X-Hub-Signature-256") ?? "";
  const expected = "sha256=" + createHmac("sha256", appSecret).update(rawBody).digest("hex");
  const suppliedBytes = Buffer.from(supplied);
  const expectedBytes = Buffer.from(expected);
  if (suppliedBytes.length !== expectedBytes.length || !timingSafeEqual(suppliedBytes, expectedBytes)) {
    return Response.json({ detail: "Invalid WhatsApp webhook signature." }, { status: 401 });
  }

  let payload: WhatsAppPayload;
  try { payload = JSON.parse(rawBody) as WhatsAppPayload; }
  catch { return Response.json({ detail: "Webhook body must be valid JSON." }, { status: 400 }); }

  try {
    let stored = 0;
    const database = getDatabase();
    for (const entry of payload.entry ?? []) {
      for (const change of entry.changes ?? []) {
        const value = change.value ?? {};
        const names = contactNames(value.contacts ?? []);
        for (const message of value.messages ?? []) {
          const externalId = typeof message.id === "string" ? message.id : "";
          const phone = typeof message.from === "string" ? message.from : "";
          if (!externalId || !phone) continue;
          const at = messageTimestamp(message.timestamp);
          const buyerId = findOrCreateBuyer(phone, names.get(phone) ?? "", at);
          const parsed = messageText(message);
          const result = database.prepare(
            "INSERT OR IGNORE INTO messages (buyer_id, channel, external_message_id, direction, sender_phone, message_type, body, received_at) " +
            "VALUES (?, 'WhatsApp', ?, 'inbound', ?, ?, ?, ?)"
          ).run(buyerId, externalId, phone, parsed.messageType, parsed.body, at);
          if (Number(result.changes) > 0) {
            database.prepare("UPDATE buyers SET updated_at = ? WHERE id = ?").run(at, buyerId);
            stored += 1;
          }
        }
      }
    }
    return Response.json({ status: "received", stored });
  } catch (error) {
    if (error instanceof HttpError) return handleError(error);
    return handleError(error, "Could not process the WhatsApp webhook.");
  }
}
