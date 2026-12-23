import { drawCard, loadCard } from "@/server/card";
import { allow, visitor } from "@/server/limits";
import { quietly, siteUrl } from "@/server/site";

export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!allow(`card:${await visitor()}`, 40)) return new Response(null, { status: 429 });
  const { id } = await params;
  const card = await quietly(() => loadCard(id), null);
  if (!card) return new Response(null, { status: 404 });
  const headers: Record<string, string> = { "cache-control": "public, max-age=300" };
  if (new URL(request.url).searchParams.has("save")) headers["content-disposition"] = 'attachment; filename="auto-chaos-challenge.png"';
  return drawCard(card, `${await siteUrl()}/c/${id}`, headers);
}
