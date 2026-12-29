import { matchesForBuyer } from "@/lib/matching";
import { handleError, HttpError } from "@/lib/http";

export async function GET(_request: Request, context: { params: Promise<{ buyerId: string }> }) {
  try {
    const { buyerId: rawId } = await context.params;
    const buyerId = Number(rawId);
    if (!Number.isInteger(buyerId) || buyerId <= 0) throw new HttpError(404, "Buyer not found.");
    const result = matchesForBuyer(buyerId);
    if (!result) throw new HttpError(404, "Buyer not found.");
    return Response.json(result);
  } catch (error) {
    return handleError(error, "Could not match properties for this buyer.");
  }
}
