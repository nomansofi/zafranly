import { getCloudflareContext } from "@opennextjs/cloudflare";
import { NextResponse } from "next/server";

const imageKeyPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.(jpg|png|webp)$/i;

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ key: string }> },
) {
  const { key } = await params;
  if (!imageKeyPattern.test(key)) {
    return NextResponse.json({ error: "Image not found." }, { status: 404 });
  }

  const { env } = await getCloudflareContext({ async: true });
  const image = await env.PRODUCT_IMAGES.get(key);
  if (!image) return NextResponse.json({ error: "Image not found." }, { status: 404 });

  return new Response(image.body, {
    headers: {
      "Cache-Control": image.httpMetadata?.cacheControl ?? "public, max-age=31536000, immutable",
      "Content-Type": image.httpMetadata?.contentType ?? "application/octet-stream",
      ETag: image.httpEtag,
      "X-Content-Type-Options": "nosniff",
    },
  });
}
