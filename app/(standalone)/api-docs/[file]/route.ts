import { buildDocMarkdown } from "@/lib/api-docs/llms";

/** 每页的纯 Markdown 版本：/api-docs/<docId>.md */
export async function GET(_request: Request, { params }: { params: Promise<{ file: string }> }) {
  const { file } = await params;
  const id = decodeURIComponent(file).replace(/\.md$/, "");
  const body = file.endsWith(".md") ? buildDocMarkdown(id) : null;
  if (!body) {
    return new Response("Not found\n", { status: 404, headers: { "Content-Type": "text/plain; charset=utf-8" } });
  }
  return new Response(body, { headers: { "Content-Type": "text/markdown; charset=utf-8" } });
}
