export interface ExperimentEventRecord {
  event: "experiment_exposure" | "experiment_conversion";
  experiment_key: string;
  variant: "control" | "treatment";
  anonymous_user_id: string;
  occurred_at: string;
}

export interface ExperimentCollectionWindow {
  experimentKey: string;
  startInclusive: string;
  endExclusive: string;
}

export interface VariantCounts {
  exposedUsers: number;
  convertedUsers: number;
}

export interface ExperimentMetrics {
  experimentKey: string;
  plannedWindowDays: number;
  actualStartAt: string | null;
  actualEndAt: string | null;
  source: string;
  control: VariantCounts;
  treatment: VariantCounts;
}

export function summarizeExperimentEvents(
  events: ExperimentEventRecord[],
  window: ExperimentCollectionWindow,
): Pick<ExperimentMetrics, "control" | "treatment">;

export function renderExperimentReport(metrics: ExperimentMetrics): string;
