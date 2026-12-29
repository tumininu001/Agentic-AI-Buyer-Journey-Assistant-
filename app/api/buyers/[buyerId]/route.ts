import { oneRow } from "@/lib/db";
import { handleError, HttpError } from "@/lib/http";

export async function GET(_request: Request, context: { params: Promise<{ buyerId: string }> }) {
  try {
    const { buyerId: rawId } = await context.params;
    const buyerId = Number(rawId);
    if (!Number.isInteger(buyerId) || buyerId <= 0) throw new HttpError(404, "Buyer not found.");
    const buyer = oneRow("SELECT * FROM buyers WHERE id = ?", buyerId);
    if (!buyer) throw new HttpError(404, "Buyer not found.");
    return Response.json(buyer);
  } catch (error) {
    return handleError(error, "Could not load the buyer.");
  }
}
