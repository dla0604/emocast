import type { ExperimentVariant } from "./experiments";

export interface ExperimentAnalyticsEvent {
  event: "experiment_exposure" | "experiment_conversion";
  experiment_key: string;
  variant: ExperimentVariant;
  anonymous_user_id: string;
  occurred_at: string;
}

export type ExperimentAnalyticsEventInput = Omit<
  ExperimentAnalyticsEvent,
  "occurred_at"
>;

type AnalyticsWindow = Window & {
  dataLayer?: Array<Record<string, string>>;
};

export function hasExperimentAnalyticsSink(): boolean {
  return (
    typeof window !== "undefined" &&
    Array.isArray((window as AnalyticsWindow).dataLayer)
  );
}

export function trackExperimentEvent(event: ExperimentAnalyticsEventInput): void {
  if (typeof window === "undefined") {
    return;
  }

  const payload = { ...event, occurred_at: new Date().toISOString() };
  window.dispatchEvent(new CustomEvent("emocast:analytics", { detail: payload }));
  (window as AnalyticsWindow).dataLayer?.push(payload);
}
