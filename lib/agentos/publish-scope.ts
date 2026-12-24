import { MEMBERSHIPS, ORGANIZATIONS, type Organization } from "@/lib/mock/agentos/organizations";

/** 上架范围。智能体、技能、插件和连接器共用。 */
export type PublishScope =
  | { type: "public" }
  /** includeChildren：所选组织的全部下级也能看到 */
  | { type: "org"; orgIds: string[]; includeChildren: boolean };

export const PUBLIC_SCOPE: PublishScope = { type: "public" };

const byId = new Map(ORGANIZATIONS.map((org) => [org.id, org]));

export const childOrgs = (id: string) => ORGANIZATIONS.filter((org) => org.parentId === id);

/** 从最上级到它自己 */
export function orgPath(id: string): Organization[] {
  const org = byId.get(id);
  if (!org) return [];
  return [...(org.parentId ? orgPath(org.parentId) : []), org];
}

/** 它自己和全部下级 */
export function orgWithDescendants(id: string): string[] {
  return [id, ...childOrgs(id).flatMap((org) => orgWithDescendants(org.id))];
}

/** 名称里省去最上级，最上级自己除外 */
export function orgLabel(id: string) {
  const names = orgPath(id).map((org) => org.name);
  return (names.length > 1 ? names.slice(1) : names).join("/");
}

/** 这个人能上架到的组织：主组织、兼职组织和项目所属组织，以及它们的各级上级和下级。 */
export function permittedOrgIds(person: string): Set<string> {
  const membership = MEMBERSHIPS[person];
  if (!membership) return new Set();
  const own = [membership.primary, ...membership.partTime, ...membership.projects.map((project) => project.orgId)];
  return new Set(own.flatMap((id) => [...orgPath(id).map((org) => org.id), ...orgWithDescendants(id)]));
}

/** 这个人和组织的关系，如“主组织”“项目：智慧园区项目” */
export function orgRelations(person: string, orgId: string): string[] {
  const membership = MEMBERSHIPS[person];
  if (!membership) return [];
  return [
    ...(membership.primary === orgId ? ["主组织"] : []),
    ...(membership.partTime.includes(orgId) ? ["兼职组织"] : []),
    ...membership.projects.filter((project) => project.orgId === orgId).map((project) => `项目：${project.name}`),
  ];
}

/** 选“指定组织”时的初始值 */
export function primaryOrgScope(person: string): PublishScope {
  const primary = MEMBERSHIPS[person]?.primary;
  return { type: "org", orgIds: primary ? [primary] : [], includeChildren: true };
}

/** 能看到的全部组织 */
export function coveredOrgIds({ orgIds, includeChildren }: Extract<PublishScope, { type: "org" }>): Set<string> {
  return new Set(includeChildren ? orgIds.flatMap(orgWithDescendants) : orgIds);
}

/** 含下级时，上级已经包含的组织不用再单独记 */
export function compactOrgIds(orgIds: string[], includeChildren: boolean) {
  if (!includeChildren) return orgIds;
  return orgIds.filter((id) => !orgPath(id).some((org) => org.id !== id && orgIds.includes(org.id)));
}

export function publishScopeText(scope: PublishScope) {
  if (scope.type === "public") return "公开发布";
  const names = scope.orgIds.map(orgLabel).join("、");
  if (!scope.orgIds.some((id) => childOrgs(id).length > 0)) return names;
  return `${names}（${scope.includeChildren ? "含下级" : "不含下级"}）`;
}

export function isScopeEmpty(scope: PublishScope) {
  return scope.type === "org" && scope.orgIds.length === 0;
}
