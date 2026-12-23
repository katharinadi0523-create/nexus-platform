import { ApprovalDetailPage } from "@/components/agentos/approvals/approval-detail-page";

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <ApprovalDetailPage id={id} />;
}
