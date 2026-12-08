import type { ExperimentVariant } from "./experiments";

export interface ExperimentAnalyticsEvent {
  event: "experiment_exposure" | "experiment_conversion";
  experiment_key: string;
  variant: ExperimentVariant;
  anonymous_user_id: string;
}

type AnalyticsWindow = Window & {
  dataLayer?: Array<Record<string, string>>;
};

export function trackExperimentEvent(event: ExperimentAnalyticsEvent): void {
  if (typeof window === "undefined") {
    return;
  }

  const payload = { ...event };
  window.dispatchEvent(new CustomEvent("emocast:analytics", { detail: payload }));
  (window as AnalyticsWindow).dataLayer?.push(payload);
}
