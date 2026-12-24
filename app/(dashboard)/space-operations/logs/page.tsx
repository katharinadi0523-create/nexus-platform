import { redirect } from "next/navigation";

/** 旧地址，日志搬到审计管理。 */
export default function Page() {
  redirect("/audit-logs");
}
