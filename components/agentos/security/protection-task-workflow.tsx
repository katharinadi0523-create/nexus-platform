"use client";

import { Eye, Plus, Settings, Shield } from "lucide-react";

export function ProtectionTaskWorkflow() {
  return (
    <div className="rounded-lg border border-slate-200 bg-white p-6">
      <div className="flex items-center gap-8">
        <div className="flex flex-1 items-start gap-4">
          <div className="relative">
            <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-purple-100">
              <Shield className="h-6 w-6 text-purple-600" />
            </div>
            <div className="absolute -right-2 top-1/2 flex h-6 w-6 -translate-y-1/2 items-center justify-center rounded-full border-2 border-purple-100 bg-white">
              <Plus className="h-3 w-3 text-purple-600" />
            </div>
          </div>
          <div className="flex-1">
            <h3 className="mb-1 font-medium">创建关键词库</h3>
            <p className="text-sm text-muted-foreground">
              通过配置黑名单词库和白名单词库,以规则实现对大模型输入输出的风险信息匹配,去创建 &gt;
            </p>
          </div>
        </div>

        <div className="text-muted-foreground">→</div>

        <div className="flex flex-1 items-start gap-4">
          <div className="relative">
            <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-purple-100">
              <Shield className="h-6 w-6 text-purple-600" />
            </div>
            <div className="absolute -right-2 top-1/2 flex h-6 w-6 -translate-y-1/2 items-center justify-center rounded-full border-2 border-purple-100 bg-white">
              <Settings className="h-3 w-3 text-purple-600" />
            </div>
          </div>
          <div className="flex-1">
            <h3 className="mb-1 font-medium">创建防护任务</h3>
            <p className="text-sm text-muted-foreground">
              通过策略智能识别内容合规、敏感信息、提示词攻击等风险,结合词库进行规则干预,支持多种处置动作,实现大模型服务的全链路安全防护。
            </p>
          </div>
        </div>

        <div className="text-muted-foreground">→</div>

        <div className="flex flex-1 items-start gap-4">
          <div className="relative">
            <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-purple-100">
              <Shield className="h-6 w-6 text-purple-600" />
            </div>
            <div className="absolute -right-2 top-1/2 flex h-6 w-6 -translate-y-1/2 items-center justify-center rounded-full border-2 border-purple-100 bg-white">
              <Eye className="h-3 w-3 text-purple-600" />
            </div>
          </div>
          <div className="flex-1">
            <h3 className="mb-1 font-medium">查看防护日志</h3>
            <p className="text-sm text-muted-foreground">
              防护过程中,可以在任务详情查看防护日志和任务详情等内容
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
