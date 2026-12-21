import { randomUUID } from "node:crypto";
import { mkdir, unlink, writeFile } from "node:fs/promises";
import path from "node:path";
import { getCloudflareContext } from "@opennextjs/cloudflare";
import { NextRequest, NextResponse } from "next/server";
import { getAdminSession } from "@/lib/admin-auth";
import { prisma } from "@/lib/prisma";
import { sameOrigin } from "@/lib/request-origin";

export const runtime = "nodejs";

const MAX_FILE_SIZE = 5 * 1024 * 1024;
const imageTypes = new Map([
  ["image/jpeg", { extension: "jpg", signature: (bytes: Buffer) => bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff }],
  ["image/png", { extension: "png", signature: (bytes: Buffer) => bytes.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])) }],
  ["image/webp", { extension: "webp", signature: (bytes: Buffer) => bytes.toString("ascii", 0, 4) === "RIFF" && bytes.toString("ascii", 8, 12) === "WEBP" }],
]);

export async function POST(request: NextRequest) {
  const session = await getAdminSession();
  if (!session) return NextResponse.json({ error: "Admin sign-in required." }, { status: 401 });
  if (!sameOrigin(request)) {
    return NextResponse.json({ error: "Invalid request origin." }, { status: 403 });
  }

  const formData = await request.formData();
  const file = formData.get("file");
  if (!(file instanceof File)) return NextResponse.json({ error: "Choose an image file to upload." }, { status: 400 });
  if (file.size === 0 || file.size > MAX_FILE_SIZE) return NextResponse.json({ error: "Images must be smaller than 5 MB." }, { status: 400 });

  const type = imageTypes.get(file.type);
  if (!type) return NextResponse.json({ error: "Use a JPEG, PNG, or WebP image." }, { status: 415 });

  const bytes = Buffer.from(await file.arrayBuffer());
  if (!type.signature(bytes)) return NextResponse.json({ error: "The file contents do not match its image format." }, { status: 415 });

  const name = `${randomUUID()}.${type.extension}`;
  const directory = path.join(process.cwd(), "public", "uploads");
  const filePath = path.join(directory, name);
  let removeStoredImage: (() => Promise<void>) | undefined;
  try {
    let url: string;
    if (process.env.CLOUDFLARE_WORKERS === "true") {
      const { env } = await getCloudflareContext({ async: true });
      await env.PRODUCT_IMAGES.put(name, bytes, {
        httpMetadata: {
          cacheControl: "public, max-age=31536000, immutable",
          contentType: file.type,
        },
      });
      removeStoredImage = () => env.PRODUCT_IMAGES.delete(name);
      url = `/api/media/${name}`;
    } else {
      await mkdir(directory, { recursive: true });
      await writeFile(filePath, bytes, { flag: "wx" });
      removeStoredImage = () => unlink(filePath);
      url = `/uploads/${name}`;
    }

    await prisma.mediaAsset.create({ data: { name: file.name.slice(0, 200), url, mime: file.type, size: file.size } });
    return NextResponse.json({ url }, { status: 201 });
  } catch (error) {
    if (removeStoredImage) {
      try {
        await removeStoredImage();
      } catch (cleanupError) {
        console.error("Image upload cleanup failed", cleanupError);
      }
    }
    console.error("Image upload failed", error);
    return NextResponse.json({ error: "Image upload failed. Please try again." }, { status: 500 });
  }
}
