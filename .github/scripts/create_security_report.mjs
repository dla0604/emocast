import { appendFileSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";

const readJson = (path) => {
  try {
    return { value: JSON.parse(readFileSync(path, "utf8")), error: null };
  } catch (error) {
    if (error.code === "ENOENT") {
      return { value: null, error: "report file was not created" };
    }
    if (error instanceof SyntaxError) {
      return { value: null, error: "scanner output was not valid JSON" };
    }
    throw error;
  }
};

const auditResult = readJson("npm-audit.json");
const snykResult = readJson("snyk.json");
const audit = auditResult.value;
const snyk = snykResult.value;
const auditValid =
  audit?.metadata?.vulnerabilities !== null &&
  typeof audit?.metadata?.vulnerabilities === "object";
const snykValid = Array.isArray(snyk?.vulnerabilities);
const auditCounts = auditValid ? audit.metadata.vulnerabilities : {};
const auditTotal = Object.values(auditCounts).reduce(
  (total, count) => total + (Number(count) || 0),
  0,
);
const snykVulnerabilities = snykValid ? snyk.vulnerabilities : [];
const snykCounts = snykVulnerabilities.reduce(
  (counts, vulnerability) => {
    const severity = vulnerability.severity ?? "unknown";
    counts[severity] = (counts[severity] ?? 0) + 1;
    return counts;
  },
  {},
);
const auditFailureMessage =
  auditResult.error ??
  audit?.error?.summary ??
  audit?.error?.message ??
  "scanner returned no vulnerability summary";
const snykFailureMessage =
  snykResult.error ??
  snyk?.error ??
  "scanner returned no vulnerability list";
const hasFindings = auditTotal > 0 || snykVulnerabilities.length > 0;
const highOrCritical =
  (Number(auditCounts.high) || 0) + (Number(auditCounts.critical) || 0) > 0 ||
  snykVulnerabilities.some((vulnerability) =>
    ["high", "critical"].includes(vulnerability.severity),
  );
const auditFailed = process.env.AUDIT_OUTCOME === "failure" && !auditValid;
const snykFailed =
  process.env.SNYK_ENABLED === "true" &&
  process.env.SNYK_OUTCOME === "failure" &&
  !snykValid;

const lines = [
  "# Dependency security scan",
  "",
  `Generated: ${new Date().toISOString()}`,
  "",
  `- npm audit: ${
    auditValid
      ? "completed"
      : auditFailureMessage
  }`,
  `- Snyk: ${
    process.env.SNYK_ENABLED === "true"
      ? snykValid
        ? "completed"
        : snykFailureMessage
      : "skipped (SNYK_TOKEN is not configured)"
  }`,
  "",
  "## npm audit",
  "",
  "| Severity | Count |",
  "| --- | ---: |",
  ...["critical", "high", "moderate", "low", "info"].map(
    (severity) => `| ${severity} | ${Number(auditCounts[severity]) || 0} |`,
  ),
  "",
  "## Snyk",
  "",
  "| Severity | Count |",
  "| --- | ---: |",
  ...["critical", "high", "medium", "low", "unknown"].map(
    (severity) => `| ${severity} | ${snykCounts[severity] ?? 0} |`,
  ),
  "",
  "## Findings",
  "",
];

const auditPackages = Object.entries(audit?.vulnerabilities ?? {});
for (const [name, vulnerability] of auditPackages.slice(0, 30)) {
  lines.push(
    `- npm: **${name}** — ${vulnerability.severity ?? "unknown"}; fix: ${
      vulnerability.fixAvailable ? "available" : "not reported"
    }`,
  );
}

for (const vulnerability of snykVulnerabilities.slice(0, 30)) {
  lines.push(
    `- Snyk: **${vulnerability.title ?? vulnerability.name ?? "Unknown issue"}** in \`${vulnerability.packageName ?? "unknown package"}\` — ${vulnerability.severity ?? "unknown"} (${vulnerability.url ?? vulnerability.id ?? "no reference"})`,
  );
}

if (!hasFindings) {
  lines.push("No dependency vulnerabilities were reported.");
}
if (auditFailed || snykFailed) {
  lines.push("", "One or more scanners failed; check the workflow logs.");
}

const reportPath = ".github/reports/SECURITY_SCAN_REPORT.md";
mkdirSync(dirname(reportPath), { recursive: true });
writeFileSync(reportPath, `${lines.join("\n")}\n`);

if (process.env.GITHUB_OUTPUT) {
  appendFileSync(
    process.env.GITHUB_OUTPUT,
    `has-findings=${hasFindings}\nfail-workflow=${highOrCritical || auditFailed || snykFailed}\n`,
  );
}
