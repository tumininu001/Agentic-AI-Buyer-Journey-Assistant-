import { allRows } from "@/lib/db";

export function GET() {
  return Response.json(allRows(
    "SELECT messages.id, messages.buyer_id, buyers.name AS buyer_name, messages.channel, messages.direction, " +
    "messages.sender_phone, messages.message_type, messages.body, messages.received_at " +
    "FROM messages JOIN buyers ON buyers.id = messages.buyer_id " +
    "ORDER BY messages.received_at DESC, messages.id DESC LIMIT 100"
  ));
}
