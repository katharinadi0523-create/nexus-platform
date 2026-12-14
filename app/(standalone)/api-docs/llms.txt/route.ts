import { buildLlmsIndex } from "@/lib/api-docs/llms";

export function GET(request: Request) {
  return new Response(buildLlmsIndex(new URL(request.url).origin), {
    headers: { "Content-Type": "text/plain; charset=utf-8" },
  });
}
