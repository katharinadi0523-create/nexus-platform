import { redirect } from "next/navigation";

/** 旧地址，审批搬到系统管理。 */
export default function Page() {
  redirect("/approvals");
}
