import { globalMessage } from "@/components/aiux/patterns/globalMessage";

export async function copyAgentLink(href: string) {
  try {
    await navigator.clipboard.writeText(new URL(href, window.location.origin).href);
    globalMessage.ok("复制");
  } catch {
    globalMessage.fail("复制");
  }
}
