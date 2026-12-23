import { TermBankDetailPage } from "@/components/agentos/term-bank/term-bank-detail-page";

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <TermBankDetailPage id={id} />;
}
