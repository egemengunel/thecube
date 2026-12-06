// Uploads the figure reference image(s) to fal storage and prints the env line to paste.
// Usage: node --env-file=.env.local --import tsx scripts/upload-refs.mts ref1.png [ref2.png ...]
import { readFile } from "node:fs/promises";
import { basename, extname } from "node:path";
import { createFalClient } from "@fal-ai/client";

const files = process.argv.slice(2);
if (files.length === 0) {
  console.error("Give one or more image paths.");
  process.exit(1);
}
if (!process.env.FAL_KEY) {
  console.error("FAL_KEY is not set (run with --env-file=.env.local).");
  process.exit(1);
}

const fal = createFalClient({ credentials: process.env.FAL_KEY });
const types: Record<string, string> = { ".png": "image/png", ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".webp": "image/webp" };

const urls: string[] = [];
for (const path of files) {
  const type = types[extname(path).toLowerCase()];
  if (!type) throw new Error(`Unsupported image type: ${path}`);
  const blob = new Blob([await readFile(path)], { type });
  const url = await fal.storage.upload(new File([blob], basename(path), { type }));
  console.error(`uploaded ${path}`);
  urls.push(url);
}
console.log(`FIGURE_REFERENCE_URLS=${urls.join(",")}`);
