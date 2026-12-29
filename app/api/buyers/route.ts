import { allRows, nowIso, run, oneRow } from "@/lib/db";
import { enumValue, handleError, nonnegativeNumber, optionalText, readJson, requiredText, validEmail } from "@/lib/http";

const stages = ["New inquiry", "Qualified", "Viewing scheduled", "Viewed", "Negotiation", "Closed"] as const;
const sources = ["Agency entered", "Website form", "WhatsApp"] as const;

export function GET() {
  return Response.json(allRows("SELECT * FROM buyers ORDER BY updated_at DESC, id DESC"));
}

export async function POST(request: Request) {
  try {
    const body = await readJson(request);
    const name = requiredText(body, "name", 2, 120);
    const phone = requiredText(body, "phone", 5, 40);
    const email = validEmail(optionalText(body, "email", 160));
    const budget = nonnegativeNumber(body, "budget");
    const preferredLocation = requiredText(body, "preferred_location", 2, 160);
    const requirement = body.requirement === undefined ? "" : requiredText(body, "requirement", 0, 1000);
    const stage = enumValue(body, "stage", stages, "New inquiry");
    const source = enumValue(body, "source", sources, "Agency entered");
    const now = nowIso();
    const result = run(
      "INSERT INTO buyers (name, phone, email, budget, preferred_location, requirement, stage, source, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)",
      name, phone, email, budget, preferredLocation, requirement, stage, source, now
    );
    const buyer = oneRow("SELECT * FROM buyers WHERE id = ?", Number(result.lastInsertRowid));
    if (!buyer) throw new Error("Saved buyer could not be read.");
    return Response.json(buyer, { status: 201 });
  } catch (error) {
    return handleError(error, "Could not save the buyer.");
  }
}
