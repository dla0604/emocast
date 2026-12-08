import { afterEach, describe, expect, it, vi } from "vitest";
import { isFeatureEnabled } from "./featureFlags";

afterEach(() => {
  vi.unstubAllEnvs();
});

describe("feature flags", () => {
  it("enables the default flags when no environment overrides are set", () => {
    expect(isFeatureEnabled("emotionLabels", "user-1", "development")).toBe(true);
    expect(isFeatureEnabled("segmentCount", "user-1", "development")).toBe(true);
    expect(isFeatureEnabled("speechPlayback", "user-1", "development")).toBe(true);
  });

  it("can disable a feature flag through an environment variable", () => {
    vi.stubEnv("VITE_FF_SEGMENT_COUNT", "false");

    expect(isFeatureEnabled("segmentCount", "user-1", "production")).toBe(false);
  });

  it("limits a flag to configured environments and target users", () => {
    vi.stubEnv("VITE_FF_EMOTION_LABELS_ENVIRONMENTS", "production, preview");
    vi.stubEnv("VITE_FF_EMOTION_LABELS_USERS", "user-1, user-2");

    expect(isFeatureEnabled("emotionLabels", "user-1", "production")).toBe(true);
    expect(isFeatureEnabled("emotionLabels", "user-3", "production")).toBe(false);
    expect(isFeatureEnabled("emotionLabels", "user-1", "development")).toBe(false);
  });

  it("uses the configured app environment when no environment is provided", () => {
    vi.stubEnv("VITE_FF_SEGMENT_COUNT_ENVIRONMENTS", "preview");
    vi.stubEnv("VITE_APP_ENV", "preview");

    expect(isFeatureEnabled("segmentCount", "user-1")).toBe(true);
  });

  it("rejects invalid boolean values instead of silently enabling a flag", () => {
    vi.stubEnv("VITE_FF_SPEECH_PLAYBACK", "sometimes");

    expect(() => isFeatureEnabled("speechPlayback", "user-1")).toThrow(
      'VITE_FF_SPEECH_PLAYBACK must be "true" or "false".',
    );
  });
});
