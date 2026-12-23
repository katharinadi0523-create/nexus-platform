export type HttpMethod = "GET" | "POST" | "PUT" | "PATCH" | "DELETE";

export interface ApiParam {
  name: string;
  required: boolean;
  description: string;
  example?: string;
}

export interface ApiTrial {
  status: number;
  ms: number;
  request: string;
  response: string;
}

export interface ApiOperation {
  /** 生成技能或工具时用的名字 */
  id: string;
  method: HttpMethod;
  path: string;
  summary: string;
  params: ApiParam[];
  trial?: ApiTrial;
}

export interface ApiAuth {
  envKey: string;
  in: "query" | "header";
  name: string;
}

export interface ApiDoc {
  title: string;
  slug: string;
  /** 接在接口清单后面，写进技能描述，模型靠它判断什么时候用 */
  whenToUse?: string;
  baseUrl: string;
  host: string;
  auth?: ApiAuth;
  operations: ApiOperation[];
}

const METHODS: readonly HttpMethod[] = ["GET", "POST", "PUT", "PATCH", "DELETE"];

export const isWriteOperation = (operation: Pick<ApiOperation, "method">) => operation.method !== "GET";

/** 沙箱访问不到的地址：内网 IP、本机，以及只在内部解析的域名。 */
export function isInternalHost(host: string) {
  const name = host.split(":")[0].toLowerCase();
  return (
    /^(10|127)\.|^192\.168\.|^172\.(1[6-9]|2\d|3[01])\./.test(name) ||
    /\.(local|internal|intra|lan|corp)$/.test(name) ||
    (name.length > 0 && !name.includes("."))
  );
}

function operationId(method: HttpMethod, path: string) {
  const words = path
    .replace(/[{}]/g, "")
    .split(/[^A-Za-z0-9]+/)
    .filter((word) => word && !/^v?\d+$/.test(word));
  return [method.toLowerCase(), ...words].join("_").toLowerCase();
}

function hostOf(url: string) {
  try {
    return new URL(url).host;
  } catch {
    return "";
  }
}

function slugOf(host: string) {
  const parts = host.split(":")[0].split(".").filter((part) => !["www", "api", "com", "cn", "io", "net", "org"].includes(part));
  return /^\d+$/.test(parts[0] ?? "") || !parts.length ? "my-api" : `${parts[0]}-api`;
}

function pathParams(path: string): ApiParam[] {
  return Array.from(path.matchAll(/\{(\w+)\}/g), ([, name]) => ({ name, required: true, description: "路径里的参数" }));
}

type Json = Record<string, unknown>;
const asObject = (value: unknown): Json => (value && typeof value === "object" && !Array.isArray(value) ? (value as Json) : {});
const asText = (value: unknown) => (typeof value === "string" ? value : "");

function parseOpenApi(spec: Json): ApiDoc | null {
  const operations = Object.entries(asObject(spec.paths)).flatMap(([path, item]) =>
    METHODS.flatMap((method) => {
      const operation = asObject(item)[method.toLowerCase()];
      if (!operation) return [];
      const detail = asObject(operation);
      const params = (Array.isArray(detail.parameters) ? detail.parameters : []).map(asObject);
      return [
        {
          id: operationId(method, path),
          method,
          path,
          summary: asText(detail.summary) || asText(detail.description) || path,
          params: params
            .filter((param) => asText(param.name))
            .map((param) => ({ name: asText(param.name), required: Boolean(param.required), description: asText(param.description) })),
        },
      ];
    })
  );
  const server = asObject(Array.isArray(spec.servers) ? spec.servers[0] : undefined);
  const baseUrl = asText(server.url) || (asText(spec.host) ? `https://${asText(spec.host)}${asText(spec.basePath)}` : "");
  if (!operations.length || !hostOf(baseUrl)) return null;

  const schemes = asObject(asObject(spec.components).securitySchemes ?? spec.securityDefinitions);
  const scheme = asObject(Object.values(schemes)[0]);
  return finish({ title: asText(asObject(spec.info).title), baseUrl, operations, needsKey: Object.keys(schemes).length > 0, keyIn: scheme.in === "query" ? "query" : "header", keyName: asText(scheme.name) });
}

function finish(input: { title: string; baseUrl: string; operations: ApiOperation[]; needsKey: boolean; keyIn: "query" | "header"; keyName: string }): ApiDoc {
  const host = hostOf(input.baseUrl);
  const slug = slugOf(host);
  return {
    title: input.title || host,
    slug,
    baseUrl: input.baseUrl.replace(/\/$/, ""),
    host,
    auth: input.needsKey
      ? { envKey: `${slug.replace(/-api$/, "").replace(/\W/g, "_").toUpperCase()}_API_KEY`, in: input.keyIn, name: input.keyName || "Authorization" }
      : undefined,
    operations: input.operations,
  };
}

/** 从一段文字里找接口：OpenAPI JSON，或写着“GET /path 说明”的文档、curl 命令。找不到返回 null。 */
export function parseApiDoc(text: string): ApiDoc | null {
  try {
    const parsed = parseOpenApi(asObject(JSON.parse(text)));
    if (parsed) return parsed;
  } catch {
    // 不是 JSON，按文字找。
  }

  const sample = SAMPLE_DOCS.find((doc) => text.includes(doc.host));
  if (sample) return sample;

  const url = text.match(/https?:\/\/[\w.:-]+/)?.[0];
  if (!url) return null;
  const operations: ApiOperation[] = [];
  const add = (method: HttpMethod, path: string, summary: string) => {
    if (operations.some((item) => item.method === method && item.path === path)) return;
    operations.push({ id: operationId(method, path), method, path, summary: summary || path, params: pathParams(path) });
  };
  for (const line of text.split("\n")) {
    const listed = line.match(/\b(GET|POST|PUT|PATCH|DELETE)\b[\s`|:]+(?:https?:\/\/[^/\s]+)?(\/[^\s`|?，。]*)[^\S\n`|]*[`|:：-]*\s*(.*)$/i);
    if (listed) {
      add(listed[1].toUpperCase() as HttpMethod, listed[2], listed[3].replace(/[`|]/g, "").trim());
      continue;
    }
    const curl = line.match(/curl\b.*?https?:\/\/[^/\s'"]+(\/[^\s'"?]*)/i);
    if (curl) add((line.match(/-X\s+(\w+)/)?.[1]?.toUpperCase() as HttpMethod | undefined) ?? (/\s(-d|--data)\b/.test(line) ? "POST" : "GET"), curl[1], "");
  }
  if (!operations.length) return null;
  return finish({ title: "", baseUrl: url, operations, needsKey: /api[_-]?key|token|authorization|密钥|鉴权/i.test(text), keyIn: "header", keyName: "" });
}

export const WEATHER_DOC: ApiDoc = {
  title: "OpenWeather 天气接口",
  slug: "weather-forecast",
  whenToUse: "用户问天气、气温、下不下雨、要不要带伞时使用。",
  baseUrl: "https://api.openweathermap.org",
  host: "api.openweathermap.org",
  auth: { envKey: "OPENWEATHER_API_KEY", in: "query", name: "appid" },
  operations: [
    {
      id: "get_current_weather",
      method: "GET",
      path: "/data/2.5/weather",
      summary: "查实时天气",
      params: [
        { name: "q", required: true, description: "城市名，如 Shanghai", example: "Shanghai" },
        { name: "units", required: false, description: "metric 表示摄氏度", example: "metric" },
        { name: "lang", required: false, description: "zh_cn 返回中文描述", example: "zh_cn" },
      ],
      trial: { status: 200, ms: 412, request: "q=Shanghai&units=metric&lang=zh_cn", response: '{ "name": "Shanghai", "main": { "temp": 6.8, "humidity": 71 }, "weather": [{ "description": "小雨" }] }' },
    },
    {
      id: "get_forecast",
      method: "GET",
      path: "/data/2.5/forecast",
      summary: "查未来 5 天预报，每 3 小时一条",
      params: [
        { name: "q", required: true, description: "城市名，如 Shanghai", example: "Shanghai" },
        { name: "units", required: false, description: "metric 表示摄氏度", example: "metric" },
        { name: "lang", required: false, description: "zh_cn 返回中文描述", example: "zh_cn" },
      ],
      trial: { status: 200, ms: 436, request: "q=Shanghai&units=metric&lang=zh_cn", response: '{ "cnt": 40, "list": [{ "dt_txt": "2026-12-24 09:00:00", "main": { "temp": 5.1 }, "pop": 0.62 }, …] }' },
    },
    {
      id: "get_air_pollution",
      method: "GET",
      path: "/data/2.5/air_pollution",
      summary: "查空气质量",
      params: [
        { name: "lat", required: true, description: "纬度", example: "31.23" },
        { name: "lon", required: true, description: "经度", example: "121.47" },
      ],
      trial: { status: 200, ms: 388, request: "lat=31.23&lon=121.47", response: '{ "list": [{ "main": { "aqi": 2 }, "components": { "pm2_5": 18.4 } }] }' },
    },
    {
      id: "search_city",
      method: "GET",
      path: "/geo/1.0/direct",
      summary: "用城市名查经纬度",
      params: [
        { name: "q", required: true, description: "城市名", example: "Shanghai" },
        { name: "limit", required: false, description: "最多返回几条", example: "1" },
      ],
      trial: { status: 200, ms: 295, request: "q=Shanghai&limit=1", response: '[{ "name": "Shanghai", "lat": 31.2323, "lon": 121.4691, "country": "CN" }]' },
    },
  ],
};

export const PETSTORE_DOC: ApiDoc = {
  title: "Petstore 门店接口",
  slug: "petstore",
  whenToUse: "用户查询或维护 Petstore 门店的宠物目录和库存时使用。",
  baseUrl: "https://api.petstore.io/v1",
  host: "api.petstore.io",
  auth: { envKey: "PETSTORE_API_KEY", in: "header", name: "X-API-Key" },
  operations: [
    {
      id: "list_pets",
      method: "GET",
      path: "/pets",
      summary: "查宠物列表",
      params: [
        { name: "status", required: false, description: "available 在售，sold 已售", example: "available" },
        { name: "limit", required: false, description: "最多返回几条", example: "20" },
      ],
      trial: { status: 200, ms: 98, request: "status=available&limit=20", response: '[{ "id": 1024, "name": "Momo", "status": "available" }, …]' },
    },
    {
      id: "get_pet",
      method: "GET",
      path: "/pets/{petId}",
      summary: "查一只宠物的详情",
      params: [{ name: "petId", required: true, description: "宠物编号", example: "1024" }],
      trial: { status: 200, ms: 86, request: "petId=1024", response: '{ "id": 1024, "name": "Momo", "category": "cat", "status": "available" }' },
    },
    {
      id: "get_inventory",
      method: "GET",
      path: "/store/inventory",
      summary: "查门店库存",
      params: [],
      trial: { status: 200, ms: 91, request: "", response: '{ "available": 182, "pending": 7, "sold": 46 }' },
    },
    {
      id: "create_pet",
      method: "POST",
      path: "/pets",
      summary: "新增宠物",
      params: [
        { name: "name", required: true, description: "名字", example: "Momo" },
        { name: "category", required: true, description: "分类", example: "cat" },
      ],
    },
    {
      id: "delete_pet",
      method: "DELETE",
      path: "/pets/{petId}",
      summary: "删除宠物",
      params: [{ name: "petId", required: true, description: "宠物编号", example: "1024" }],
    },
  ],
};

const SAMPLE_DOCS = [WEATHER_DOC, PETSTORE_DOC];
