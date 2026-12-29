import { allRows, oneRow, run } from "@/lib/db";
import { enumValue, handleError, HttpError, nonnegativeNumber, readJson, requiredText } from "@/lib/http";

const statuses = ["Available", "Reserved", "Sold"] as const;

export function GET() {
  return Response.json(allRows("SELECT * FROM properties ORDER BY id DESC"));
}

export async function POST(request: Request) {
  try {
    const body = await readJson(request);
    const title = requiredText(body, "title", 3, 160);
    const location = requiredText(body, "location", 2, 160);
    const price = nonnegativeNumber(body, "price");
    const bedrooms = nonnegativeNumber(body, "bedrooms");
    if (!Number.isInteger(bedrooms) || bedrooms > 30) throw new HttpError(422, "Bedrooms must be a whole number from 0 to 30.");
    const propertyType = requiredText(body, "property_type", 2, 80);
    const status = enumValue(body, "status", statuses, "Available");
    const inserted = run(
      "INSERT INTO properties (title, location, price, bedrooms, property_type, status) VALUES (?, ?, ?, ?, ?, ?)",
      title, location, price, bedrooms, propertyType, status
    );
    const property = oneRow("SELECT * FROM properties WHERE id = ?", Number(inserted.lastInsertRowid));
    if (!property) throw new Error("Saved property could not be read.");
    return Response.json(property, { status: 201 });
  } catch (error) {
    return handleError(error, "Could not save the property.");
  }
}
