const FLAG_NAMES = {
  emotionLabels: "EMOTION_LABELS",
  segmentCount: "SEGMENT_COUNT",
  speechPlayback: "SPEECH_PLAYBACK",
  analyzeCtaExperiment: "ANALYZE_CTA_EXPERIMENT",
} as const;

export type FeatureFlag = keyof typeof FLAG_NAMES;

function readEnabled(name: string): boolean {
  const value = import.meta.env[`VITE_FF_${name}`]?.trim().toLowerCase();
  if (!value) {
    return true;
  }
  if (value === "true") {
    return true;
  }
  if (value === "false") {
    return false;
  }
  throw new Error(`VITE_FF_${name} must be "true" or "false".`);
}

function readList(name: string, suffix: "ENVIRONMENTS" | "USERS"): string[] {
  return (import.meta.env[`VITE_FF_${name}_${suffix}`] ?? "")
    .split(",")
    .map((value: string) => value.trim())
    .filter(Boolean);
}

export function isFeatureEnabled(
  flag: FeatureFlag,
  userId: string,
  environment = (
    import.meta.env.VITE_APP_ENV || import.meta.env.MODE
  ).trim(),
): boolean {
  const name = FLAG_NAMES[flag];
  if (!readEnabled(name)) {
    return false;
  }

  const environments = readList(name, "ENVIRONMENTS");
  if (environments.length > 0 && !environments.includes(environment)) {
    return false;
  }

  const users = readList(name, "USERS");
  return users.length === 0 || users.includes(userId);
}
