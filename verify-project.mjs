import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";

const projectDir = process.cwd();
const requiredFiles = [
  "index.html",
  "app.js",
  "styles.css",
  "README.md",
  ".nojekyll",
  "UPLOAD_TO_GITHUB.md"
];

const checks = [];

function addCheck(name, passed, detail) {
  checks.push({ name, passed, detail });
}

function readFile(name) {
  return fs.readFileSync(path.join(projectDir, name), "utf8");
}

for (const file of requiredFiles) {
  const exists = fs.existsSync(path.join(projectDir, file));
  addCheck(`文件存在: ${file}`, exists, exists ? "OK" : "缺失");
}

const indexHtml = readFile("index.html");
const appJs = readFile("app.js");
const readme = readFile("README.md");
const uploadGuide = readFile("UPLOAD_TO_GITHUB.md");

addCheck(
  "HTML 引用了样式文件",
  indexHtml.includes('./styles.css') || indexHtml.includes("./styles.css"),
  "index.html -> styles.css"
);

addCheck(
  "HTML 引用了主脚本",
  indexHtml.includes('./app.js') || indexHtml.includes("./app.js"),
  "index.html -> app.js"
);

const requiredIds = [
  "documentInput",
  "turnCount",
  "summaryOutput",
  "issueList",
  "riskList",
  "suggestionList",
  "replyPreview",
  "agentTrace",
  "reportPreview"
];

for (const id of requiredIds) {
  addCheck(`关键节点存在: #${id}`, indexHtml.includes(`id="${id}"`), `检查 DOM id ${id}`);
}

const sampleKeys = [...appJs.matchAll(/^\s{2}([a-zA-Z0-9_]+):\s*\{\s*$/gm)]
  .map((match) => match[1])
  .filter((key) => ["paymentState", "rolePermission", "mobileFreeze"].includes(key));

const sampleButtons = [...indexHtml.matchAll(/data-sample="([^"]+)"/g)].map((match) => match[1]);
const sampleSetsMatch =
  sampleKeys.length === sampleButtons.length &&
  sampleKeys.every((key) => sampleButtons.includes(key));

addCheck(
  "样例场景和按钮映射一致",
  sampleSetsMatch,
  `app.js: ${sampleKeys.join(", ")} | index.html: ${sampleButtons.join(", ")}`
);

try {
  new vm.Script(appJs);
  addCheck("app.js 语法检查", true, "vm.Script parse OK");
} catch (error) {
  addCheck("app.js 语法检查", false, error.message);
}

const featureKeywords = [
  "支付成功但订单未更新",
  "管理员角色权限失效",
  "移动端提交后卡死",
  "Agent Trace",
  "回归清单",
  "分诊报告"
];

for (const keyword of featureKeywords) {
  addCheck(`关键文案存在: ${keyword}`, indexHtml.includes(keyword) || appJs.includes(keyword), keyword);
}

addCheck(
  "README 标题正确",
  readme.startsWith("# IssuePilot Multi-Agent Bug 工单分诊台"),
  "README.md 标题"
);

addCheck(
  "上传教程包含 Pages 步骤",
  uploadGuide.includes("GitHub Pages") || uploadGuide.includes("Pages"),
  "UPLOAD_TO_GITHUB.md"
);

const passedCount = checks.filter((item) => item.passed).length;
const totalCount = checks.length;
const failed = checks.filter((item) => !item.passed);

const lines = [
  "IssuePilot Project Verification Report",
  `Project Dir: ${projectDir}`,
  `Result: ${passedCount}/${totalCount} passed`,
  ""
];

for (const item of checks) {
  lines.push(`[${item.passed ? "PASS" : "FAIL"}] ${item.name} - ${item.detail}`);
}

if (failed.length) {
  lines.push("");
  lines.push("Failed Checks:");
  for (const item of failed) {
    lines.push(`- ${item.name}: ${item.detail}`);
  }
} else {
  lines.push("");
  lines.push("All checks passed.");
}

const reportText = lines.join("\n");
const reportPath = path.join(projectDir, "VERIFY_REPORT.txt");
fs.writeFileSync(reportPath, reportText, "utf8");
console.log(reportText);
