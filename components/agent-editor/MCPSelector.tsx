"use client";

import { useMemo, useState } from "react";
import {
  Search,
  Globe,
  FileText,
  BarChart3,
  Languages,
  Building,
  AlertTriangle,
  ChevronDown,
  ChevronUp,
  Package,
} from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";
import { ontologyActionsData, type OntologyAction } from "@/lib/mock/mock-mcp-actions";
import { Link2 } from "lucide-react";
import Link from "next/link";
import { EXTERNAL_SERVICE_CATALOG } from "@/lib/external-services-demo";
import { canUseCredential, useAuthorizationCredentialsDemo } from "@/lib/authorization-credentials-demo";
import { Select } from "@/components/ui/select";
import { Shield, UserRound } from "lucide-react";
import { toast } from "sonner";

export interface MCP {
  id: string;
  name: string;
  description: string;
  icon: React.ReactNode;
  serviceId?: string;
  credentialId?: string;
}

// 扩展 MCP 接口以支持本体行动
export interface MCPWithAction extends MCP {
  actionId?: string; // 如果是本体行动，记录 actionId
  objectType?: string; // 所属对象类型
}

interface MCPSelectorProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSelect: (mcps: MCP[]) => void;
  selectedMCPs?: MCP[];
  singleSelect?: boolean; // 新增：是否单选模式
}

// 本体行动选择状态
interface ActionSelectionState {
  [actionId: string]: boolean;
}

const presetMCPs: MCP[] = [
  {
    id: "mcp-1",
    name: "百度AI搜索",
    description: "通过百度AI搜索获取实时信息",
    icon: <Search className="w-5 h-5" />,
  },
  {
    id: "mcp-2",
    name: "智能写作",
    description: "提供智能写作辅助功能",
    icon: <FileText className="w-5 h-5" />,
  },
  {
    id: "mcp-3",
    name: "图表可视化",
    description: "生成各种类型的图表和数据可视化",
    icon: <BarChart3 className="w-5 h-5" />,
  },
  {
    id: "mcp-4",
    name: "语言检测",
    description: "检测文本的语言类型",
    icon: <Languages className="w-5 h-5" />,
  },
  {
    id: "mcp-5",
    name: "企业基本信息查询",
    description: "查询企业的基本信息",
    icon: <Building className="w-5 h-5" />,
  },
  {
    id: "mcp-6",
    name: "企业风险查询",
    description: "查询企业的风险信息",
    icon: <AlertTriangle className="w-5 h-5" />,
  },
];

const myMCPs: MCP[] = [
  {
    id: "my-mcp-1",
    name: "自定义MCP",
    description: "用户自定义的MCP服务",
    icon: <Globe className="w-5 h-5" />,
  },
];

export function MCPSelector({
  open,
  onOpenChange,
  onSelect,
  selectedMCPs = [],
  singleSelect = false,
}: MCPSelectorProps) {
  const { credentials } = useAuthorizationCredentialsDemo();
  const [activeTab, setActiveTab] = useState<"preset" | "my" | "ontology" | "enterprise">("ontology");
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedIds, setSelectedIds] = useState<string[]>(
    selectedMCPs.map((m) => m.id)
  );
  const [selectedCredentialIds, setSelectedCredentialIds] = useState<Record<string, string>>(
    Object.fromEntries(selectedMCPs.filter((m) => m.serviceId && m.credentialId).map((m) => [m.serviceId!, m.credentialId!]))
  );
  const [selectedCredentialScopes, setSelectedCredentialScopes] = useState<Record<string, "personal" | "workspace">>(
    Object.fromEntries(selectedMCPs.filter((m) => m.serviceId && m.credentialId).map((m) => [m.serviceId!, credentials.find((credential) => credential.id === m.credentialId)?.scope ?? "personal"]))
  );
  // 本体行动选择状态
  const [selectedActions, setSelectedActions] = useState<ActionSelectionState>(() => {
    const selectedIdSet = new Set(selectedMCPs.map((m) => m.id));
    const initialSelectedActions: ActionSelectionState = {};
    ontologyActionsData.forEach((group) => {
      group.actions.forEach((action) => {
        if (selectedIdSet.has(action.id)) {
          initialSelectedActions[action.id] = true;
        }
      });
    });
    return initialSelectedActions;
  });
  // 展开的对象类型
  const [expandedObjectTypes, setExpandedObjectTypes] = useState<Set<string>>(
    new Set(["TransitEvent"]) // 默认展开第一个
  );

  const workspaceExternalMCPs: MCP[] = EXTERNAL_SERVICE_CATALOG.map((service) => ({
    id: `external-${service.id}`, serviceId: service.id, name: service.name,
    description: service.description, icon: <Link2 className="h-5 w-5" />,
  }));
  const currentMCPs = activeTab === "preset" ? presetMCPs : activeTab === "enterprise" ? workspaceExternalMCPs : myMCPs;

  const filteredMCPs = currentMCPs.filter((mcp) =>
    mcp.name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  // 过滤本体行动数据
  const filteredOntologyActions = useMemo(() => {
    if (!searchQuery) return ontologyActionsData;
    const query = searchQuery.toLowerCase();
    return ontologyActionsData
      .map((group) => ({
        ...group,
        actions: group.actions.filter(
          (action) =>
            action.name.toLowerCase().includes(query) ||
            action.description.toLowerCase().includes(query) ||
            group.objectTypeName.toLowerCase().includes(query)
        ),
      }))
      .filter((group) => group.actions.length > 0);
  }, [searchQuery]);

  const toggleSelection = (mcpId: string) => {
    if (singleSelect) {
      // 单选模式：直接替换
      setSelectedIds([mcpId]);
    } else {
      // 多选模式：切换选择
      setSelectedIds((prev) =>
        prev.includes(mcpId)
          ? prev.filter((id) => id !== mcpId)
          : [...prev, mcpId]
      );
    }
  };

  // 切换本体行动选择
  const toggleActionSelection = (actionId: string) => {
    if (singleSelect) {
      // 单选模式：只保留当前选择的
      setSelectedActions({ [actionId]: !selectedActions[actionId] });
    } else {
      // 多选模式：切换选择
      setSelectedActions((prev) => ({
        ...prev,
        [actionId]: !prev[actionId],
      }));
    }
  };

  // 切换对象类型展开/折叠
  const toggleObjectTypeExpanded = (objectType: string) => {
    setExpandedObjectTypes((prev) => {
      const next = new Set(prev);
      if (next.has(objectType)) {
        next.delete(objectType);
      } else {
        next.add(objectType);
      }
      return next;
    });
  };

  // 批量选择/取消选择对象类型下的所有行动
  const toggleObjectTypeActions = (objectType: string, actions: OntologyAction[]) => {
    if (singleSelect) {
      // 单选模式：不支持批量选择
      return;
    }
    const allSelected = actions.every((action) => selectedActions[action.id]);
    setSelectedActions((prev) => {
      const next = { ...prev };
      actions.forEach((action) => {
        next[action.id] = !allSelected;
      });
      return next;
    });
  };

  // 检查对象类型下的所有行动是否都被选中
  const isObjectTypeAllSelected = (actions: OntologyAction[]): boolean => {
    if (actions.length === 0) return false;
    return actions.every((action) => selectedActions[action.id]);
  };

  // 检查对象类型下的部分行动是否被选中
  const isObjectTypePartiallySelected = (actions: OntologyAction[]): boolean => {
    const selectedCount = actions.filter((action) => selectedActions[action.id]).length;
    return selectedCount > 0 && selectedCount < actions.length;
  };

  const handleConfirm = () => {
    if (activeTab === "ontology") {
      // 将选中的本体行动转换为 MCP 格式
      const selectedActionIds = Object.keys(selectedActions).filter(
        (id) => selectedActions[id]
      );
      const allActions = ontologyActionsData.flatMap((group) => group.actions);
      const selectedActionMCPs: MCP[] = allActions
        .filter((action) => selectedActionIds.includes(action.id))
        .map((action) => ({
          id: action.id,
          name: action.name,
          description: action.description,
          icon: <Package className="w-5 h-5 text-green-600" />,
        }));
      onSelect(selectedActionMCPs);
    } else {
      const allMCPs = [...presetMCPs, ...myMCPs, ...workspaceExternalMCPs];
      const selected = allMCPs.filter((m) => selectedIds.includes(m.id)).map((m) => {
        if (!m.serviceId) return m;
        const available = credentials.filter((credential) => credential.mcpId === m.serviceId && canUseCredential(credential));
        const preferredScope = selectedCredentialScopes[m.serviceId] ?? available[0]?.scope;
        const credentialId = available.find((credential) => credential.id === selectedCredentialIds[m.serviceId])?.id
          ?? available.find((credential) => credential.scope === preferredScope)?.id;
        return { ...m, credentialId };
      });
      const missingCredential = selected.find((m) => m.serviceId && !m.credentialId);
      if (missingCredential) { toast.error(`请为「${missingCredential.name}」选择授权来源`); return; }
      onSelect(selected);
    }
    onOpenChange(false);
    setSearchQuery("");
  };

  // 计算总选中数量
  const totalSelectedCount = useMemo(() => {
    if (activeTab === "ontology") {
      return Object.values(selectedActions).filter(Boolean).length;
    }
    return selectedIds.length;
  }, [activeTab, selectedActions, selectedIds]);

  return (
    <Dialog open={open} onOpenChange={(nextOpen) => {
      if (nextOpen) {
        setSelectedIds(selectedMCPs.map((mcp) => mcp.id));
        setSelectedCredentialIds(Object.fromEntries(selectedMCPs.filter((mcp) => mcp.serviceId && mcp.credentialId).map((mcp) => [mcp.serviceId!, mcp.credentialId!])));
        setSelectedCredentialScopes(Object.fromEntries(selectedMCPs.filter((mcp) => mcp.serviceId && mcp.credentialId).map((mcp) => [mcp.serviceId!, credentials.find((credential) => credential.id === mcp.credentialId)?.scope ?? "personal"])));
      }
      onOpenChange(nextOpen);
    }}>
      <DialogContent className="max-w-2xl max-h-[90vh] flex flex-col">
        <DialogHeader>
          <DialogTitle className="text-left">选择MCP</DialogTitle>
        </DialogHeader>

        <div className="flex-1 flex flex-col overflow-hidden">
          {/* Search */}
          <div className="relative mb-4">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <Input
              placeholder={
                activeTab === "ontology"
                  ? "搜索对象类型或行动名称"
                : "搜索MCP名称"
              }
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-9"
            />
          </div>

          {/* Tabs */}
          <Tabs
            value={activeTab}
            onValueChange={(v) => {
              setActiveTab(v as "preset" | "my" | "ontology" | "enterprise");
              setSearchQuery("");
            }}
            className="w-full flex-1 flex flex-col min-h-0"
          >
            <TabsList className="grid w-full grid-cols-4 shrink-0">
              <TabsTrigger value="preset">预置组件</TabsTrigger>
              <TabsTrigger value="my">我的组件</TabsTrigger>
              <TabsTrigger value="enterprise">第三方 MCP</TabsTrigger>
              <TabsTrigger value="ontology">本体·行动</TabsTrigger>
            </TabsList>

            {/* MCP List - Preset & Custom */}
            <TabsContent
              value={activeTab}
              className="mt-4 flex-1 overflow-y-auto min-h-0"
            >
              {activeTab !== "ontology" && (
                <div className="space-y-2">
                  {filteredMCPs.length === 0 ? (
                    <div className="p-8 text-center text-slate-500">
                      {activeTab === "enterprise" ? <><div>没有匹配的第三方 MCP</div><Link href="/mcp-management" className="mt-2 inline-block font-medium text-blue-600 hover:text-blue-700">管理授权</Link></> : "暂无MCP"}
                    </div>
                  ) : (
                    filteredMCPs.map((mcp) => {
                      const isSelected = selectedIds.includes(mcp.id);
                      const availableCredentials = mcp.serviceId ? credentials.filter((credential) => credential.mcpId === mcp.serviceId && canUseCredential(credential)) : [];
                      const rememberedSource = mcp.serviceId ? selectedCredentialScopes[mcp.serviceId] : undefined;
                      const source = (rememberedSource && availableCredentials.some((credential) => credential.scope === rememberedSource)
                        ? rememberedSource
                        : availableCredentials[0]?.scope ?? "personal");
                      return (
                        <div key={mcp.id} className={cn("rounded-lg border-2 transition-colors", isSelected ? "border-blue-600 bg-blue-50" : "border-slate-200 hover:border-slate-300")}>
                        <button onClick={() => toggleSelection(mcp.id)} className="w-full flex items-center gap-3 p-3 text-left">
                          <div className="w-10 h-10 rounded-lg bg-green-100 flex items-center justify-center shrink-0 text-green-600">
                            {mcp.icon}
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="font-medium text-slate-900">
                              {mcp.name}
                            </div>
                            <div className="text-sm text-slate-500 mt-0.5">
                              {mcp.description}
                            </div>
                          </div>
                          {isSelected && (
                            <div className="w-5 h-5 rounded-full bg-blue-600 flex items-center justify-center shrink-0">
                              <span className="text-white text-xs">✓</span>
                            </div>
                          )}
                        </button>
                        {isSelected && mcp.serviceId && <div className="px-3 pb-3 pl-16">
                          {availableCredentials.length ? <div className="max-w-sm"><label className="block text-xs font-medium text-slate-600">授权来源</label><Select value={source} onValueChange={(value) => { const next = value as "personal" | "workspace"; const nextCredential = availableCredentials.find((credential) => credential.scope === next); setSelectedCredentialScopes((current) => ({ ...current, [mcp.serviceId!]: next })); setSelectedCredentialIds((current) => ({ ...current, [mcp.serviceId!]: nextCredential?.id ?? "" })); }} options={[{ value: "personal", label: "我的授权", icon: <UserRound className="size-4 text-slate-500"/>, disabled: !availableCredentials.some((credential) => credential.scope === "personal") }, { value: "workspace", label: "企业共享授权", icon: <Shield className="size-4 text-slate-500"/>, disabled: !availableCredentials.some((credential) => credential.scope === "workspace") }]} className="mt-1.5 h-9 bg-white" ariaLabel="选择本次调用的授权来源"/><p className="mt-2 text-xs leading-5 text-slate-500">选择本次调用使用的授权来源。授权由个人或 workspace 管理员配置；企业共享授权仅对有权限的成员开放。保存后，调试和后续运行均沿用此来源。</p></div> : <div className="flex items-center justify-between rounded-md bg-amber-50 px-3 py-2 text-xs text-amber-800"><span>暂无可用授权，请先在「我的授权」配置 MCP 接入信息。</span><Link href="/mcp-management" className="shrink-0 font-medium text-blue-700">前往配置</Link></div>}
                        </div>}
                        </div>
                      );
                    })
                  )}
                </div>
              )}

              {/* Ontology Actions Tab Content */}
              {activeTab === "ontology" && (
                <div className="space-y-2">
                  {filteredOntologyActions.length === 0 ? (
                    <div className="p-8 text-center text-slate-500">
                      暂无本体行动
                    </div>
                  ) : (
                    filteredOntologyActions.map((group) => {
                      const isExpanded = expandedObjectTypes.has(group.objectType);
                      const isAllSelected = isObjectTypeAllSelected(group.actions);
                      const isPartiallySelected = isObjectTypePartiallySelected(group.actions);

                      return (
                        <div
                          key={group.objectType}
                          className="border border-slate-200 rounded-lg overflow-hidden"
                        >
                          {/* Header - Collapsible */}
                          <div className="w-full flex items-center gap-3 p-4 hover:bg-slate-50 transition-colors">
                            <div className="relative">
                              <Checkbox
                                checked={isAllSelected}
                                onCheckedChange={() =>
                                  toggleObjectTypeActions(group.objectType, group.actions)
                                }
                              />
                              {/* 部分选中状态的视觉指示器 */}
                              {isPartiallySelected && !isAllSelected && (
                                <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                                  <div className="w-2 h-0.5 bg-blue-600 rounded" />
                                </div>
                              )}
                            </div>
                            <button
                              type="button"
                              onClick={() => toggleObjectTypeExpanded(group.objectType)}
                              className="flex-1 flex items-center gap-3 text-left"
                            >
                              <Package className="w-5 h-5 text-green-600 shrink-0" />
                              <div className="flex-1 min-w-0">
                                <div className="font-medium text-slate-900">
                                  {group.objectTypeName}
                                </div>
                                <div className="text-sm text-slate-500 mt-0.5">
                                  {group.description}
                                </div>
                              </div>
                              {isExpanded ? (
                                <ChevronUp className="w-5 h-5 text-slate-400 shrink-0" />
                              ) : (
                                <ChevronDown className="w-5 h-5 text-slate-400 shrink-0" />
                              )}
                            </button>
                          </div>

                          {/* Content - Actions List */}
                          {isExpanded && (
                            <div className="border-t border-slate-200 bg-slate-50">
                              <div className="p-3 space-y-2">
                                {group.actions.map((action) => {
                                  const isActionSelected = selectedActions[action.id] || false;
                                  return (
                                    <div
                                      key={action.id}
                                      className="flex items-start gap-3 p-3 rounded-lg bg-white border border-slate-200 hover:border-slate-300 transition-colors"
                                    >
                                      <Checkbox
                                        id={action.id}
                                        checked={isActionSelected}
                                        onCheckedChange={() =>
                                          toggleActionSelection(action.id)
                                        }
                                        className="mt-0.5"
                                      />
                                      <Label
                                        htmlFor={action.id}
                                        className="flex-1 cursor-pointer"
                                      >
                                        <div className="font-medium text-slate-900">
                                          {action.name}
                                        </div>
                                        <div className="text-sm text-slate-500 mt-0.5">
                                          {action.description}
                                        </div>
                                      </Label>
                                    </div>
                                  );
                                })}
                              </div>
                            </div>
                          )}
                        </div>
                      );
                    })
                  )}
                </div>
              )}
            </TabsContent>
          </Tabs>

          {/* Footer Actions */}
          <div className="flex items-center justify-end gap-3 pt-4 mt-4 border-t border-slate-200">
            <button
              onClick={() => onOpenChange(false)}
              className="px-4 py-2 text-sm text-slate-700 border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors"
            >
              取消
            </button>
            <button
              onClick={handleConfirm}
              className="px-4 py-2 text-sm text-white bg-blue-600 rounded-lg hover:bg-blue-700 transition-colors"
            >
              {singleSelect ? "确认" : `添加 (${totalSelectedCount})`}
            </button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
