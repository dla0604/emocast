import { describe, expect, it } from "vitest";
import {
  renderExperimentReport,
  summarizeExperimentEvents,
} from "../../experiments/cta-copy-2026-12/report.mjs";

const window = {
  experimentKey: "analyze-cta-copy",
  startInclusive: "2026-12-08T00:00:00.000Z",
  endExclusive: "2026-12-22T00:00:00.000Z",
};

function event(
  eventName: "experiment_exposure" | "experiment_conversion",
  userId: string,
  variant: "control" | "treatment",
  occurredAt: string,
) {
  return {
    event: eventName,
    experiment_key: window.experimentKey,
    variant,
    anonymous_user_id: userId,
    occurred_at: occurredAt,
  };
}

describe("experiment report", () => {
  it("counts unique exposed and converted users within the configured window", () => {
    const metrics = summarizeExperimentEvents(
      [
        event("experiment_conversion", "control-1", "control", "2026-12-09T12:00:00Z"),
        event("experiment_exposure", "control-1", "control", "2026-12-09T10:00:00Z"),
        event("experiment_exposure", "control-1", "control", "2026-12-10T10:00:00Z"),
        event("experiment_exposure", "control-2", "control", "2026-12-11T10:00:00Z"),
        event("experiment_exposure", "treatment-1", "treatment", "2026-12-12T10:00:00Z"),
        event("experiment_conversion", "treatment-1", "treatment", "2026-12-12T11:00:00Z"),
        event("experiment_exposure", "outside", "treatment", "2026-12-22T00:00:00Z"),
      ],
      window,
    );

    expect(metrics).toEqual({
      control: { exposedUsers: 2, convertedUsers: 1 },
      treatment: { exposedUsers: 1, convertedUsers: 1 },
    });
  });

  it("does not count a conversion without a prior exposure in that variant", () => {
    const metrics = summarizeExperimentEvents(
      [
        event("experiment_exposure", "person-1", "control", "2026-12-09T10:00:00Z"),
        event("experiment_conversion", "person-1", "treatment", "2026-12-09T11:00:00Z"),
      ],
      window,
    );

    expect(metrics.treatment).toEqual({ exposedUsers: 0, convertedUsers: 0 });
  });

  it("rejects malformed attribution data for the target experiment", () => {
    expect(() =>
      summarizeExperimentEvents(
        [
          {
            ...event("experiment_exposure", "person-1", "control", "2026-12-09T10:00:00Z"),
            occurred_at: "invalid",
          },
        ],
        window,
      ),
    ).toThrow("An experiment event is missing valid attribution fields.");
  });

  it("reports missing observations instead of presenting a zero conversion rate", () => {
    const report = renderExperimentReport({
      experimentKey: "analyze-cta-copy",
      plannedWindowDays: 14,
      actualStartAt: null,
      actualEndAt: null,
      source: "not-configured",
      control: { exposedUsers: 0, convertedUsers: 0 },
      treatment: { exposedUsers: 0, convertedUsers: 0 },
    });

    expect(report).toContain("Not started");
    expect(report).toContain("Not available (no exposed users)");
    expect(report).toContain("Not available (insufficient observations)");
  });

  it("rejects impossible aggregate counts", () => {
    expect(() =>
      renderExperimentReport({
        experimentKey: "analyze-cta-copy",
        plannedWindowDays: 14,
        actualStartAt: null,
        actualEndAt: null,
        source: "manual",
        control: { exposedUsers: 2, convertedUsers: 3 },
        treatment: { exposedUsers: 0, convertedUsers: 0 },
      }),
    ).toThrow("Invalid control exposure or conversion counts.");
  });
});
