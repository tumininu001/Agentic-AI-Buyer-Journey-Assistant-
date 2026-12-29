import { allRows, oneRow } from "@/lib/db";
import { handleError, HttpError } from "@/lib/http";

export async function GET(_request: Request, context: { params: Promise<{ buyerId: string }> }) {
  try {
    const { buyerId: rawId } = await context.params;
    const buyerId = Number(rawId);
    if (!Number.isInteger(buyerId) || buyerId <= 0 || !oneRow("SELECT id FROM buyers WHERE id = ?", buyerId)) {
      throw new HttpError(404, "Buyer not found.");
    }
    const events = allRows(
      "SELECT buyer_events.id, buyer_events.event_type, buyer_events.summary, buyer_events.created_at, properties.title AS property_title " +
      "FROM buyer_events LEFT JOIN properties ON properties.id = buyer_events.property_id " +
      "WHERE buyer_events.buyer_id = ? ORDER BY buyer_events.created_at DESC, buyer_events.id DESC",
      buyerId
    );
    const messages = allRows(
      "SELECT id, message_type, body, received_at, sender_phone FROM messages WHERE buyer_id = ? " +
      "ORDER BY received_at DESC, id DESC",
      buyerId
    );
    const timeline = events.map((row) => ({
      id: "event-" + row.id,
      kind: row.event_type,
      summary: row.summary,
      property_title: row.property_title,
      channel: "Agency",
      created_at: row.created_at,
    }));
    timeline.push(...messages.map((row) => ({
      id: "message-" + row.id,
      kind: "WhatsApp message",
      summary: row.body,
      property_title: null,
      channel: "WhatsApp · " + row.sender_phone,
      created_at: row.received_at,
    })));
    timeline.sort((a, b) => String(b.created_at).localeCompare(String(a.created_at)));
    return Response.json(timeline);
  } catch (error) {
    return handleError(error, "Could not load the buyer timeline.");
  }
}
