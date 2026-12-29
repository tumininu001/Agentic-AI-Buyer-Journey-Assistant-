import { getDatabase, nowIso } from "@/lib/db";
import { enumValue, handleError, HttpError, optionalId, readJson, requiredText } from "@/lib/http";

const eventTypes = ["Viewing feedback", "Agent note"] as const;

export async function POST(request: Request, context: { params: Promise<{ buyerId: string }> }) {
  try {
    const { buyerId: rawId } = await context.params;
    const buyerId = Number(rawId);
    if (!Number.isInteger(buyerId) || buyerId <= 0) throw new HttpError(404, "Buyer not found.");
    const body = await readJson(request);
    const eventType = enumValue(body, "event_type", eventTypes, "Agent note");
    const propertyId = optionalId(body.property_id);
    const summary = requiredText(body, "summary", 3, 2000);
    const database = getDatabase();
    if (!database.prepare("SELECT id FROM buyers WHERE id = ?").get(buyerId)) throw new HttpError(404, "Buyer not found.");
    if (propertyId !== null && !database.prepare("SELECT id FROM properties WHERE id = ?").get(propertyId)) {
      throw new HttpError(404, "Property not found.");
    }
    const now = nowIso();
    const inserted = database.prepare(
      "INSERT INTO buyer_events (buyer_id, event_type, property_id, summary, created_at) VALUES (?, ?, ?, ?, ?)"
    ).run(buyerId, eventType, propertyId, summary, now);
    if (eventType === "Viewing feedback") {
      database.prepare("UPDATE buyers SET stage = 'Viewed', updated_at = ? WHERE id = ? AND stage != 'Closed'").run(now, buyerId);
    }
    const event = database.prepare(
      "SELECT buyer_events.id, buyer_events.event_type, buyer_events.summary, buyer_events.created_at, properties.title AS property_title " +
      "FROM buyer_events LEFT JOIN properties ON properties.id = buyer_events.property_id WHERE buyer_events.id = ?"
    ).get(Number(inserted.lastInsertRowid));
    if (!event) throw new Error("Saved buyer update could not be read.");
    return Response.json(event, { status: 201 });
  } catch (error) {
    return handleError(error, "Could not save the buyer update.");
  }
}
