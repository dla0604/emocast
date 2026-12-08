# Analyze CTA copy experiment

## Status

The experiment is instrumented in the app but **not running yet**. The production analytics sink and actual start/end timestamps are not configured. `metrics.json` intentionally contains zero observations; these are not experiment results.

## Hypothesis and design

- **Hypothesis:** “문장 분석 시작” makes the next action clearer than “감정 분석하기” and increases successful analysis among exposed users.
- **Control:** “감정 분석하기”
- **Treatment:** “문장 분석 시작”
- **Assignment:** Existing anonymous ID, deterministic 50:50 assignment, and persisted variant.
- **Duration:** 14 full days from the production start timestamp.
- **Primary metric:** Unique users with a successful non-empty analysis divided by unique exposed users, by variant.
- **Guardrails:** Variant assignment remains stable; only successful analyses count as conversions; input text is never included in analytics events.

## Start requirements

The app emits `experiment_exposure` and `experiment_conversion` to the browser `emocast:analytics` event and an existing `window.dataLayer`. No Google Tag Manager, GA4 property, or other analytics sink is configured by this repository. Connect an approved analytics sink that consumes the data layer, verify the events in its debug view, then set `actualStartAt` and `actualEndAt` in `metrics.json` to the actual 14-day UTC window. Do not start the clock before production telemetry is verified.

The app only assigns an experiment variant when `window.dataLayer` is present; otherwise it keeps the control CTA and emits no experiment exposure. This prevents unmeasured visitors from being assigned before the approved sink is installed.

At the end of each week, export only aggregate exposed/converting user counts by variant to `metrics.json`; do not commit event-level IDs or text. The scheduled GitHub Actions workflow publishes a report artifact and job summary. The report is descriptive and does not claim statistical significance.

## Synthetic persona evaluation

`feedback.json` contains ten distinct LLM-simulated personas and their scenario feedback. These are generated evaluations, not ten recruited people, user quotes, or production analytics. A matching UI regression scenario for each persona lives in `src/lib/personaScenarios.ts` and is executed by Vitest.

The synthetic preferences split 5–5 between the variants. Main qualitative themes were clarity of the action, accessibility of the result, limits of emotion classification, and an explicit privacy explanation. The balanced result supports running the experiment, not choosing a winner.

The simulated task outcomes were 7 success and 3 partial; mean clarity was 3.7/5. These are model-generated estimates, not usability-study measurements.

## Reproducible report

```bash
npm run experiment:report
```

For a local JSON export of event rows, summarize only events in the configured time window without saving raw IDs:

```bash
node experiments/cta-copy-2026-12/report.mjs --events path/to/private-events.json
```

The generated report contains only aggregate counts. Keep raw exports outside the repository and delete them according to the analytics provider's retention policy.

See [`decision.md`](./decision.md) for the provisional Persevere decision and the criteria for a final decision.
