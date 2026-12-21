import { getCloudflareContext } from "@opennextjs/cloudflare";
import { mkdir, readFile, unlink, writeFile } from "node:fs/promises";
import path from "node:path";

const proofKeyPattern = /^payment-proofs\/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.(jpg|png|webp)$/i;
const mimeByExtension = { jpg: "image/jpeg", png: "image/png", webp: "image/webp" } as const;

function localPath(key: string) {
  if (!proofKeyPattern.test(key)) throw new Error("Invalid payment proof key.");
  return path.join(process.cwd(), ".private", key);
}

export async function storePaymentProof(key: string, bytes: Buffer, mime: string) {
  const filePath = localPath(key);
  if (process.env.CLOUDFLARE_WORKERS === "true") {
    const { env } = await getCloudflareContext({ async: true });
    await env.PRODUCT_IMAGES.put(key, bytes, {
      httpMetadata: { cacheControl: "private, no-store", contentType: mime },
    });
    return;
  }
  await mkdir(path.dirname(filePath), { recursive: true });
  await writeFile(filePath, bytes, { flag: "wx" });
}

export async function readPaymentProof(key: string) {
  const filePath = localPath(key);
  const extension = key.slice(key.lastIndexOf(".") + 1).toLowerCase() as keyof typeof mimeByExtension;
  if (process.env.CLOUDFLARE_WORKERS === "true") {
    const { env } = await getCloudflareContext({ async: true });
    const object = await env.PRODUCT_IMAGES.get(key);
    if (!object) return null;
    return {
      body: object.body,
      mime: object.httpMetadata?.contentType || mimeByExtension[extension],
    };
  }
  try {
    return { body: await readFile(filePath), mime: mimeByExtension[extension] };
  } catch (error) {
    if (error instanceof Error && "code" in error && error.code === "ENOENT") return null;
    throw error;
  }
}

export async function deletePaymentProof(key: string) {
  const filePath = localPath(key);
  if (process.env.CLOUDFLARE_WORKERS === "true") {
    const { env } = await getCloudflareContext({ async: true });
    await env.PRODUCT_IMAGES.delete(key);
    return;
  }
  try {
    await unlink(filePath);
  } catch (error) {
    if (!(error instanceof Error && "code" in error && error.code === "ENOENT")) throw error;
  }
}
