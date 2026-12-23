import { ListTableStatusDot, STATUS_DOT_COLOR } from "@/components/aiux/components/ListTableStatusDot";

export function KeyStatusDot({ enabled }: { enabled: boolean }) {
  return (
    <ListTableStatusDot
      color={enabled ? STATUS_DOT_COLOR.running : STATUS_DOT_COLOR.stopped}
      label={enabled ? "启用中" : "已停用"}
    />
  );
}
