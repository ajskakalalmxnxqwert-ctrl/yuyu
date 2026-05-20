export const runtime = "nodejs";

export function GET() {
  return Response.json({ status: "ok", ts: new Date().toISOString() });
}
