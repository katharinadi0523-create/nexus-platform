import { redirect } from "next/navigation";

/** 旧地址，凭证管理并入安全策略。 */
export default function Page() {
  redirect("/security?tab=credentials");
}
