import { allRows, oneRow } from "./db";

type Buyer = { id: number; budget: number; preferred_location: string; requirement: string };
type Property = { id: number; title: string; location: string; price: number; bedrooms: number; property_type: string; status: string };

function requestedBedrooms(requirement: string): number | null {
  const match = requirement.match(/\b(\d+)\s*[- ]?\s*(?:bed(?:room)?s?|br)\b/i);
  return match ? Number(match[1]) : null;
}

function requestedPropertyType(requirement: string): string | null {
  const patterns: Array<[string, RegExp]> = [
    ["semi-detached", /semi[- ]detached/i], ["apartment", /\b(?:apartment|flat)\b/i],
    ["terrace", /\b(?:terrace|townhouse)\b/i], ["duplex", /\bduplex\b/i],
    ["bungalow", /\bbungalow\b/i], ["detached", /\bdetached\b/i],
  ];
  return patterns.find(([, pattern]) => pattern.test(requirement))?.[0] ?? null;
}

function matchProperties(buyer: Buyer, properties: Property[]) {
  const bedsNeeded = requestedBedrooms(buyer.requirement || "");
  const typeNeeded = requestedPropertyType(buyer.requirement || "");
  const budget = Number(buyer.budget || 0);
  let preferredArea = (buyer.preferred_location || "").trim();
  if (["not yet provided", "not set", "unknown"].includes(preferredArea.toLowerCase())) preferredArea = "";

  const matches = properties.map((property) => {
    let score = 0;
    let possible = 0;
    const reasons: string[] = [];
    const considerations: string[] = [];
    const price = Number(property.price);
    if (budget > 0) {
      possible += 45;
      if (price <= budget) { score += 45; reasons.push("Asking price is within the recorded budget."); }
      else considerations.push("Asking price is ₦" + (price - budget).toLocaleString("en-NG", { maximumFractionDigits: 0 }) + " above the recorded budget.");
    }
    if (preferredArea) {
      possible += 30;
      const buyerArea = preferredArea.toLowerCase();
      const propertyArea = property.location.trim().toLowerCase();
      if (buyerArea.includes(propertyArea) || propertyArea.includes(buyerArea)) {
        score += 30;
        reasons.push("The property location overlaps the preferred area: " + property.location + ".");
      } else considerations.push("The listing is in " + property.location + "; the buyer asked for " + preferredArea + ".");
    }
    if (bedsNeeded !== null) {
      possible += 15;
      if (property.bedrooms >= bedsNeeded) {
        score += 15;
        reasons.push("It has " + property.bedrooms + " bedrooms, meeting the recorded " + bedsNeeded + "-bedroom requirement.");
      } else considerations.push("It has " + property.bedrooms + " bedrooms; the buyer asked for at least " + bedsNeeded + ".");
    }
    if (typeNeeded) {
      possible += 10;
      const aliases: Record<string, string[]> = {
        "semi-detached": ["semi-detached", "semi detached"], apartment: ["apartment", "flat"],
        terrace: ["terrace", "townhouse"], duplex: ["duplex"], bungalow: ["bungalow"], detached: ["detached"],
      };
      if (aliases[typeNeeded].some((alias) => property.property_type.toLowerCase().includes(alias))) {
        score += 10;
        reasons.push("Property type matches the stated " + typeNeeded + " preference.");
      } else considerations.push("Property type is " + property.property_type + "; the buyer asked for " + typeNeeded + ".");
    }
    const matchScore = possible ? Math.round((score / possible) * 100) : 0;
    const matchLabel = !possible ? "Need buyer details" : budget > 0 && price > budget ? "Above budget" : matchScore >= 80 ? "Strong fit" : matchScore >= 50 ? "Possible fit" : "Review fit";
    if (!possible) considerations.push("Confirm the buyer's budget, preferred area, or property requirements to assess fit.");
    return { ...property, match_score: matchScore, match_label: matchLabel, within_budget: budget > 0 ? price <= budget : null, reasons, considerations };
  });

  matches.sort((a, b) => Number(a.within_budget === false) - Number(b.within_budget === false) || b.match_score - a.match_score || a.price - b.price);
  return {
    buyer_id: buyer.id,
    matches,
    scoring_note: "Scores use only the buyer's recorded budget, preferred area, bedroom count, and property type. Missing details do not count against a listing.",
  };
}

export function matchesForBuyer(buyerId: number) {
  const buyer = oneRow("SELECT * FROM buyers WHERE id = ?", buyerId) as Buyer | undefined;
  if (!buyer) return null;
  const properties = allRows("SELECT * FROM properties WHERE status = 'Available' ORDER BY price ASC, id DESC") as Property[];
  return matchProperties(buyer, properties);
}
