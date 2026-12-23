"use client";

import { useRef, useState } from "react";
import { Form } from "@arco-design/web-react";
import { Search, Plus, RefreshCw, ArrowUpDown, HelpCircle, Copy } from "lucide-react";
import { toast } from "sonner";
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
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { INITIAL_KEYWORD_LIBRARIES, type KeywordLibrary } from "./legacy-data";
import { KeywordLibraryDrawers, type LibraryFormValues } from "./keyword-library-drawers";

const ITEMS_PER_PAGE = 10;

export function KeywordLibraryPanel({ embedded = false }: { embedded?: boolean }) {
  const [searchQuery, setSearchQuery] = useState("");
  const [keywordLibraries, setKeywordLibraries] =
    useState<KeywordLibrary[]>(INITIAL_KEYWORD_LIBRARIES);
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(ITEMS_PER_PAGE);
  const [createOpen, setCreateOpen] = useState(false);
  const [viewingLib, setViewingLib] = useState<KeywordLibrary | null>(null);
  const [form] = Form.useForm<LibraryFormValues>();
  const counterRef = useRef(11);

  const filteredLibraries = keywordLibraries.filter(
    (lib) =>
      lib.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      lib.libraryId.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const totalPages = Math.max(1, Math.ceil(filteredLibraries.length / itemsPerPage));
  const safePage = Math.min(currentPage, totalPages);
  const startIndex = (safePage - 1) * itemsPerPage;
  const paginatedLibraries = filteredLibraries.slice(startIndex, startIndex + itemsPerPage);

  const handleRefresh = () => {
    toast.success("刷新成功");
  };

  const handleCopyId = (id: string) => {
    navigator.clipboard.writeText(id);
    toast.success("已复制到剪贴板");
  };

  const handleExport = (id: string) => {
    toast.success(`导出词库: ${id}`);
  };

  const handleDelete = (lib: KeywordLibrary) => {
    setKeywordLibraries((prev) => prev.filter((item) => item.id !== lib.id));
    toast.success(`已删除：${lib.name}`);
  };

  const handleCreateLibrary = (values: LibraryFormValues) => {
    const seq = counterRef.current++;
    const words = values.keywords
      .split(/\r?\n/)
      .map((item) => item.trim())
      .filter(Boolean);
    const nextLib: KeywordLibrary = {
      id: `custom-lib-${seq}`,
      name: values.name.trim(),
      libraryId: `lib-custom-${String(seq).padStart(3, "0")}`,
      keywordCount: words.length,
      applicationStatus: "not_applied",
      type: values.type,
      creator: "雷艳艳",
      updateTime: "2026-12-23 09:40:00",
    };
    setKeywordLibraries((prev) => [nextLib, ...prev]);
    setCurrentPage(1);
    toast.success("创建成功");
  };

  const handlePageChange = (page: number) => {
    if (page >= 1 && page <= totalPages) {
      setCurrentPage(page);
    }
  };

  return (
    <div className="space-y-6">
      <div className="space-y-2">
        {!embedded ? <h1 className="text-2xl font-semibold">关键词库</h1> : null}
        <p className="text-sm text-muted-foreground">
          通过配置黑名单和白名单,实现对大模型输入输出的敏感词精准识别与过滤,既能拦截风险,又能豁免安全关键词
        </p>
      </div>

      <div className="flex items-center justify-between gap-4">
        <div className="relative w-80">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="请输入词库名称/ID搜索"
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
            aria-label="刷新关键词库列表"
            onClick={handleRefresh}
            className="h-9 w-9 rounded-full"
          >
            <RefreshCw className="h-4 w-4" />
          </Button>

          <Button
            className="bg-blue-600 hover:bg-blue-700"
            onClick={() => setCreateOpen(true)}
          >
            <Plus className="mr-2 h-4 w-4" />
            创建关键词库
          </Button>
        </div>
      </div>

      <div className="overflow-x-auto rounded-md border bg-white">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>词库名称</TableHead>
              <TableHead>词库ID</TableHead>
              <TableHead>关键词数量</TableHead>
              <TableHead>
                <div className="flex items-center gap-1">
                  应用状态
                  <Popover>
                    <PopoverTrigger asChild>
                      <button type="button" aria-label="查看应用状态说明" className="cursor-help">
                        <HelpCircle className="h-3.5 w-3.5 text-muted-foreground" />
                      </button>
                    </PopoverTrigger>
                    <PopoverContent className="w-64 p-2 text-xs">应用状态说明</PopoverContent>
                  </Popover>
                </div>
              </TableHead>
              <TableHead>
                <div className="flex items-center gap-1">
                  类型
                  <Popover>
                    <PopoverTrigger asChild>
                      <button type="button" aria-label="查看词库类型说明" className="cursor-help">
                        <HelpCircle className="h-3.5 w-3.5 text-muted-foreground" />
                      </button>
                    </PopoverTrigger>
                    <PopoverContent className="w-64 p-2 text-xs">类型说明</PopoverContent>
                  </Popover>
                </div>
              </TableHead>
              <TableHead>创建人</TableHead>
              <TableHead>
                <div className="flex items-center gap-2">
                  更新时间
                  <ArrowUpDown className="h-3.5 w-3.5 text-muted-foreground" />
                </div>
              </TableHead>
              <TableHead>操作</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {paginatedLibraries.length === 0 ? (
              <TableRow>
                <TableCell colSpan={8} className="py-8 text-center text-muted-foreground">
                  暂无数据
                </TableCell>
              </TableRow>
            ) : (
              paginatedLibraries.map((lib) => (
                <TableRow key={lib.id}>
                  <TableCell className="font-medium">{lib.name}</TableCell>
                  <TableCell>
                    <div className="flex items-center gap-2">
                      <span className="text-muted-foreground">{lib.libraryId}</span>
                      <button
                        type="button"
                        aria-label={`复制词库ID ${lib.libraryId}`}
                        onClick={() => handleCopyId(lib.libraryId)}
                        className="text-muted-foreground hover:text-foreground"
                      >
                        <Copy className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </TableCell>
                  <TableCell>{lib.keywordCount}</TableCell>
                  <TableCell>
                    <div className="flex items-center gap-2">
                      <div
                        className={`h-2 w-2 rounded-full ${
                          lib.applicationStatus === "applied" ? "bg-green-500" : "bg-gray-400"
                        }`}
                      />
                      <span className="text-sm">
                        {lib.applicationStatus === "applied" ? "已应用" : "未应用"}
                      </span>
                    </div>
                  </TableCell>
                  <TableCell>
                    <span
                      className={`inline-flex items-center rounded px-2 py-1 text-xs ${
                        lib.type === "whitelist"
                          ? "bg-green-50 text-green-700"
                          : "bg-red-50 text-red-700"
                      }`}
                    >
                      {lib.type === "whitelist" ? "白名单词库" : "黑名单词库"}
                    </span>
                  </TableCell>
                  <TableCell className="text-muted-foreground">{lib.creator}</TableCell>
                  <TableCell className="text-muted-foreground">{lib.updateTime}</TableCell>
                  <TableCell>
                    <div className="flex items-center gap-4">
                      <button
                        type="button"
                        onClick={() => setViewingLib(lib)}
                        className="text-sm text-blue-600 hover:text-blue-800"
                      >
                        详情
                      </button>
                      <button
                        type="button"
                        onClick={() => handleExport(lib.id)}
                        className="text-sm text-blue-600 hover:text-blue-800"
                      >
                        导出
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(lib)}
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

      {filteredLibraries.length > 0 ? (
        <div className="flex items-center justify-between">
          <div className="text-sm text-muted-foreground">共 {filteredLibraries.length} 条</div>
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

      <KeywordLibraryDrawers
        createOpen={createOpen}
        form={form}
        onSubmitCreate={handleCreateLibrary}
        onCloseCreate={() => setCreateOpen(false)}
        viewingLib={viewingLib}
        onCloseDetail={() => setViewingLib(null)}
      />
    </div>
  );
}
