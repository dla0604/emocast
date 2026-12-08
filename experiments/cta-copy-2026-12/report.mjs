import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const metricsPath = new URL("./metrics.json", import.meta.url);

function isValidCount(value) {
  return Number.isInteger(value) && value >= 0;
}

function validateMetrics(metrics) {
  if (
    !metrics ||
    typeof metrics.experimentKey !== "string" ||
    !Number.isInteger(metrics.plannedWindowDays) ||
    metrics.plannedWindowDays < 1
  ) {
    throw new TypeError("Experiment metrics metadata is invalid.");
  }

  for (const variant of ["control", "treatment"]) {
    const counts = metrics[variant];
    if (
      !counts ||
      !isValidCount(counts.exposedUsers) ||
      !isValidCount(counts.convertedUsers) ||
      counts.convertedUsers > counts.exposedUsers
    ) {
      throw new TypeError(`Invalid ${variant} exposure or conversion counts.`);
    }
  }
}

export function summarizeExperimentEvents(events, window) {
  const start = Date.parse(window.startInclusive);
  const end = Date.parse(window.endExclusive);
  if (
    !Array.isArray(events) ||
    !window.experimentKey ||
    !Number.isFinite(start) ||
    !Number.isFinite(end) ||
    start >= end
  ) {
    throw new TypeError("Experiment events or collection window is invalid.");
  }

  const exposures = { control: new Map(), treatment: new Map() };
  const conversions = { control: new Set(), treatment: new Set() };
  const relevantEvents = events
    .filter((event) => event?.experiment_key === window.experimentKey)
    .map((event) => {
      const timestamp = Date.parse(event.occurred_at);
      if (
        !Number.isFinite(timestamp) ||
        !["control", "treatment"].includes(event.variant) ||
        typeof event.anonymous_user_id !== "string" ||
        event.anonymous_user_id.length === 0
      ) {
        throw new TypeError("An experiment event is missing valid attribution fields.");
      }
      return { ...event, timestamp };
    })
    .filter((event) => event.timestamp >= start && event.timestamp < end)
    .sort((left, right) => left.timestamp - right.timestamp);

  for (const event of relevantEvents) {
    const variantExposures = exposures[event.variant];
    if (event.event === "experiment_exposure") {
      if (!variantExposures.has(event.anonymous_user_id)) {
        variantExposures.set(event.anonymous_user_id, event.timestamp);
      }
    } else if (event.event === "experiment_conversion") {
      const firstExposure = variantExposures.get(event.anonymous_user_id);
      if (firstExposure !== undefined && event.timestamp >= firstExposure) {
        conversions[event.variant].add(event.anonymous_user_id);
      }
    }
  }

  return {
    control: {
      exposedUsers: exposures.control.size,
      convertedUsers: conversions.control.size,
    },
    treatment: {
      exposedUsers: exposures.treatment.size,
      convertedUsers: conversions.treatment.size,
    },
  };
}

function formatRate(counts) {
  if (counts.exposedUsers === 0) {
    return "Not available (no exposed users)";
  }
  return `${((counts.convertedUsers / counts.exposedUsers) * 100).toFixed(1)}%`;
}

export function renderExperimentReport(metrics) {
  validateMetrics(metrics);
  const controlRate =
    metrics.control.exposedUsers > 0
      ? metrics.control.convertedUsers / metrics.control.exposedUsers
      : null;
  const treatmentRate =
    metrics.treatment.exposedUsers > 0
      ? metrics.treatment.convertedUsers / metrics.treatment.exposedUsers
      : null;
  const lift =
    controlRate === null || treatmentRate === null
      ? "Not available (insufficient observations)"
      : `${((treatmentRate - controlRate) * 100).toFixed(1)} percentage points`;
  const status = !metrics.actualStartAt
    ? "Not started: production telemetry has not been verified."
    : metrics.actualEndAt
      ? "Window complete."
      : "Running: wait for the full 14-day window before deciding.";

  return [
    "# Analyze CTA copy experiment report",
    "",
    `- Status: ${status}`,
    `- Experiment: \`${metrics.experimentKey}\``,
    `- Planned duration: ${metrics.plannedWindowDays} days`,
    `- Actual start: ${metrics.actualStartAt ?? "not set"}`,
    `- Actual end: ${metrics.actualEndAt ?? "not set"}`,
    `- Data source: ${metrics.source}`,
    "",
    "| Variant | Exposed users | Converted users | Successful analysis rate |",
    "|---|---:|---:|---:|",
    `| Control | ${metrics.control.exposedUsers} | ${metrics.control.convertedUsers} | ${formatRate(metrics.control)} |`,
    `| Treatment | ${metrics.treatment.exposedUsers} | ${metrics.treatment.convertedUsers} | ${formatRate(metrics.treatment)} |`,
    "",
    `- Treatment minus control: ${lift}`,
    "- Rates are descriptive; review the sample size and uncertainty before making a rollout decision.",
    "- Counts are unique anonymous users. Input text and event-level identifiers are not included in this report.",
    "",
  ].join("\n");
}

function readOption(name) {
  const index = process.argv.indexOf(name);
  return index < 0 ? undefined : process.argv[index + 1];
}

function main() {
  const metrics = JSON.parse(readFileSync(metricsPath, "utf8"));
  const eventsPath = readOption("--events");
  if (eventsPath) {
    if (!metrics.actualStartAt) {
      throw new Error("Set actualStartAt before summarizing event exports.");
    }
    const events = JSON.parse(readFileSync(eventsPath, "utf8"));
    Object.assign(
      metrics,
      summarizeExperimentEvents(events, {
        experimentKey: metrics.experimentKey,
        startInclusive: metrics.actualStartAt,
        endExclusive: metrics.actualEndAt ?? new Date().toISOString(),
      }),
    );
    metrics.source = "private event export; aggregate only";
  }

  const report = renderExperimentReport(metrics);
  const outputPath = readOption("--output");
  if (outputPath) {
    writeFileSync(outputPath, report);
  } else {
    console.log(report);
  }
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  await main();
}
