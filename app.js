const documentInput = document.querySelector("#documentInput");
const loadSampleButton = document.querySelector("#loadSampleButton");
const clearButton = document.querySelector("#clearButton");
const analyzeButton = document.querySelector("#analyzeButton");
const copyReplyButton = document.querySelector("#copyReplyButton");
const copyReportButton = document.querySelector("#copyReportButton");

const turnCountEl = document.querySelector("#turnCount");
const turnMixEl = document.querySelector("#turnMix");
const emotionScoreEl = document.querySelector("#emotionScore");
const emotionHintEl = document.querySelector("#emotionHint");
const serviceScoreEl = document.querySelector("#serviceScore");
const scoreHintEl = document.querySelector("#scoreHint");
const riskScoreEl = document.querySelector("#riskScore");
const riskHintEl = document.querySelector("#riskHint");
const summaryMetaEl = document.querySelector("#summaryMeta");
const summaryOutputEl = document.querySelector("#summaryOutput");
const sceneBadgeEl = document.querySelector("#sceneBadge");
const modeBadgeEl = document.querySelector("#modeBadge");
const tagCloudEl = document.querySelector("#tagCloud");
const signalBoardEl = document.querySelector("#signalBoard");
const issueListEl = document.querySelector("#issueList");
const riskListEl = document.querySelector("#riskList");
const suggestionListEl = document.querySelector("#suggestionList");
const replyPreviewEl = document.querySelector("#replyPreview");
const escalationListEl = document.querySelector("#escalationList");
const evidenceListEl = document.querySelector("#evidenceList");
const reportPreviewEl = document.querySelector("#reportPreview");
const agentTraceEl = document.querySelector("#agentTrace");
const agentLaneEl = document.querySelector("#agentLane");

const sampleButtons = [...document.querySelectorAll("[data-sample]")];
const modeButtons = [...document.querySelectorAll("[data-mode]")];
const tabButtons = [...document.querySelectorAll("[data-tab]")];
const tabPanels = [...document.querySelectorAll(".tab-panel")];

const state = {
  sample: "paymentState",
  mode: "standard",
  tab: "overview"
};

const samples = {
  paymentState: {
    label: "支付成功但订单未更新",
    text: `提单人 09:12：用户支付成功后订单页仍显示待支付，已经有 7 个工单反馈。
工程师 09:13：收到，我先核对支付回调和订单状态日志。
提单人 09:14：同一用户重复刷新也不变，客服那边已经没法继续处理。
工程师 09:16：监控里看到回调成功，但订单状态更新接口有超时重试。
提单人 09:17：影响今天的大促订单，需要尽快定优先级。
工程师 09:18：我先拉订单服务和支付网关日志，10 分钟内同步初步判断。
提单人 09:19：如果要回滚或者热修，也请尽早通知测试。
工程师 09:20：明白，我同步排查状态机和消息消费幂等逻辑。`
  },
  rolePermission: {
    label: "管理员角色权限失效",
    text: `测试 14:21：管理员后台给新角色勾选了订单查看权限，登录后还是提示无权限。
研发 14:22：收到，我先复现角色配置和登录流程。
测试 14:23：老账号正常，新创建角色全部有问题，今天回归发布被卡住了。
研发 14:25：权限接口返回菜单树正常，但网关缓存里还是旧的 role mapping。
测试 14:26：如果今天修不好，明天灰度要延期。
研发 14:28：我先排查权限缓存刷新和 token claim，并同步临时绕过方案。
测试 14:29：最好也确认一下子账号和超级管理员会不会被一起影响。
研发 14:30：收到，我会把影响范围和回归清单一起整理出来。`
  },
  mobileFreeze: {
    label: "移动端提交后卡死",
    text: `用户 20:05：移动端提交报销表单时点击提交会一直转圈，页面有时候直接卡死。
支持 20:06：收到，我先确认机型、系统版本和操作路径。
用户 20:07：iPhone 13 和小米 14 都能复现，今天上线后很多人反馈。
支持 20:09：日志里没有后端报错，但前端埋点显示提交前触发了多次校验和大对象序列化。
用户 20:10：如果今天不修，现场销售就没法录单。
支持 20:12：我先联系前端定位主线程阻塞，15 分钟内同步是否需要热修。
用户 20:13：我们已经录了屏，也可以补给你们。
支持 20:14：好的，我把录屏、机型和版本一起补进工单。`
  }
};

const modeConfig = {
  standard: { label: "标准分诊", scoreBias: 0, suggestionDepth: 4 },
  strict: { label: "严格分诊", scoreBias: -6, suggestionDepth: 5 },
  coach: { label: "教练模式", scoreBias: -2, suggestionDepth: 6 }
};

const issueRules = [
  {
    name: "支付状态异常",
    description: "支付已成功，但订单状态、回调或消息处理没有正确闭环。",
    keywords: ["支付成功", "待支付", "订单状态", "回调", "支付网关", "状态机", "幂等", "消息消费"]
  },
  {
    name: "权限 / 角色异常",
    description: "角色授权、菜单可见性或 token 权限信息不一致。",
    keywords: ["无权限", "角色", "菜单树", "role mapping", "token", "子账号", "超级管理员", "权限缓存"]
  },
  {
    name: "前端卡死 / 性能阻塞",
    description: "页面长时间转圈、卡死、白屏或主线程阻塞。",
    keywords: ["转圈", "卡死", "白屏", "主线程", "序列化", "重复校验", "移动端", "点击提交"]
  },
  {
    name: "数据同步延迟",
    description: "接口超时、缓存未刷新、状态不同步或异步链路延迟。",
    keywords: ["超时", "重试", "缓存", "未刷新", "不同步", "延迟", "异步", "队列"]
  },
  {
    name: "接口返回异常",
    description: "接口返回为空、报错或状态码异常，导致流程无法继续。",
    keywords: ["接口", "返回", "500", "超时", "报错", "状态码", "日志", "异常"]
  },
  {
    name: "发布回归风险",
    description: "问题会阻塞回归、灰度或当天上线流程。",
    keywords: ["回归", "灰度", "上线", "热修", "回滚", "延期", "大促", "测试"]
  }
];

const customerRoles = ["提单人", "用户", "测试", "运营", "现场"];
const negativeWords = ["报错", "异常", "卡死", "白屏", "无权限", "失败", "超时", "阻塞", "没法", "延期", "一直", "影响"];
const empathyWords = ["收到", "抱歉", "理解", "辛苦", "先帮您", "明白"];
const ownershipWords = ["我先", "我这边", "我会", "立即", "同步", "排查", "定位", "整理", "确认", "联系"];
const timingWords = ["10 分钟", "10分钟", "15 分钟", "15分钟", "今天", "尽快", "稍后", "今晚", "立即"];
const resolutionWords = ["复现", "排查", "定位", "回滚", "热修", "日志", "监控", "回归", "工单", "补丁", "缓存刷新"];
const evidenceWords = ["日志", "截图", "录屏", "监控", "接口", "状态码", "机型", "版本", "回调", "菜单树", "token", "缓存"];
const reproWords = ["点击", "提交", "刷新", "登录", "勾选", "进入", "复现", "操作路径", "重复"];
const blockingWords = ["没法", "阻塞", "大促", "延期", "灰度", "回滚", "热修", "录单", "多个", "7 个工单", "很多人"];
const riskyAgentWords = ["不清楚", "等等看", "先重试", "没办法", "系统问题", "只能这样", "我也不知道"];

function escapeHtml(text) {
  return text
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function normalizeText(text) {
  return text.replace(/\r/g, "").trim();
}

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

function includesAny(text, keywords) {
  return keywords.some((keyword) => text.includes(keyword));
}

function countHits(text, keywords) {
  return keywords.reduce((total, keyword) => total + (text.includes(keyword) ? 1 : 0), 0);
}

function unique(items) {
  return [...new Set(items)];
}

function parseTranscript(rawText) {
  return rawText
    .split("\n")
    .map((line, index) => {
      const trimmed = line.trim();
      if (!trimmed) {
        return null;
      }

      const match = trimmed.match(/^(提单人|用户|测试|运营|现场|工程师|研发|支持|前端|后端|平台|日志|系统)\s*([0-2]?\d:\d{2})?\s*[:：]\s*(.+)$/);
      if (!match) {
        return {
          index,
          speaker: "note",
          roleLabel: "记录",
          time: "",
          content: trimmed
        };
      }

      const role = match[1];
      const speaker = customerRoles.includes(role) ? "customer" : "agent";

      return {
        index,
        speaker,
        roleLabel: role,
        time: match[2] || "",
        content: match[3].trim()
      };
    })
    .filter(Boolean);
}

function contextLabel(score) {
  if (score >= 82) return "信息较全";
  if (score >= 64) return "基本可分诊";
  return "缺少关键线索";
}

function triageLabel(score) {
  if (score >= 86) return "可直接指派";
  if (score >= 72) return "分诊较稳";
  if (score >= 58) return "仍需补充";
  return "建议补资料";
}

function severityLabel(score) {
  if (score >= 88) return "P0 / 立即处理";
  if (score >= 72) return "P1 / 高优";
  if (score >= 52) return "P2 / 中优";
  return "P3 / 跟进";
}

function severityTag(score) {
  if (score >= 88) return "high";
  if (score >= 72) return "high";
  if (score >= 52) return "medium";
  return "low";
}

function analyzeIssues(text) {
  return issueRules
    .map((rule) => ({
      name: rule.name,
      description: rule.description,
      hits: countHits(text, rule.keywords)
    }))
    .filter((item) => item.hits > 0)
    .sort((left, right) => right.hits - left.hits)
    .slice(0, 4);
}

function buildImpactSummary(fullText, issues, severityScore) {
  const scopes = [];

  if (/7 个工单|多个|很多人|大促|现场销售/.test(fullText)) scopes.push("多用户 / 业务高峰受影响");
  if (/灰度|上线|回归|延期/.test(fullText)) scopes.push("影响回归或发布节奏");
  if (issues.some((item) => item.name === "权限 / 角色异常")) scopes.push("后台角色与账号体系受影响");
  if (issues.some((item) => item.name === "前端卡死 / 性能阻塞")) scopes.push("移动端核心提交流程受影响");
  if (issues.some((item) => item.name === "支付状态异常")) scopes.push("订单闭环与支付链路受影响");

  if (!scopes.length) {
    scopes.push(severityScore >= 72 ? "建议按高优工单处理" : "当前影响范围可继续确认");
  }

  return unique(scopes).slice(0, 3);
}

function extractKeyClues(turns) {
  return turns
    .filter((turn) => includesAny(turn.content, negativeWords) || includesAny(turn.content, evidenceWords) || includesAny(turn.content, blockingWords))
    .map((turn) => ({
      actor: turn.roleLabel,
      text: turn.content,
      severity: severityTag(
        clamp(
          30 +
            countHits(turn.content, negativeWords) * 18 +
            countHits(turn.content, blockingWords) * 22 +
            countHits(turn.content, evidenceWords) * 10,
          20,
          95
        )
      )
    }))
    .slice(0, 5);
}

function evidenceReason(text) {
  if (includesAny(text, ["日志", "监控", "状态码", "回调", "菜单树", "token", "缓存"])) return "日志 / 接口线索";
  if (includesAny(text, ["录屏", "截图", "机型", "版本", "操作路径"])) return "环境与复现信息";
  if (includesAny(text, ["7 个工单", "很多人", "大促", "灰度", "延期", "录单"])) return "业务影响范围";
  if (includesAny(text, ["点击", "提交", "刷新", "登录", "勾选"])) return "复现步骤";
  return "关键片段";
}

function pickEvidence(turns) {
  return turns
    .map((turn) => {
      let score = 1;
      score += includesAny(turn.content, evidenceWords) ? 2.4 : 0;
      score += includesAny(turn.content, reproWords) ? 1.6 : 0;
      score += includesAny(turn.content, blockingWords) ? 2.6 : 0;
      score += includesAny(turn.content, resolutionWords) ? 1.8 : 0;
      score += includesAny(turn.content, negativeWords) ? 1.4 : 0;
      return { ...turn, score };
    })
    .sort((left, right) => right.score - left.score || left.index - right.index)
    .slice(0, 5)
    .sort((left, right) => left.index - right.index)
    .map((turn) => ({
      reason: evidenceReason(turn.content),
      role: turn.roleLabel,
      text: turn.content
    }));
}

function buildLikelyCauses(issues, fullText) {
  const causes = [];

  if (issues.some((item) => item.name === "支付状态异常")) {
    causes.push("支付回调成功后，订单状态更新或消息消费链路没有正确闭环。");
    causes.push("订单状态机存在超时重试、幂等处理或异步落库延迟。");
  }

  if (issues.some((item) => item.name === "权限 / 角色异常")) {
    causes.push("角色配置已更新，但 token claim、权限缓存或网关映射仍是旧值。");
    causes.push("新角色发布后没有触发完整的权限刷新链路。");
  }

  if (issues.some((item) => item.name === "前端卡死 / 性能阻塞")) {
    causes.push("提交前执行了过重的同步校验或对象序列化，阻塞了主线程。");
    causes.push("移动端端侧性能较弱，重复点击或重复校验放大了问题。");
  }

  if (/接口|500|状态码|超时/.test(fullText)) {
    causes.push("接口层可能存在超时、重试或返回结构异常，需要联动日志核查。");
  }

  if (!causes.length) {
    causes.push("当前线索不足，建议先补充日志、复现路径和影响范围。");
  }

  return unique(causes).slice(0, 3);
}

function buildFixSuggestions(metrics, issues, fullText) {
  const suggestions = [];

  if (metrics.contextScore < 72) suggestions.push("补充版本、机型、录屏、日志和稳定复现步骤，再进入根因定位。");

  if (issues.some((item) => item.name === "支付状态异常")) {
    suggestions.push("优先核对支付回调、订单状态机、消息消费幂等和落库时序。");
  }

  if (issues.some((item) => item.name === "权限 / 角色异常")) {
    suggestions.push("检查角色发布后是否触发权限缓存刷新、token 续签和网关映射更新。");
  }

  if (issues.some((item) => item.name === "前端卡死 / 性能阻塞")) {
    suggestions.push("优先排查前端主线程长任务、重复校验和提交前同步计算。");
  }

  if (issues.some((item) => item.name === "发布回归风险") || /灰度|回滚|热修/.test(fullText)) {
    suggestions.push("同步准备热修 / 回滚预案，并尽早和测试确认止血路径。");
  }

  if (state.mode === "coach") {
    suggestions.push("把这类问题的复现模板、日志模板和优先级判断沉淀成标准分诊 SOP。");
  }

  return unique(suggestions).slice(0, modeConfig[state.mode].suggestionDepth);
}

function buildRegressionChecklist(issues) {
  const items = [];

  if (issues.some((item) => item.name === "支付状态异常")) {
    items.push("验证支付成功后订单状态、库存、优惠券和消息消费是否一致更新。");
    items.push("补测重复回调、超时重试和补单场景下的幂等逻辑。");
  }

  if (issues.some((item) => item.name === "权限 / 角色异常")) {
    items.push("回归新角色、老角色、子账号、超级管理员四类权限边界。");
    items.push("验证缓存刷新、重新登录和 token 续签后权限是否生效。");
  }

  if (issues.some((item) => item.name === "前端卡死 / 性能阻塞")) {
    items.push("回归不同机型、不同浏览器和弱网环境下的提交流程。");
    items.push("补测重复点击、表单校验失败和大数据量提交场景。");
  }

  if (!items.length) {
    items.push("补测主流程、异常路径和最近一次相关发布范围。");
  }

  return unique(items).slice(0, 4);
}

function buildRecommendedReply(issues, severityScore, contextScore) {
  const severity = severityLabel(severityScore);
  const infoState = contextLabel(contextScore);
  const issueNames = issues.map((item) => item.name);

  let action = "我先帮您完成问题分诊，并确认影响范围、复现路径和责任模块。";
  let eta = "我会在 15 分钟内同步初步判断和下一步安排。";

  if (issueNames.includes("支付状态异常")) {
    action = "我先核对支付回调、订单状态和消息消费链路，确认是否需要热修或回滚。";
    eta = "我会在 10 分钟内同步初步结论，并给出是否需要紧急处理的判断。";
  } else if (issueNames.includes("权限 / 角色异常")) {
    action = "我先复现角色配置和登录流程，核对权限缓存、token claim 和网关映射。";
    eta = "我会尽快同步影响范围，并给出临时绕过方案或修复路径。";
  } else if (issueNames.includes("前端卡死 / 性能阻塞")) {
    action = "我先结合录屏、埋点和前端性能日志定位主线程阻塞点。";
    eta = "我会在 15 分钟内确认是否需要热修，并同步复现与修复建议。";
  }

  return `收到，这个问题当前分诊为 ${severity}，信息状态为“${infoState}”。${action}${eta}如果有新的录屏、日志或稳定复现步骤，也可以继续补到工单里，我会一并纳入判断。`;
}

function buildReport(summary, issues, metrics, impactItems, clues, causes, suggestions, regressions, reply) {
  return [
    "【分诊结论】",
    summary,
    "",
    "【问题分类】",
    issues.length ? issues.map((item) => `- ${item.name}（命中 ${item.hits} 项信号）`).join("\n") : "- 暂无分类",
    "",
    "【优先级建议】",
    `- 分诊得分：${metrics.triageScore}（${triageLabel(metrics.triageScore)}）`,
    `- 信息完整度：${metrics.contextScore}（${contextLabel(metrics.contextScore)}）`,
    `- 严重等级：${metrics.severityScore}（${severityLabel(metrics.severityScore)}）`,
    "",
    "【影响范围】",
    impactItems.map((item) => `- ${item}`).join("\n"),
    "",
    "【关键线索】",
    clues.length ? clues.map((item) => `- ${item.actor}：${item.text}`).join("\n") : "- 暂无关键线索",
    "",
    "【可能根因】",
    causes.map((item) => `- ${item}`).join("\n"),
    "",
    "【修复建议】",
    suggestions.map((item) => `- ${item}`).join("\n"),
    "",
    "【回归清单】",
    regressions.map((item) => `- ${item}`).join("\n"),
    "",
    "【推荐同步话术】",
    reply
  ].join("\n");
}

function buildTraceEntries(metrics, issues, impactItems, clues, causes, regressions, reply) {
  return [
    {
      index: "01",
      agent: "受理 Agent",
      status: "success",
      summary: issues.length ? issues.map((item) => item.name).join(" / ") : "未识别出明确问题分类",
      detail: `影响范围：${impactItems[0] || "待补充"}`
    },
    {
      index: "02",
      agent: "分类 Agent",
      status: issues.length ? "success" : "warning",
      summary: issues.length ? `输出 ${issues.length} 个分类候选` : "分类线索不足",
      detail: `分诊得分 ${metrics.triageScore}`
    },
    {
      index: "03",
      agent: "复现 Agent",
      status: metrics.reproScore >= 70 ? "success" : "warning",
      summary: metrics.reproScore >= 70 ? "复现路径基本清晰" : "仍需补充稳定复现路径",
      detail: `复现确定性 ${metrics.reproScore}`
    },
    {
      index: "04",
      agent: "根因 Agent",
      status: metrics.rootCauseScore >= 68 ? "success" : "warning",
      summary: causes[0],
      detail: `根因可定位性 ${metrics.rootCauseScore}`
    },
    {
      index: "05",
      agent: "回归 Agent",
      status: metrics.regressionScore >= 70 ? "success" : "warning",
      summary: `生成 ${regressions.length} 条回归检查项`,
      detail: clues.length ? `抽取 ${clues.length} 条关键线索` : "暂无关键线索"
    },
    {
      index: "06",
      agent: "总结 Agent",
      status: metrics.severityScore >= 88 ? "danger" : "success",
      summary: `形成 ${severityLabel(metrics.severityScore)} 的分诊结论`,
      detail: reply
    }
  ];
}

function renderCompactItems(container, items, fallbackText, mapper) {
  if (!items.length) {
    container.innerHTML = `<div class="empty-block">${fallbackText}</div>`;
    return;
  }

  container.innerHTML = items.map(mapper).join("");
}

function renderIssues(issues) {
  renderCompactItems(
    issueListEl,
    issues,
    "暂无分类",
    (item) => `
      <article class="compact-item">
        <strong>${escapeHtml(item.name)}</strong>
        <p>${escapeHtml(item.description)}</p>
        <div class="compact-meta">
          <span class="score-badge">命中 ${item.hits}</span>
        </div>
      </article>
    `
  );
}

function renderClues(clues) {
  const labels = { high: "高优线索", medium: "中优线索", low: "一般线索" };
  renderCompactItems(
    riskListEl,
    clues,
    "暂无关键线索",
    (item) => `
      <article class="compact-item">
        <strong>${escapeHtml(item.text)}</strong>
        <div class="compact-meta">
          <span class="meta-badge">${escapeHtml(item.actor)}</span>
          <span class="severity-badge ${item.severity}">${labels[item.severity]}</span>
        </div>
      </article>
    `
  );
}

function renderSuggestions(suggestions) {
  renderCompactItems(
    suggestionListEl,
    suggestions,
    "暂无修复建议",
    (item) => `
      <article class="compact-item">
        <strong>${escapeHtml(item)}</strong>
      </article>
    `
  );
}

function renderRegressions(items) {
  renderCompactItems(
    escalationListEl,
    items,
    "暂无回归清单",
    (item) => `
      <article class="compact-item">
        <strong>${escapeHtml(item)}</strong>
      </article>
    `
  );
}

function renderEvidence(evidence) {
  renderCompactItems(
    evidenceListEl,
    evidence,
    "暂无证据片段",
    (item) => `
      <article class="compact-item">
        <strong>${escapeHtml(item.reason)}</strong>
        <p>${escapeHtml(item.role)}：${escapeHtml(item.text)}</p>
      </article>
    `
  );
}

function renderSignals(signals) {
  renderCompactItems(
    signalBoardEl,
    signals,
    "暂无评分",
    (item) => `
      <div class="signal-row">
        <div class="signal-head">
          <strong>${escapeHtml(item.label)}</strong>
          <span class="score-badge">${item.value}</span>
        </div>
        <div class="signal-track">
          <span class="signal-fill" style="width:${item.value}%"></span>
        </div>
        <p>${escapeHtml(item.hint)}</p>
      </div>
    `
  );
}

function renderTrace(entries) {
  const statusLabels = { success: "完成", warning: "关注", danger: "高危" };

  renderCompactItems(
    agentTraceEl,
    entries,
    "暂无运行记录",
    (entry) => `
      <article class="trace-item">
        <div class="trace-head">
          <strong>${escapeHtml(entry.agent)}</strong>
          <span class="trace-badge ${entry.status}">${statusLabels[entry.status]}</span>
        </div>
        <p>${escapeHtml(entry.summary)}</p>
        <div class="trace-meta">
          <span class="meta-badge">${escapeHtml(entry.detail)}</span>
        </div>
      </article>
    `
  );
}

function renderLane(entries) {
  renderCompactItems(
    agentLaneEl,
    entries,
    "暂无链路",
    (entry) => `
      <article class="lane-item">
        <div class="lane-head">
          <span class="lane-index">${entry.index}</span>
          <span class="trace-badge ${entry.status}">${escapeHtml(entry.agent)}</span>
        </div>
        <strong>${escapeHtml(entry.summary)}</strong>
      </article>
    `
  );
}

function renderTags(tags) {
  tagCloudEl.innerHTML = tags.length
    ? tags.map((tag) => `<span class="tag">${escapeHtml(tag)}</span>`).join("")
    : '<span class="tag placeholder-tag">等待标签</span>';
}

function updateModeAndSceneBadges() {
  sceneBadgeEl.textContent = samples[state.sample].label;
  modeBadgeEl.textContent = modeConfig[state.mode].label;
}

function setActiveTab(tab) {
  state.tab = tab;
  tabButtons.forEach((button) => {
    button.classList.toggle("active", button.dataset.tab === tab);
  });
  tabPanels.forEach((panel) => {
    panel.classList.toggle("active", panel.id === `panel-${tab}`);
  });
}

function emptyDashboard(message) {
  turnCountEl.textContent = "0";
  turnMixEl.textContent = "提单方 0 / 研发 0";
  emotionScoreEl.textContent = "0";
  emotionHintEl.textContent = "等待分析";
  serviceScoreEl.textContent = "0";
  scoreHintEl.textContent = "等待分析";
  riskScoreEl.textContent = "0";
  riskHintEl.textContent = "等待分析";
  summaryMetaEl.textContent = "尚未开始分诊";
  summaryOutputEl.className = "summary-text empty-text";
  summaryOutputEl.textContent = message;
  renderTags([]);
  renderIssues([]);
  renderClues([]);
  renderSuggestions([]);
  renderRegressions([]);
  renderEvidence([]);
  renderSignals([]);
  renderTrace([]);
  renderLane([]);
  replyPreviewEl.textContent = "等待生成推荐同步话术";
  reportPreviewEl.textContent = "等待生成分诊报告";
}

function analyzeTranscript() {
  const rawText = normalizeText(documentInput.value);
  const turns = parseTranscript(rawText);

  if (!rawText || turns.length < 4) {
    emptyDashboard("请补充至少 4 轮以上的工单记录，再开始分诊。");
    return;
  }

  const customerTurns = turns.filter((turn) => turn.speaker === "customer");
  const agentTurns = turns.filter((turn) => turn.speaker === "agent");
  const fullText = turns.map((turn) => turn.content).join(" ");

  const issues = analyzeIssues(fullText);
  const evidenceCount = countHits(fullText, evidenceWords);
  const reproCount = countHits(fullText, reproWords);
  const blockingCount = countHits(fullText, blockingWords);
  const empathyCount = agentTurns.reduce((total, turn) => total + countHits(turn.content, empathyWords), 0);
  const ownershipCount = agentTurns.reduce((total, turn) => total + countHits(turn.content, ownershipWords), 0);
  const timingCount = agentTurns.reduce((total, turn) => total + countHits(turn.content, timingWords), 0);
  const resolutionCount = agentTurns.reduce((total, turn) => total + countHits(turn.content, resolutionWords), 0);
  const riskyAgentCount = agentTurns.reduce((total, turn) => total + countHits(turn.content, riskyAgentWords), 0);
  const negativeCount = customerTurns.reduce((total, turn) => total + countHits(turn.content, negativeWords), 0);
  const missingInfoPenalty = evidenceCount === 0 ? 2 : 0;

  const contextScore = clamp(34 + evidenceCount * 9 + reproCount * 6 + timingCount * 4 - missingInfoPenalty * 8, 18, 98);
  const triageScore = clamp(
    Math.round(
      42 +
        empathyCount * 6 +
        ownershipCount * 7 +
        timingCount * 6 +
        resolutionCount * 6 +
        evidenceCount * 4 +
        reproCount * 3 -
        riskyAgentCount * 10 +
        modeConfig[state.mode].scoreBias
    ),
    26,
    97
  );
  const severityScore = clamp(
    24 +
      negativeCount * 7 +
      blockingCount * 10 +
      (issues.some((item) => item.name === "支付状态异常") ? 12 : 0) +
      (issues.some((item) => item.name === "权限 / 角色异常") ? 10 : 0) +
      (issues.some((item) => item.name === "前端卡死 / 性能阻塞") ? 12 : 0) +
      (issues.some((item) => item.name === "发布回归风险") ? 14 : 0),
    16,
    96
  );

  const metrics = {
    contextScore,
    triageScore,
    severityScore,
    reproScore: clamp(30 + reproCount * 12 + evidenceCount * 6, 18, 96),
    rootCauseScore: clamp(32 + evidenceCount * 8 + issues.length * 10 + resolutionCount * 5, 18, 96),
    regressionScore: clamp(35 + issues.length * 10 + blockingCount * 6 + timingCount * 5, 18, 96)
  };

  const impactItems = buildImpactSummary(fullText, issues, severityScore);
  const clues = extractKeyClues(turns);
  const evidence = pickEvidence(turns);
  const causes = buildLikelyCauses(issues, fullText);
  const suggestions = buildFixSuggestions(metrics, issues, fullText);
  const regressions = buildRegressionChecklist(issues);
  const reply = buildRecommendedReply(issues, severityScore, contextScore);
  const traceEntries = buildTraceEntries(metrics, issues, impactItems, clues, causes, regressions, reply);

  const leadingIssue = issues.length ? issues[0].name : "一般缺陷";
  const summary = `本次工单主要集中在${leadingIssue}。当前线索显示${impactItems[0] || "已有一定业务影响"}，信息完整度为“${contextLabel(contextScore)}”，建议按照 ${severityLabel(severityScore)} 处理，并优先围绕${causes[0]}展开定位。`;
  const tags = unique([
    ...(issues.length ? issues.map((item) => item.name) : ["通用缺陷"]),
    contextLabel(contextScore),
    severityLabel(severityScore)
  ]).slice(0, 5);
  const report = buildReport(summary, issues, metrics, impactItems, clues, causes, suggestions, regressions, reply);

  turnCountEl.textContent = String(turns.length);
  turnMixEl.textContent = `提单方 ${customerTurns.length} / 研发 ${agentTurns.length}`;
  emotionScoreEl.textContent = String(contextScore);
  emotionHintEl.textContent = contextLabel(contextScore);
  serviceScoreEl.textContent = String(triageScore);
  scoreHintEl.textContent = triageLabel(triageScore);
  riskScoreEl.textContent = String(severityScore);
  riskHintEl.textContent = severityLabel(severityScore);
  summaryMetaEl.textContent = `${modeConfig[state.mode].label} · ${turns.length} 轮记录`;
  summaryOutputEl.className = "summary-text";
  summaryOutputEl.textContent = summary;

  renderTags(tags);
  renderIssues(issues);
  renderClues(clues);
  renderSuggestions(suggestions);
  renderRegressions(regressions);
  renderEvidence(evidence);
  renderSignals([
    {
      label: "信息完整度",
      value: metrics.contextScore,
      hint: contextLabel(metrics.contextScore)
    },
    {
      label: "复现确定性",
      value: metrics.reproScore,
      hint: metrics.reproScore >= 72 ? "复现路径较清晰" : "建议补稳定复现步骤"
    },
    {
      label: "根因可定位性",
      value: metrics.rootCauseScore,
      hint: metrics.rootCauseScore >= 72 ? "已具备初步定位条件" : "仍需补充日志或模块线索"
    },
    {
      label: "回归准备度",
      value: metrics.regressionScore,
      hint: metrics.regressionScore >= 72 ? "已可整理回归范围" : "回归边界仍需细化"
    }
  ]);
  renderTrace(traceEntries);
  renderLane(traceEntries);
  replyPreviewEl.textContent = reply;
  reportPreviewEl.textContent = report;
}

function setSample(sampleKey) {
  state.sample = sampleKey;
  sampleButtons.forEach((button) => {
    button.classList.toggle("active", button.dataset.sample === sampleKey);
  });
  updateModeAndSceneBadges();
}

function setMode(modeKey) {
  state.mode = modeKey;
  modeButtons.forEach((button) => {
    button.classList.toggle("active", button.dataset.mode === modeKey);
  });
  updateModeAndSceneBadges();
}

function loadCurrentSample() {
  documentInput.value = samples[state.sample].text;
  analyzeTranscript();
}

function clearTranscript() {
  documentInput.value = "";
  emptyDashboard("点击“运行工作流”后，这里会生成一段简洁的分诊结论。");
}

async function copyText(text, onSuccess, onFail) {
  if (!text || text.startsWith("等待生成")) {
    return;
  }

  try {
    await navigator.clipboard.writeText(text);
    onSuccess();
  } catch {
    onFail();
  }
}

sampleButtons.forEach((button) => {
  button.addEventListener("click", () => setSample(button.dataset.sample));
});

modeButtons.forEach((button) => {
  button.addEventListener("click", () => {
    setMode(button.dataset.mode);
    if (normalizeText(documentInput.value)) {
      analyzeTranscript();
    }
  });
});

tabButtons.forEach((button) => {
  button.addEventListener("click", () => setActiveTab(button.dataset.tab));
});

loadSampleButton.addEventListener("click", loadCurrentSample);
clearButton.addEventListener("click", clearTranscript);
analyzeButton.addEventListener("click", analyzeTranscript);

copyReplyButton.addEventListener("click", () => {
  copyText(
    replyPreviewEl.textContent,
    () => {
      scoreHintEl.textContent = "推荐话术已复制";
    },
    () => {
      scoreHintEl.textContent = "复制失败";
    }
  );
});

copyReportButton.addEventListener("click", () => {
  copyText(
    reportPreviewEl.textContent,
    () => {
      riskHintEl.textContent = "分诊报告已复制";
    },
    () => {
      riskHintEl.textContent = "复制失败";
    }
  );
});

documentInput.addEventListener("input", () => {
  if (!normalizeText(documentInput.value)) {
    emptyDashboard("点击“运行工作流”后，这里会生成一段简洁的分诊结论。");
  }
});

setSample(state.sample);
setMode(state.mode);
setActiveTab(state.tab);
loadCurrentSample();
