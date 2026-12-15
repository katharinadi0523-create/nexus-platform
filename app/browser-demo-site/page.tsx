import { BrowserDemoSite, type BrowserDemoSitePageId } from "@/components/claw-client/browser-demo-site";

export const metadata = { title: "Claw 使用指南" };

export default async function BrowserDemoSitePage({ searchParams }: { searchParams: Promise<{ page?: string }> }) {
  const params = await searchParams;
  const page: BrowserDemoSitePageId = params.page === "guide" || params.page === "faq" ? params.page : "home";
  return <BrowserDemoSite page={page} />;
}
