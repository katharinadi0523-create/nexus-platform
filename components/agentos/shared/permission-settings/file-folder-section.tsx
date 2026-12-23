"use client";

import { useMemo, useRef, useState } from "react";
import { Button, Input, Select, Tag, Tooltip } from "@arco-design/web-react";
import {
  IconArrowDown,
  IconArrowUp,
  IconDelete,
  IconPlus,
} from "@arco-design/web-react/icon";
import {
  FILE_OPERATIONS,
  normalizeFolderPath,
  PERMISSION_ACTIONS,
  validateFolderPath,
  type FileFolderRule,
  type FileOperation,
  type PermissionAction,
} from "@/lib/agentos/permission-rules";
import { ActionSelector } from "./action-selector";

export interface FileFolderSectionProps {
  folders: FileFolderRule[];
  inheritedFolders?: FileFolderRule[];
  readOnly?: boolean;
  disabled?: boolean;
  onChange: (nextFolders: FileFolderRule[]) => void;
}

export function FileFolderSection({
  folders,
  inheritedFolders = [],
  readOnly = false,
  disabled = false,
  onChange,
}: FileFolderSectionProps) {
  const locked = readOnly || disabled;
  const counterRef = useRef(1);

  const [newPath, setNewPath] = useState("");
  const [newRead, setNewRead] = useState<PermissionAction>("allow");
  const [newWrite, setNewWrite] = useState<PermissionAction>("ask");
  const [newDelete, setNewDelete] = useState<PermissionAction>("deny");
  const [pathError, setPathError] = useState<string | null>(null);

  const inheritedMap = useMemo(() => {
    const map = new Map<string, FileFolderRule>();
    for (const folder of inheritedFolders) {
      map.set(normalizeFolderPath(folder.path), folder);
    }
    return map;
  }, [inheritedFolders]);

  const displayedFolders = useMemo(() => {
    const existingKeys = new Set(folders.map((item) => normalizeFolderPath(item.path)));
    const extraInherited: FileFolderRule[] = [];
    for (const [key, item] of inheritedMap.entries()) {
      if (!existingKeys.has(key)) {
        extraInherited.push(item);
      }
    }
    return [...extraInherited, ...folders];
  }, [folders, inheritedMap]);

  const handleAddFolder = () => {
    const err = validateFolderPath(
      newPath,
      displayedFolders.map((item) => item.path)
    );
    if (err) {
      setPathError(err);
      return;
    }
    const id = `folder-custom-${counterRef.current++}`;
    onChange([
      ...displayedFolders,
      {
        id,
        path: normalizeFolderPath(newPath),
        read: newRead,
        write: newWrite,
        delete: newDelete,
      },
    ]);
    setNewPath("");
    setNewRead("allow");
    setNewWrite("ask");
    setNewDelete("deny");
    setPathError(null);
  };

  const handleActionChange = (folder: FileFolderRule, op: FileOperation, nextAction: PermissionAction) => {
    const targetPath = normalizeFolderPath(folder.path);
    onChange(
      displayedFolders.map((item) =>
        normalizeFolderPath(item.path) === targetPath ? { ...item, [op]: nextAction } : item
      )
    );
  };

  const handleMove = (index: number, direction: -1 | 1) => {
    const targetIndex = index + direction;
    if (targetIndex < 0 || targetIndex >= displayedFolders.length) return;
    const next = [...displayedFolders];
    const current = next[index];
    next[index] = next[targetIndex];
    next[targetIndex] = current;
    onChange(next);
  };

  const handleDelete = (folder: FileFolderRule) => {
    const targetPath = normalizeFolderPath(folder.path);
    onChange(displayedFolders.filter((item) => normalizeFolderPath(item.path) !== targetPath));
  };

  return (
    <section className="flex min-w-0 flex-col gap-3">
      <div>
        <h4 className="text-[14px] leading-[22px] font-semibold text-[color:var(--color-text-1)]">
          文件夹
        </h4>
        <p className="mt-0.5 text-[12px] leading-[18px] text-[color:var(--color-text-3)]">
          从上到下依次匹配，命中第一条规则后生效；可调整匹配顺序。
        </p>
      </div>

      {!locked ? (
        <div className="flex flex-col gap-1.5 rounded-[4px] border border-[color:var(--yb-border-2)] bg-[color:var(--color-fill-1)] p-3">
          <div className="flex flex-wrap items-center gap-2">
            <Input
              value={newPath}
              error={Boolean(pathError)}
              placeholder="输入文件夹路径，如 /workspace/reports"
              style={{ width: 240 }}
              onChange={(val) => {
                setNewPath(val);
                if (pathError) setPathError(null);
              }}
              onPressEnter={handleAddFolder}
            />
            <div className="inline-flex items-center gap-1.5">
              <span className="text-[12px] text-[color:var(--color-text-3)]">读</span>
              <Select
                size="small"
                value={newRead}
                aria-label="新增路径读权限"
                style={{ width: 104 }}
                onChange={(val) => setNewRead(val as PermissionAction)}
              >
                {PERMISSION_ACTIONS.map((opt) => (
                  <Select.Option key={opt.value} value={opt.value}>
                    {opt.label}
                  </Select.Option>
                ))}
              </Select>
            </div>
            <div className="inline-flex items-center gap-1.5">
              <span className="text-[12px] text-[color:var(--color-text-3)]">写</span>
              <Select
                size="small"
                value={newWrite}
                aria-label="新增路径写权限"
                style={{ width: 104 }}
                onChange={(val) => setNewWrite(val as PermissionAction)}
              >
                {PERMISSION_ACTIONS.map((opt) => (
                  <Select.Option key={opt.value} value={opt.value}>
                    {opt.label}
                  </Select.Option>
                ))}
              </Select>
            </div>
            <div className="inline-flex items-center gap-1.5">
              <span className="text-[12px] text-[color:var(--color-text-3)]">删</span>
              <Select
                size="small"
                value={newDelete}
                aria-label="新增路径删权限"
                style={{ width: 104 }}
                onChange={(val) => setNewDelete(val as PermissionAction)}
              >
                {PERMISSION_ACTIONS.map((opt) => (
                  <Select.Option key={opt.value} value={opt.value}>
                    {opt.label}
                  </Select.Option>
                ))}
              </Select>
            </div>
            <Button type="primary" size="small" icon={<IconPlus />} onClick={handleAddFolder}>
              添加路径
            </Button>
          </div>
          {pathError ? (
            <p className="text-[12px] leading-[18px] text-[color:rgb(var(--danger-6))]">{pathError}</p>
          ) : null}
        </div>
      ) : null}

      <div className="min-w-0 overflow-x-auto rounded-[4px] border border-[color:var(--yb-border-2)]">
        <table className="w-full min-w-[640px] border-collapse text-left">
          <thead>
            <tr className="border-b border-[color:var(--yb-border-2)] bg-[color:var(--color-fill-1)] text-[13px] leading-[20px] font-semibold text-[color:var(--color-text-1)]">
              <th className="w-14 whitespace-nowrap px-3 py-2.5">顺序</th>
              <th className="px-3 py-2.5">路径</th>
              {FILE_OPERATIONS.map((op) => (
                <th key={op.key} className="w-[132px] px-2 py-2.5">
                  {op.label}
                </th>
              ))}
              {!locked ? <th className="sticky right-0 w-[100px] bg-[color:var(--color-fill-1)] px-2 py-2.5 text-right">操作</th> : null}
            </tr>
          </thead>
          <tbody>
            {displayedFolders.length === 0 ? (
              <tr>
                <td
                  colSpan={locked ? 5 : 6}
                  className="px-3 py-6 text-center text-[13px] text-[color:var(--color-text-3)]"
                >
                  暂未配置自定义文件夹路径
                </td>
              </tr>
            ) : (
              displayedFolders.map((folder, index) => {
                const inheritedRule = inheritedMap.get(normalizeFolderPath(folder.path));
                const isInherited = Boolean(inheritedRule);
                return (
                  <tr
                    key={folder.id}
                    className="border-b border-[color:var(--color-border-1)] last:border-b-0"
                  >
                    <td className="px-3 py-2.5 text-[13px] text-[color:var(--color-text-3)] tabular-nums">
                      {index + 1}
                    </td>
                    <td className="px-3 py-2.5">
                      <div className="flex items-center gap-2">
                        <code className="rounded bg-[color:var(--color-fill-2)] px-1.5 py-0.5 font-mono text-[13px] text-[color:var(--color-text-1)]">
                          {folder.path}
                        </code>
                        {isInherited ? (
                          <Tag size="small" color="arcoblue">
                            继承
                          </Tag>
                        ) : null}
                      </div>
                    </td>
                    {FILE_OPERATIONS.map((op) => (
                      <td key={op.key} className="px-2 py-2.5">
                        <ActionSelector
                          variant="select"
                          value={folder[op.key]}
                          inheritedAction={inheritedRule?.[op.key]}
                          readOnly={readOnly}
                          disabled={disabled}
                          ariaLabel={`${folder.path} ${op.label}权限`}
                          onChange={(nextAction) => handleActionChange(folder, op.key, nextAction)}
                        />
                      </td>
                    ))}
                    {!locked ? (
                      <td className="sticky right-0 bg-[color:var(--color-bg-2)] px-2 py-2.5 text-right">
                        <div className="inline-flex items-center">
                          <Button
                            type="text"
                            size="mini"
                            icon={<IconArrowUp />}
                            aria-label="上移"
                            disabled={index === 0}
                            onClick={() => handleMove(index, -1)}
                          />
                          <Button
                            type="text"
                            size="mini"
                            icon={<IconArrowDown />}
                            aria-label="下移"
                            disabled={index === displayedFolders.length - 1}
                            onClick={() => handleMove(index, 1)}
                          />
                          {isInherited ? (
                            <Tooltip content="上级规则不可删除">
                              <span className="inline-flex">
                                <Button
                                  type="text"
                                  size="mini"
                                  icon={<IconDelete />}
                                  aria-label="删除"
                                  disabled
                                />
                              </span>
                            </Tooltip>
                          ) : (
                            <Button
                              type="text"
                              size="mini"
                              status="danger"
                              icon={<IconDelete />}
                              aria-label="删除"
                              onClick={() => handleDelete(folder)}
                            />
                          )}
                        </div>
                      </td>
                    ) : null}
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
}
