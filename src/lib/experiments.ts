export const ANALYZE_CTA_EXPERIMENT = "analyze-cta-copy";

export type ExperimentVariant = "control" | "treatment";

export const ANALYZE_CTA_LABELS: Record<ExperimentVariant, string> = {
  control: "감정 분석하기",
  treatment: "문장 분석 시작",
};

const USER_ID_STORAGE_KEY = "emocast.userId";
const ASSIGNMENT_STORAGE_PREFIX = "emocast.experiment";

let fallbackUserId: string | undefined;

function createAnonymousUserId(): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return crypto.randomUUID();
  }
  return `anon-${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`;
}

export function getAnonymousUserId(): string {
  if (typeof window === "undefined") {
    fallbackUserId ??= createAnonymousUserId();
    return fallbackUserId;
  }

  try {
    const storedUserId = window.localStorage.getItem(USER_ID_STORAGE_KEY);
    if (storedUserId) {
      return storedUserId;
    }

    const userId = createAnonymousUserId();
    window.localStorage.setItem(USER_ID_STORAGE_KEY, userId);
    return userId;
  } catch {
    fallbackUserId ??= createAnonymousUserId();
    return fallbackUserId;
  }
}

function hash(value: string): number {
  let result = 2166136261;
  for (let index = 0; index < value.length; index += 1) {
    result ^= value.charCodeAt(index);
    result = Math.imul(result, 16777619);
  }
  return result >>> 0;
}

function assignVariant(experiment: string, userId: string): ExperimentVariant {
  return hash(`${experiment}:${userId}`) % 100 < 50 ? "control" : "treatment";
}

export function getExperimentVariant(
  experiment: string,
  userId: string,
): ExperimentVariant {
  const storageKey = `${ASSIGNMENT_STORAGE_PREFIX}.${experiment}.${encodeURIComponent(userId)}`;

  try {
    const storedVariant = window.localStorage.getItem(storageKey);
    if (storedVariant === "control" || storedVariant === "treatment") {
      return storedVariant;
    }

    const variant = assignVariant(experiment, userId);
    window.localStorage.setItem(storageKey, variant);
    return variant;
  } catch {
    return assignVariant(experiment, userId);
  }
}
