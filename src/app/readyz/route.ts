export function GET() {
  return Response.json({
    status: "ready",
    mode: "http",
  });
}
