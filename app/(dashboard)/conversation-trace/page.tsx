import { redirect } from "next/navigation";

// Keep earlier preview links pointing to the actual multi-agent workbench.
export default function LegacyTracePreview() {
  redirect("/multi-agent/create?id=multi-agent-intel-fusion&debug=1");
}
