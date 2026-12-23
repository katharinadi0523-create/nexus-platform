"use client";

import { useEffect } from "react";
import { CURRENT_USER } from "@/lib/agentos/agent-store";
import { submitApproval, useReleaseState } from "@/lib/agentos/release-store";
import { approveImage, useEnvironmentState } from "@/lib/mock/agentos/environments";

/** 执行环境里新增的镜像检查完成后是“待审批”，在这里补上对应的准入申请。 */
export function useImageApprovals() {
  const { images } = useEnvironmentState();
  const { approvals } = useReleaseState();

  useEffect(() => {
    const submitted = new Set(approvals.flatMap(({ effect }) => (effect?.kind === "image" ? [effect.imageId] : [])));
    const image = images.find((item) => item.status === "pending" && !submitted.has(item.id));
    // 一次提交一个，提交后 approvals 变化会再进来
    if (!image) return;
    const approval = submitApproval({
      type: "access",
      title: `镜像准入 ${image.name} ${image.version}`,
      subject: image.name,
      applicant: CURRENT_USER,
      reason: "新增自定义镜像，用于执行环境。",
      fields: [
        { label: "镜像地址", value: image.address },
        { label: "包含软件", value: image.software },
        { label: "自动检查", value: "已通过" },
      ],
      effect: { kind: "image", imageId: image.id },
    });
    if (approval.status === "approved") approveImage(image.id, true, "");
  }, [images, approvals]);
}
