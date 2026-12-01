export type Scenario = 'single' | 'multiple' | 'failed' | 'missing' | 'error' | 'unknown';
export type Span = { id: string; name: string; type: string; depth: number; latency: number; input?: string; output?: string; inputTokens?: number; outputTokens?: number; failed?: boolean };
export type Trace = { id: string; name: string; start: string; spans: Span[] };
export type TurnRun = { status: 'running' | 'complete' | 'failed'; traces: Trace[]; queryError?: boolean; tokenMissing?: boolean };
export function totalTokens(run: TurnRun): number | null {
  if (run.tokenMissing) return null;
  const calls = new Map(run.traces.flatMap(t => t.spans).filter(s => s.type === 'model').map(s => [s.id, s]));
  if (!calls.size || [...calls.values()].some(s => s.inputTokens == null || s.outputTokens == null)) return null;
  return [...calls.values()].reduce((sum, s) => sum + s.inputTokens! + s.outputTokens!, 0);
}
// Local prototype fixtures: identifiers belong to a turn and remain stable when history is reopened.
export function mockTurnRun(key: string, agent: string, scenario: Scenario = 'single'): TurnRun {
  let hash = 2166136261;
  for (const char of key) hash = Math.imul(hash ^ char.charCodeAt(0), 16777619);
  const seed = (hash >>> 0).toString(16).padStart(8, '0');
  const traces = Array.from({ length: scenario === 'multiple' ? 3 : 1 }, (_, index): Trace => {
    const prefix = `${seed}${index}`;
    const failed = scenario === 'failed';
    const names = [`workflow-${seed.slice(0, 7)}`, agent, '开始', '意图识别', 'IntentDetectorGraph', 'PromptsWithChatHistory', 'OpenAIChatModel', 'MessageConverter', '数据源二查询', '大模型_1', 'LLMGraph', 'OpenAIChatModel'];
    const depths = [0,1,2,2,3,4,4,4,2,2,3,4];
    const types = ['workflow','agent','start','chain','graph','prompt','model','chain','retriever','chain','graph','model'];
    const durations = [17215,17150,0,3320,3320,0,3320,3250,1270,12560,12550,12540];
    return { id: `${prefix}a7f04e5ba9d1387c6e204d1`, name: names[0], start: `2026-12-01 11:23:${String(17 + index * 20).padStart(2,'0')}`, spans: names.map((name, i) => ({ id: `${prefix}-span-${i}`, name, depth: depths[i], type: types[i], latency: durations[i], failed: failed && (i < 2 || i >= 9), ...(types[i] === 'model' ? { inputTokens: i === 6 ? 405 : 2160, outputTokens: i === 6 ? 120 : failed ? 0 : 836, input: JSON.stringify({model: 'Qwen3-32B', messages: [{role:'system',content:'你是企业资产分析助手，请根据查询结果给出准确的统计和建议。'},{role:'user',content:'使用数据源二，查询各部门的设备数量，并汇总异常情况。'}],temperature:0.2},null,2), output: JSON.stringify({role:'assistant',content: failed && i === 11 ? '模型请求超时，执行中断。' : i === 6 ? {classificationId:3,reason:'用户指定了数据源二，并要求按部门汇总设备数量，属于资产数据查询。'} : '共统计 5 个部门、268 台设备，其中 12 台离线，3 台责任人信息缺失。',response_meta:{finish_reason:failed && i === 11?'error':'stop',usage:{prompt_tokens:i===6?405:2160,completion_tokens:i===6?120:failed?0:836,total_tokens:i===6?525:failed?2160:2996}}},null,2) } : {}) })) };
  });
  for (const trace of traces) {
    for (const span of trace.spans) {
      if (span.input) continue;
      const query = { source: '数据源二', query: '查询各部门的设备数量，并汇总异常情况', session_id: seed };
      const result = { departments: [{name:'研发部',count:96},{name:'生产部',count:82},{name:'运维部',count:45},{name:'财务部',count:27},{name:'综合部',count:18}], total:268, offline:12, missing_owner:3 };
      const classification = { classificationId:3, reason:'按部门统计资产数量，路由到数据查询流程。', source:'数据源二' };
      span.input = JSON.stringify(span.name === 'MessageConverter' ? {role:'assistant',content:classification,response_meta:{finish_reason:'stop',usage:{prompt_tokens:405,completion_tokens:120,total_tokens:525}}} : span.type === 'retriever' ? {source:'数据源二',sql:'SELECT department, COUNT(*) AS device_count FROM assets GROUP BY department',timeout_ms:10000} : span.type === 'prompt' ? {template:'识别用户的查询意图，提取数据源、分组维度和查询指标。',variables:query,history:[]} : query, null, 2);
      span.output = JSON.stringify(span.failed ? {error:{code:'QUERY_TIMEOUT',message:'数据源请求超时，请稍后重试。'},partial_result:classification} : span.name === 'MessageConverter' || span.name.includes('Intent') || span.name === '意图识别' ? classification : span.type === 'prompt' ? {messages:[{role:'system',content:'请识别查询意图并返回结构化分类结果。'},{role:'user',content:query.query}]} : result, null, 2);
    }
  }
  return { status: scenario === 'failed' ? 'failed' : 'complete', traces: scenario === 'missing' ? [] : traces, queryError: scenario === 'error', tokenMissing: scenario === 'unknown' || scenario === 'missing' };
}
