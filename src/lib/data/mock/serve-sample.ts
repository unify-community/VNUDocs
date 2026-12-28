import { readFile } from "node:fs/promises";
import path from "node:path";

const files = new Map([
  ["tai-lieu-mau.pdf", "application/pdf"],
  ["tai-lieu-mau.md", "text/markdown; charset=utf-8"],
  ["tai-lieu-mau.cpp", "text/plain; charset=utf-8"],
]);

export async function serveSample(file: string) {
  const type = files.get(file);
  if (!type) return new Response(null, { status: 404 });
  const bytes = await readFile(
    path.join(process.cwd(), "src/lib/data/mock/files", file),
  );
  return new Response(new Uint8Array(bytes), {
    headers: { "Content-Type": type, "Cache-Control": "no-store" },
  });
}
