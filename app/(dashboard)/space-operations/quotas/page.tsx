import { redirect } from "next/navigation";

/** 旧地址，配额搬到系统管理。 */
export default function Page() {
  redirect("/quotas");
}
