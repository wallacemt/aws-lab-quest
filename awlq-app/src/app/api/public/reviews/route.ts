import { getPublicReviewsPage } from "@/lib/public-landing";

function publicHeaders() {
  const headers = new Headers({ "Cache-Control": "no-store" });
  const origin = process.env.LANDING_ORIGIN?.trim();
  if (origin && origin !== "*") headers.set("Access-Control-Allow-Origin", origin);
  return headers;
}

// Parâmetros públicos: inteiro dentro do intervalo, senão o padrão (nunca erro 500 por query malformada).
function intParam(value: string | null, min: number, max: number) {
  if (!value || !/^\d{1,4}$/.test(value)) return undefined;
  const number = Number(value);
  return number >= min && number <= max ? number : undefined;
}

export async function GET(request: Request) {
  const params = new URL(request.url).searchParams;
  const page = intParam(params.get("page"), 1, 1000) ?? 1;
  const rating = intParam(params.get("rating"), 1, 5);
  return Response.json(await getPublicReviewsPage(page, rating), { headers: publicHeaders() });
}

export function OPTIONS() {
  const headers = publicHeaders();
  headers.set("Allow", "GET, HEAD, OPTIONS");
  if (headers.has("Access-Control-Allow-Origin")) {
    headers.set("Access-Control-Allow-Methods", "GET, HEAD, OPTIONS");
    headers.set("Access-Control-Allow-Headers", "Content-Type");
  }
  return new Response(null, { status: 204, headers });
}
