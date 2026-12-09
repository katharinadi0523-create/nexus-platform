import { mockTurnRun, type Scenario, type TurnRun } from './data';

export type DelegatedRun = {
  id: string;
  name: string;
  task: string;
  answer: string;
  run: TurnRun;
};

/** Each delegation is scoped to both its parent turn and the executing agent. */
export function delegatedRuns(turnId: string, status: TurnRun['status'], scenario: Scenario = 'single'): DelegatedRun[] {
  const agents = [
    {
      key: 'asset-query', name: '设备查询',
      task: '请使用数据源二查询各部门的设备数量、离线状态及责任人字段，返回汇总和异常明细。',
      answer: '已完成数据源二查询。\n\n一、设备汇总\n研发部 96 台，生产部 82 台，运维部 45 台，财务部 27 台，综合部 18 台，合计 268 台。\n\n二、异常情况\n12 台设备离线，其中生产部 7 台；3 台设备缺少责任人信息。\n\n三、数据说明\n统计范围为当前有效资产。已按设备唯一标识去重，停用和已报废设备不计入总数。',
    },
    {
      key: 'employee-management', name: '员工管理',
      task: '请核对生产部异常设备的责任人及当前人员分工，给出处理建议，交由主智能体汇总。',
      answer: '一、责任人核对\nPROD-021～PROD-024 由王明负责；PROD-037、PROD-052 由李敏负责；PROD-068 暂未登记责任人。\n\n二、处理建议\n1. 王明：核查 4 台设备的网络与采集服务，恢复后确认心跳正常。\n2. 李敏：联系维护人员检查 2 台超期设备，并补充检查记录。\n3. 生产部主管：确认 PROD-068 的实际使用人，完成责任人补录。\n\n三、信息边界\n以上为资产台账与人员目录的交叉核对结果，尚未确认人员实时在岗状态。\n\n四、交付说明\n建议已返回主智能体。本次仅查询和分析，未发送通知或修改人员、资产数据。',
    },
  ];
  return agents.map(agent => {
    const id = `${turnId}:delegation:${agent.key}`;
    const run = mockTurnRun(id, agent.name, scenario);
    run.status = status;
    for (const trace of run.traces) {
      for (const span of trace.spans) {
        if (span.type === 'retriever') span.name = agent.key === 'employee-management' ? '人员目录与责任人查询' : '资产台账查询';
        span.input = JSON.stringify({ agent: agent.name, delegation_id: id, task: agent.task, parent_turn_id: turnId, ...(span.type === 'model' ? {model:'Qwen3-32B'} : {}) }, null, 2);
        span.output = JSON.stringify({ agent: agent.name, status: span.failed ? 'error' : 'success', result: span.failed ? '查询超时，已保留完成的核对记录。' : agent.answer, ...(span.type === 'model' ? {usage:{prompt_tokens:span.inputTokens,completion_tokens:span.outputTokens,total_tokens:(span.inputTokens??0)+(span.outputTokens??0)}} : {}) }, null, 2);
      }
    }
    return {...agent, id, run};
  });
}
