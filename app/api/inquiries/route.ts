import { getDatabase, nowIso } from "@/lib/db";
import { handleError, nonnegativeNumber, optionalText, readJson, requiredText, validEmail } from "@/lib/http";

export async function POST(request: Request) {
  try {
    const body = await readJson(request);
    const name = requiredText(body, "name", 2, 120);
    const phone = requiredText(body, "phone", 5, 40);
    const email = validEmail(optionalText(body, "email", 160));
    const budget = nonnegativeNumber(body, "budget");
    const preferredLocation = requiredText(body, "preferred_location", 2, 160);
    const requirement = body.requirement === undefined ? "" : requiredText(body, "requirement", 0, 1000);
    const now = nowIso();
    const database = getDatabase();
    database.exec("BEGIN");
    try {
      const inserted = database.prepare(
        "INSERT INTO buyers (name, phone, email, budget, preferred_location, requirement, stage, source, updated_at) VALUES (?, ?, ?, ?, ?, ?, 'New inquiry', 'Website form', ?)"
      ).run(name, phone, email, budget, preferredLocation, requirement, now);
      database.prepare(
        "INSERT INTO buyer_events (buyer_id, event_type, summary, created_at) VALUES (?, 'Website enquiry', 'Buyer submitted a property enquiry through the website.', ?)"
      ).run(Number(inserted.lastInsertRowid), now);
      const buyer = database.prepare("SELECT * FROM buyers WHERE id = ?").get(Number(inserted.lastInsertRowid));
      database.exec("COMMIT");
      return Response.json(buyer, { status: 201 });
    } catch (error) {
      database.exec("ROLLBACK");
      throw error;
    }
  } catch (error) {
    return handleError(error, "Could not save the website enquiry.");
  }
}
