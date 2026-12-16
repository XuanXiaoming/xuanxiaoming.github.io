"use client";

import { uploadBlobToRepo } from "./github-client";
import type { RepoUploadResult } from "./github-client";

export interface PreparedImage {
  blob: Blob;
  width: number;
  height: number;
  mime: string;
}

export interface CompressOptions {
  maxWidth: number;
  maxHeight: number;
  quality?: number;
  square?: boolean;
}

let webpSupport: boolean | null = null;
function supportsWebp(): boolean {
  if (webpSupport !== null) return webpSupport;
  try {
    const canvas = document.createElement("canvas");
    canvas.width = 1;
    canvas.height = 1;
    webpSupport = canvas.toDataURL("image/webp").startsWith("data:image/webp");
  } catch {
    webpSupport = false;
  }
  return webpSupport;
}

interface LoadedBitmap {
  source: CanvasImageSource;
  width: number;
  height: number;
  release: () => void;
}

async function loadBitmap(file: Blob): Promise<LoadedBitmap> {
  if (typeof createImageBitmap === "function") {
    const bitmap = await createImageBitmap(file);
    return {
      source: bitmap,
      width: bitmap.width,
      height: bitmap.height,
      release: () => bitmap.close?.(),
    };
  }
  const url = URL.createObjectURL(file);
  try {
    const image = new Image();
    image.decoding = "async";
    image.src = url;
    await image.decode();
    return {
      source: image,
      width: image.naturalWidth,
      height: image.naturalHeight,
      release: () => URL.revokeObjectURL(url),
    };
  } catch (error) {
    URL.revokeObjectURL(url);
    throw error;
  }
}

/**
 * Downscale and re-encode in the browser before upload:
 * keeps upload bodies small, repo size sane, and avoids pushing huge
 * originals through the browser network / GitHub API.
 */
export async function prepareImage(file: File, options: CompressOptions): Promise<PreparedImage> {
  const isGif = file.type === "image/gif";
  const loaded = await loadBitmap(file);
  try {
    const { width: srcW, height: srcH } = loaded;
    if (!srcW || !srcH) throw new Error("invalid_image");

    if (isGif) {
      // GIFs are returned untouched (animations would be lost by re-encoding).
      return { blob: file, width: srcW, height: srcH, mime: file.type || "image/gif" };
    }

    let sx = 0;
    let sy = 0;
    let sw = srcW;
    let sh = srcH;
    if (options.square) {
      const side = Math.min(sw, sh);
      sx = Math.floor((sw - side) / 2);
      sy = Math.floor((sh - side) / 2);
      sw = side;
      sh = side;
    }

    const scale = Math.min(1, options.maxWidth / sw, options.maxHeight / sh);
    const tw = Math.max(1, Math.round(sw * scale));
    const th = Math.max(1, Math.round(sh * scale));

    const canvas = document.createElement("canvas");
    canvas.width = tw;
    canvas.height = th;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("canvas_unavailable");
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";

    const useWebp = supportsWebp();
    if (!useWebp) {
      // JPEG has no alpha channel: flatten transparency onto paper white first.
      ctx.fillStyle = "#fbfaf7";
      ctx.fillRect(0, 0, tw, th);
    }
    ctx.drawImage(loaded.source, sx, sy, sw, sh, 0, 0, tw, th);

    const mime = useWebp ? "image/webp" : "image/jpeg";
    const blob = await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob(
        (result) => (result ? resolve(result) : reject(new Error("encode_failed"))),
        mime,
        options.quality ?? 0.85,
      );
    });

    // Release the canvas backing store immediately to keep memory low.
    canvas.width = 0;
    canvas.height = 0;

    return { blob, width: tw, height: th, mime };
  } finally {
    loaded.release();
  }
}

export type UploadResult = RepoUploadResult;

/** Upload a prepared image straight to the GitHub repo (public/uploads/...). */
export function uploadImage(
  blob: Blob,
  kind: "post" | "avatar",
  options: { token: string; onProgress?: (percent: number) => void; filename?: string },
): Promise<UploadResult> {
  return uploadBlobToRepo(blob, kind, options.token, { onProgress: options.onProgress });
}
