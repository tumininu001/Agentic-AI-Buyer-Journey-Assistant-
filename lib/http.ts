export class HttpError extends Error {
  constructor(public readonly status: number, message: string) {
    super(message);
    this.name = "HttpError";
  }
}

export async function readJson(request: Request): Promise<Record<string, unknown>> {
  let value: unknown;
  try { value = await request.json(); }
  catch { throw new HttpError(400, "Request body must be valid JSON."); }
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    throw new HttpError(400, "Request body must be a JSON object.");
  }
  return value as Record<string, unknown>;
}

export function handleError(error: unknown, fallback = "The request could not be completed."): Response {
  if (error instanceof HttpError) return Response.json({ detail: error.message }, { status: error.status });
  console.error(error);
  return Response.json({ detail: fallback }, { status: 500 });
}

export function requiredText(body: Record<string, unknown>, key: string, min: number, max: number): string {
  const value = typeof body[key] === "string" ? body[key].trim() : "";
  if (value.length < min || value.length > max) {
    throw new HttpError(422, key.replaceAll("_", " ") + " must contain between " + min + " and " + max + " characters.");
  }
  return value;
}

export function optionalText(body: Record<string, unknown>, key: string, max: number): string | null {
  const raw = body[key];
  if (raw === undefined || raw === null || raw === "") return null;
  if (typeof raw !== "string" || raw.length > max) {
    throw new HttpError(422, key.replaceAll("_", " ") + " must be at most " + max + " characters.");
  }
  return raw.trim() || null;
}

export function nonnegativeNumber(body: Record<string, unknown>, key: string): number {
  const value = typeof body[key] === "number" ? body[key] : Number(body[key]);
  if (!Number.isFinite(value) || value < 0) {
    throw new HttpError(422, key.replaceAll("_", " ") + " must be a number greater than or equal to zero.");
  }
  return value;
}

export function enumValue<T extends string>(body: Record<string, unknown>, key: string, choices: readonly T[], fallback: T): T {
  const value = body[key] === undefined ? fallback : body[key];
  if (typeof value !== "string" || !choices.includes(value as T)) {
    throw new HttpError(422, key.replaceAll("_", " ") + " has an unsupported value.");
  }
  return value as T;
}

export function optionalId(value: unknown, key = "property_id"): number | null {
  if (value === null || value === undefined || value === "") return null;
  const id = typeof value === "number" ? value : Number(value);
  if (!Number.isInteger(id) || id <= 0) throw new HttpError(422, key.replaceAll("_", " ") + " must be a positive whole number.");
  return id;
}

export function validEmail(value: string | null): string | null {
  if (value && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) throw new HttpError(422, "email must be a valid email address.");
  return value;
}
