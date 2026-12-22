import type { D1Database } from "@cloudflare/workers-types";

declare global {
  interface CloudflareEnv {
    DB: D1Database;
    PRODUCT_IMAGES: {
      put(
        key: string,
        value: ArrayBuffer | ArrayBufferView | ReadableStream | string,
        options?: { httpMetadata?: { cacheControl?: string; contentType?: string } },
      ): Promise<unknown>;
      get(key: string): Promise<{
        body: ReadableStream;
        httpEtag: string;
        httpMetadata?: { cacheControl?: string; contentType?: string };
      } | null>;
      delete(key: string): Promise<void>;
    };
  }
}

export {};
