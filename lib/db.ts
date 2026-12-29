import { mkdirSync } from "node:fs";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";

type DatabaseRow = Record<string, string | number | null>;
type AppGlobals = typeof globalThis & { estateFlowDatabase?: DatabaseSync };

function initialize(database: DatabaseSync) {
  database.exec("PRAGMA foreign_keys = ON");
  database.exec(
    "CREATE TABLE IF NOT EXISTS buyers (" +
      "id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT NOT NULL, phone TEXT NOT NULL, email TEXT, " +
      "budget REAL NOT NULL CHECK (budget >= 0), preferred_location TEXT NOT NULL, requirement TEXT NOT NULL DEFAULT '', " +
      "stage TEXT NOT NULL DEFAULT 'New inquiry', updated_at TEXT NOT NULL, source TEXT NOT NULL DEFAULT 'Agency entered');" +
    "CREATE TABLE IF NOT EXISTS properties (" +
      "id INTEGER PRIMARY KEY AUTOINCREMENT, title TEXT NOT NULL, location TEXT NOT NULL, price REAL NOT NULL CHECK (price >= 0), " +
      "bedrooms INTEGER NOT NULL CHECK (bedrooms >= 0), property_type TEXT NOT NULL, status TEXT NOT NULL DEFAULT 'Available');" +
    "CREATE TABLE IF NOT EXISTS messages (" +
      "id INTEGER PRIMARY KEY AUTOINCREMENT, buyer_id INTEGER NOT NULL REFERENCES buyers(id) ON DELETE CASCADE, " +
      "channel TEXT NOT NULL DEFAULT 'WhatsApp', external_message_id TEXT NOT NULL UNIQUE, direction TEXT NOT NULL DEFAULT 'inbound', " +
      "sender_phone TEXT NOT NULL, message_type TEXT NOT NULL, body TEXT NOT NULL, received_at TEXT NOT NULL);" +
    "CREATE TABLE IF NOT EXISTS buyer_events (" +
      "id INTEGER PRIMARY KEY AUTOINCREMENT, buyer_id INTEGER NOT NULL REFERENCES buyers(id) ON DELETE CASCADE, " +
      "event_type TEXT NOT NULL, property_id INTEGER REFERENCES properties(id) ON DELETE SET NULL, summary TEXT NOT NULL, created_at TEXT NOT NULL);"
  );
  const buyerColumns = database.prepare("PRAGMA table_info(buyers)").all() as Array<{ name: string }>;
  if (!buyerColumns.some((column) => column.name === "source")) {
    database.exec("ALTER TABLE buyers ADD COLUMN source TEXT NOT NULL DEFAULT 'Agency entered'");
  }
  database.exec(
    "INSERT INTO buyer_events (buyer_id, event_type, summary, created_at) " +
    "SELECT buyers.id, 'Website enquiry', 'Buyer record captured from a website enquiry.', buyers.updated_at " +
    "FROM buyers WHERE buyers.source = 'Website form' AND NOT EXISTS (" +
      "SELECT 1 FROM buyer_events WHERE buyer_events.buyer_id = buyers.id AND buyer_events.event_type = 'Website enquiry');"
  );
}

export function getDatabase(): DatabaseSync {
  const appGlobals = globalThis as AppGlobals;
  if (appGlobals.estateFlowDatabase) return appGlobals.estateFlowDatabase;
  const filePath = process.env.DATABASE_PATH ?? path.join(process.cwd(), ".data", "estateflow.db");
  mkdirSync(path.dirname(filePath), { recursive: true });
  const database = new DatabaseSync(filePath);
  initialize(database);
  appGlobals.estateFlowDatabase = database;
  return database;
}

export function allRows(statement: string, ...values: Array<string | number | null>): DatabaseRow[] {
  return getDatabase().prepare(statement).all(...values) as DatabaseRow[];
}

export function oneRow(statement: string, ...values: Array<string | number | null>): DatabaseRow | undefined {
  return getDatabase().prepare(statement).get(...values) as DatabaseRow | undefined;
}

export function run(statement: string, ...values: Array<string | number | null>) {
  return getDatabase().prepare(statement).run(...values);
}

export function nowIso() {
  return new Date().toISOString();
}
