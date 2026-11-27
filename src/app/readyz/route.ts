export function GET() {
  return Response.json({
    status: "ready",
    mode: process.env.NEXT_PUBLIC_DATA_MODE ?? "mock",
  });
}
