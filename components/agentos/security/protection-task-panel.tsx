"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { Form, Input as ArcoInput, Select as ArcoSelect } from "@arco-design/web-react";
import { Search, Plus, RefreshCw, ArrowUpDown, Shield, Copy } from "lucide-react";
import { toast } from "sonner";
import { FormDrawer } from "@/components/agentos/shared/form-drawer";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Switch } from "@/components/ui/switch";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { INITIAL_PROTECTION_TASKS, type ProtectionTask } from "./legacy-data";
import { ProtectionTaskWorkflow } from "./protection-task-workflow";

const ITEMS_PER_PAGE = 10;

interface TaskFormValues {
  name: string;
  categories: ("policy" | "lexicon")[];
}

export function ProtectionTaskPanel({ embedded = false }: { embedded?: boolean }) {
  const [searchQuery, setSearchQuery] = useState("");
  const [protectionTasks, setProtectionTasks] = useState<ProtectionTask[]>(INITIAL_PROTECTION_TASKS);
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(ITEMS_PER_PAGE);
  const [showWorkflow, setShowWorkflow] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<ProtectionTask | null>(null);
  const [form] = Form.useForm<TaskFormValues>();
  const counterRef = useRef(12);

  const filteredTasks = protectionTasks.filter((task) =>
    task.name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const totalPages = Math.max(1, Math.ceil(filteredTasks.length / itemsPerPage));
  const safePage = Math.min(currentPage, totalPages);
  const startIndex = (safePage - 1) * itemsPerPage;
  const paginatedTasks = filteredTasks.slice(startIndex, startIndex + itemsPerPage);

  const handleRefresh = () => {
    toast.success("刷新成功");
  };

  const handleCopyId = (id: string) => {
    navigator.clipboard.writeText(id);
    toast.success("已复制到剪贴板");
  };

  const handleToggleEnable = (taskId: string) => {
    setProtectionTasks((tasks) =>
      tasks.map((task) =>
        task.id === taskId
          ? {
              ...task,
              enableStatus: !task.enableStatus,
              status: task.enableStatus ? "disabled" : "enabled",
            }
          : task
      )
    );
    toast.success("状态已更新");
  };

  const openCreateDrawer = () => {
    setEditingTask(null);
    setDrawerOpen(true);
  };

  const openEditDrawer = (task: ProtectionTask) => {
    setEditingTask(task);
    setDrawerOpen(true);
  };

  const handleSubmitTask = (values: TaskFormValues) => {
    if (editingTask) {
      setProtectionTasks((prev) =>
        prev.map((item) =>
          item.id === editingTask.id
            ? {
                ...item,
                name: values.name.trim(),
                protectionCategories: values.categories,
                updateTime: "2026-12-23 09:40:00",
              }
            : item
        )
      );
      toast.success("保存成功");
      return;
    }

    const seq = counterRef.current++;
    const nextTask: ProtectionTask = {
      id: `custom-${seq}`,
      name: values.name.trim(),
      taskId: `task-custom-${String(seq).padStart(3, "0")}`,
      status: "enabled",
      protectedObjectCount: 1,
      protectionCategories: values.categories,
      creator: "邸若楠",
      updateTime: "2026-12-23 09:40:00",
      enableStatus: true,
    };
    setProtectionTasks((prev) => [nextTask, ...prev]);
    setCurrentPage(1);
    toast.success("创建成功");
  };

  const handleDelete = (task: ProtectionTask) => {
    setProtectionTasks((prev) => prev.filter((item) => item.id !== task.id));
    toast.success(`已删除：${task.name}`);
  };

  const handlePageChange = (page: number) => {
    if (page >= 1 && page <= totalPages) {
      setCurrentPage(page);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between gap-4">
        <div className="space-y-2">
          {!embedded ? <h1 className="text-2xl font-semibold">防护任务</h1> : null}
          <p className="text-sm text-muted-foreground">
            配置大模型安全检测任务,在模型服务使用过程中实时识别风险,并执行相应的防护动作。
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowWorkflow(!showWorkflow)}
          className="shrink-0 text-sm text-blue-600 hover:text-blue-800"
        >
          使用流程 {showWorkflow ? "⌄" : "^"}
        </button>
      </div>

      {showWorkflow ? <ProtectionTaskWorkflow /> : null}

      <div className="flex items-center justify-between gap-4">
        <div className="relative w-80">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="请输入任务名称搜索"
            value={searchQuery}
            onChange={(e) => {
              setSearchQuery(e.target.value);
              setCurrentPage(1);
            }}
            className="pl-9"
          />
        </div>

        <div className="flex items-center gap-2">
          <Button
            variant="ghost"
            size="icon"
            aria-label="刷新防护任务列表"
            onClick={handleRefresh}
            className="h-9 w-9 rounded-full"
          >
            <RefreshCw className="h-4 w-4" />
          </Button>

          <Button className="bg-blue-600 hover:bg-blue-700" onClick={openCreateDrawer}>
            <Plus className="mr-2 h-4 w-4" />
            创建防护任务
          </Button>
        </div>
      </div>

      <div className="overflow-x-auto rounded-md border bg-white">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>任务名称</TableHead>
              <TableHead>任务ID</TableHead>
              <TableHead>
                <div className="flex items-center gap-2">
                  状态
                  <ArrowUpDown className="h-3.5 w-3.5 text-muted-foreground" />
                </div>
              </TableHead>
              <TableHead>防护对象数</TableHead>
              <TableHead>
                <div className="flex items-center gap-2">
                  防护类别
                  <ArrowUpDown className="h-3.5 w-3.5 text-muted-foreground" />
                </div>
              </TableHead>
              <TableHead>创建人</TableHead>
              <TableHead>
                <div className="flex items-center gap-2">
                  更新时间
                  <ArrowUpDown className="h-3.5 w-3.5 text-muted-foreground" />
                </div>
              </TableHead>
              <TableHead>启停状态</TableHead>
              <TableHead>操作</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {paginatedTasks.length === 0 ? (
              <TableRow>
                <TableCell colSpan={9} className="py-8 text-center text-muted-foreground">
                  暂无数据
                </TableCell>
              </TableRow>
            ) : (
              paginatedTasks.map((task) => (
                <TableRow key={task.id}>
                  <TableCell>
                    <div className="flex items-center gap-2">
                      <Shield className="h-4 w-4 text-green-600" />
                      <span className="font-medium">{task.name}</span>
                    </div>
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center gap-2">
                      <span className="text-muted-foreground">{task.taskId}</span>
                      <button
                        type="button"
                        aria-label={`复制任务ID ${task.taskId}`}
                        onClick={() => handleCopyId(task.taskId)}
                        className="text-muted-foreground hover:text-foreground"
                      >
                        <Copy className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center gap-2">
                      <div
                        className={`h-2 w-2 rounded-full ${
                          task.status === "enabled" ? "bg-green-500" : "bg-gray-400"
                        }`}
                      />
                      <span className="text-sm">
                        {task.status === "enabled" ? "已启用" : "已停用"}
                      </span>
                    </div>
                  </TableCell>
                  <TableCell>{task.protectedObjectCount}个</TableCell>
                  <TableCell>
                    <div className="flex flex-wrap items-center gap-2">
                      {task.protectionCategories.map((category, idx) => (
                        <span
                          key={idx}
                          className="inline-flex items-center gap-1 rounded bg-green-50 px-2 py-1 text-xs text-green-700"
                        >
                          {category === "policy" ? "策略防护" : "词库防护"}
                          <Popover>
                            <PopoverTrigger asChild>
                              <button
                                type="button"
                                aria-label={category === "policy" ? "查看策略防护说明" : "查看词库防护说明"}
                                className="cursor-help"
                              >
                                <svg className="h-3 w-3" fill="currentColor" viewBox="0 0 20 20">
                                  <path
                                    fillRule="evenodd"
                                    d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z"
                                    clipRule="evenodd"
                                  />
                                </svg>
                              </button>
                            </PopoverTrigger>
                            <PopoverContent className="w-64 p-2 text-xs">
                              {category === "policy" ? "策略防护说明" : "词库防护说明"}
                            </PopoverContent>
                          </Popover>
                        </span>
                      ))}
                    </div>
                  </TableCell>
                  <TableCell className="text-muted-foreground">{task.creator}</TableCell>
                  <TableCell className="text-muted-foreground">{task.updateTime}</TableCell>
                  <TableCell>
                    <div className="flex items-center gap-2">
                      <Switch
                        checked={task.enableStatus}
                        onCheckedChange={() => handleToggleEnable(task.id)}
                      />
                      <span className="text-sm text-muted-foreground">
                        {task.enableStatus ? "启用" : "停用"}
                      </span>
                    </div>
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center gap-4">
                      <Link
                        href={`/security/protection-task/${task.id}`}
                        className="text-sm text-blue-600 hover:text-blue-800"
                      >
                        详情
                      </Link>
                      <button
                        type="button"
                        onClick={() => openEditDrawer(task)}
                        className="text-sm text-blue-600 hover:text-blue-800"
                      >
                        编辑
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(task)}
                        className="text-sm text-blue-600 hover:text-blue-800"
                      >
                        删除
                      </button>
                    </div>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>

      {filteredTasks.length > 0 ? (
        <div className="flex items-center justify-between">
          <div className="text-sm text-muted-foreground">共 {filteredTasks.length} 条</div>
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="icon"
                aria-label="上一页"
                className="h-8 w-8"
                onClick={() => handlePageChange(safePage - 1)}
                disabled={safePage === 1}
              >
                <span>‹</span>
              </Button>
              <Button variant="default" size="sm" className="h-8 w-8">
                {safePage}
              </Button>
              <Button
                variant="outline"
                size="icon"
                aria-label="下一页"
                className="h-8 w-8"
                onClick={() => handlePageChange(safePage + 1)}
                disabled={safePage === totalPages}
              >
                <span>›</span>
              </Button>
            </div>

            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="outline" size="sm" className="h-8">
                  {itemsPerPage}条/页
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuItem onClick={() => setItemsPerPage(10)}>10条/页</DropdownMenuItem>
                <DropdownMenuItem onClick={() => setItemsPerPage(20)}>20条/页</DropdownMenuItem>
                <DropdownMenuItem onClick={() => setItemsPerPage(50)}>50条/页</DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>
      ) : null}

      <FormDrawer<TaskFormValues>
        title={editingTask ? "编辑防护任务" : "创建防护任务"}
        visible={drawerOpen}
        form={form}
        initialValues={{
          name: editingTask?.name ?? "",
          categories: editingTask?.protectionCategories ?? ["policy"],
        }}
        onSubmit={handleSubmitTask}
        onClose={() => setDrawerOpen(false)}
      >
        <Form.Item
          label="任务名称"
          field="name"
          rules={[{ required: true, message: "请输入任务名称" }]}
        >
          <ArcoInput placeholder="请输入防护任务名称" allowClear />
        </Form.Item>
        <Form.Item
          label="防护类别"
          field="categories"
          rules={[{ required: true, message: "请选择防护类别" }]}
        >
          <ArcoSelect mode="multiple" placeholder="请选择防护类别">
            <ArcoSelect.Option value="policy">策略防护</ArcoSelect.Option>
            <ArcoSelect.Option value="lexicon">词库防护</ArcoSelect.Option>
          </ArcoSelect>
        </Form.Item>
      </FormDrawer>
    </div>
  );
}
