import { redirect } from "next/navigation";

/** 旧地址，标签管理并入知识库。 */
export default function Page() {
  redirect("/knowledge-base?tab=tags");
}
