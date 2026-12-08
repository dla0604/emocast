import { afterEach, describe, expect, it } from "vitest";
import {
  getAnonymousUserId,
  getExperimentVariant,
} from "./experiments";

afterEach(() => {
  localStorage.clear();
});

describe("experiment assignments", () => {
  it("persists one anonymous user ID for future sessions", () => {
    const userId = getAnonymousUserId();

    expect(userId).toBeTruthy();
    expect(getAnonymousUserId()).toBe(userId);
    expect(localStorage.getItem("emocast.userId")).toBe(userId);
  });

  it("keeps a user's variant stable and stores the assignment", () => {
    const first = getExperimentVariant("analyze-cta-copy", "stable-user");

    expect(getExperimentVariant("analyze-cta-copy", "stable-user")).toBe(first);
    expect(
      localStorage.getItem("emocast.experiment.analyze-cta-copy.stable-user"),
    ).toBe(first);
  });

  it("assigns users across both experiment variants", () => {
    const variants = new Set(
      Array.from({ length: 20 }, (_, index) =>
        getExperimentVariant("analyze-cta-copy", `user-${index}`),
      ),
    );

    expect(variants).toEqual(new Set(["control", "treatment"]));
  });
});
