// Keep catalog HTML static. Only this response depends on the visitor.
export function GET(request: Request) {
  const country =
    request.headers.get("x-vercel-ip-country")?.toUpperCase() ?? "";
  return new Response(/^[A-Z]{2}$/.test(country) ? country : "", {
    headers: { "Cache-Control": "private, no-store" },
  });
}
