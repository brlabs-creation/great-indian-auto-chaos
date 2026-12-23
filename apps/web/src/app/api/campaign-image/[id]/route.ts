import { readImage } from "@/server/campaign";

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const webp = await readImage((await params).id);
  if (!webp) return new Response(null, { status: 404 });
  return new Response(new Uint8Array(webp), { headers: { "content-type": "image/webp", "cache-control": "public, max-age=31536000, immutable" } });
}
