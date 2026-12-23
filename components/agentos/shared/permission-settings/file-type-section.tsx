"use client";

import { useMemo, useRef, useState } from "react";
import { Button, Input, Tag, Tooltip } from "@arco-design/web-react";
import { IconDelete, IconPlus } from "@arco-design/web-react/icon";
import {
  FILE_OPERATIONS,
  normalizeExtension,
  validateExtension,
  type FileOperation,
  type FileTypeRule,
  type PermissionAction,
} from "@/lib/agentos/permission-rules";
import { ActionSelector } from "./action-selector";

export interface FileTypeSectionProps {
  fileTypes: FileTypeRule[];
  inheritedFileTypes?: FileTypeRule[];
  readOnly?: boolean;
  disabled?: boolean;
  onChange: (nextTypes: FileTypeRule[]) => void;
}

export function FileTypeSection({
  fileTypes,
  inheritedFileTypes = [],
  readOnly = false,
  disabled = false,
  onChange,
}: FileTypeSectionProps) {
  const locked = readOnly || disabled;
  const counterRef = useRef(1);

  const [newExt, setNewExt] = useState("");
  const [extError, setExtError] = useState<string | null>(null);

  const inheritedMap = useMemo(() => {
    const map = new Map<string, FileTypeRule>();
    for (const item of inheritedFileTypes) {
      map.set(normalizeExtension(item.extension), item);
    }
    return map;
  }, [inheritedFileTypes]);

  const displayedFileTypes = useMemo(() => {
    const existingKeys = new Set(fileTypes.map((item) => normalizeExtension(item.extension)));
    const extraInherited: FileTypeRule[] = [];
    for (const [key, item] of inheritedMap.entries()) {
      if (!existingKeys.has(key)) {
        extraInherited.push(item);
      }
    }
    return [...extraInherited, ...fileTypes];
  }, [fileTypes, inheritedMap]);

  const handleAddFileType = () => {
    const err = validateExtension(
      newExt,
      displayedFileTypes.map((item) => item.extension)
    );
    if (err) {
      setExtError(err);
      return;
    }
    const id = `filetype-custom-${counterRef.current++}`;
    onChange([
      ...displayedFileTypes,
      {
        id,
        extension: normalizeExtension(newExt),
        read: "deny",
        write: "deny",
        delete: "deny",
      },
    ]);
    setNewExt("");
    setExtError(null);
  };

  const handleActionChange = (item: FileTypeRule, op: FileOperation, nextAction: PermissionAction) => {
    const targetExt = normalizeExtension(item.extension);
    onChange(
      displayedFileTypes.map((entry) =>
        normalizeExtension(entry.extension) === targetExt ? { ...entry, [op]: nextAction } : entry
      )
    );
  };

  const handleDelete = (item: FileTypeRule) => {
    const targetExt = normalizeExtension(item.extension);
    onChange(displayedFileTypes.filter((entry) => normalizeExtension(entry.extension) !== targetExt));
  };

  return (
    <section className="flex min-w-0 flex-col gap-3">
      <div>
        <h4 className="text-[14px] leading-[22px] font-semibold text-[color:var(--color-text-1)]">
          文件类型
        </h4>
        <p className="mt-0.5 text-[12px] leading-[18px] text-[color:var(--color-text-3)]">
          按文件扩展名限制访问；新添加的文件类型对读、写、删默认均为默认拒绝，可分别调整。
        </p>
      </div>

      {!locked ? (
        <div className="flex flex-col gap-1.5 rounded-[4px] border border-[color:var(--yb-border-2)] bg-[color:var(--color-fill-1)] p-3">
          <div className="flex flex-wrap items-center gap-2">
            <Input
              value={newExt}
              error={Boolean(extError)}
              placeholder="输入扩展名，如 .env、.pem、.sql"
              style={{ width: 240 }}
              onChange={(val) => {
                setNewExt(val);
                if (extError) setExtError(null);
              }}
              onPressEnter={handleAddFileType}
            />
            <Button type="primary" size="small" icon={<IconPlus />} onClick={handleAddFileType}>
              添加文件类型
            </Button>
          </div>
          {extError ? (
            <p className="text-[12px] leading-[18px] text-[color:rgb(var(--danger-6))]">{extError}</p>
          ) : null}
        </div>
      ) : null}

      <div className="min-w-0 overflow-x-auto rounded-[4px] border border-[color:var(--yb-border-2)]">
        <table className="w-full min-w-[600px] border-collapse text-left">
          <thead>
            <tr className="border-b border-[color:var(--yb-border-2)] bg-[color:var(--color-fill-1)] text-[13px] leading-[20px] font-semibold text-[color:var(--color-text-1)]">
              <th className="px-3 py-2.5">扩展名</th>
              {FILE_OPERATIONS.map((op) => (
                <th key={op.key} className="w-[144px] px-3 py-2.5">
                  {op.label}
                </th>
              ))}
              {!locked ? <th className="w-[72px] px-3 py-2.5 text-right">操作</th> : null}
            </tr>
          </thead>
          <tbody>
            {displayedFileTypes.length === 0 ? (
              <tr>
                <td
                  colSpan={locked ? 4 : 5}
                  className="px-3 py-6 text-center text-[13px] text-[color:var(--color-text-3)]"
                >
                  暂未配置文件类型规则
                </td>
              </tr>
            ) : (
              displayedFileTypes.map((item) => {
                const inheritedRule = inheritedMap.get(normalizeExtension(item.extension));
                const isInherited = Boolean(inheritedRule);
                return (
                  <tr
                    key={item.id}
                    className="border-b border-[color:var(--color-border-1)] last:border-b-0"
                  >
                    <td className="px-3 py-2.5">
                      <div className="flex items-center gap-2">
                        <code className="rounded bg-[color:var(--color-fill-2)] px-1.5 py-0.5 font-mono text-[13px] text-[color:var(--color-text-1)]">
                          {item.extension}
                        </code>
                        {isInherited ? (
                          <Tag size="small" color="arcoblue">
                            继承
                          </Tag>
                        ) : null}
                      </div>
                    </td>
                    {FILE_OPERATIONS.map((op) => (
                      <td key={op.key} className="px-3 py-2.5">
                        <ActionSelector
                          variant="select"
                          value={item[op.key]}
                          inheritedAction={inheritedRule?.[op.key]}
                          readOnly={readOnly}
                          disabled={disabled}
                          ariaLabel={`${item.extension} ${op.label}权限`}
                          onChange={(nextAction) => handleActionChange(item, op.key, nextAction)}
                        />
                      </td>
                    ))}
                    {!locked ? (
                      <td className="px-3 py-2.5 text-right">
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
                            onClick={() => handleDelete(item)}
                          />
                        )}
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
