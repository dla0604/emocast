import {
  cleanup,
  fireEvent,
  render,
  screen,
  within,
} from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import App from "./App";
import type { ExperimentAnalyticsEvent } from "./lib/analytics";
import { ANALYZE_CTA_LABELS, getExperimentVariant } from "./lib/experiments";

afterEach(() => {
  cleanup();
  localStorage.clear();
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
  delete (window as Window & { dataLayer?: Array<Record<string, string>> }).dataLayer;
});

describe("EmoCast reading flow", () => {
  it("shows sentence emotion and dialogue labels after analysis", () => {
    render(<App />);
    fireEvent.change(screen.getByLabelText("읽고 싶은 글"), {
      target: { value: '그는 웃으며 말했다. "정말 좋아!"' },
    });
    fireEvent.click(
      screen.getByRole("button", { name: /감정 분석하기|문장 분석 시작/ }),
    );

    expect(screen.getByText("그는 웃으며 말했다.")).toBeInTheDocument();
    expect(screen.getByText('"정말 좋아!"')).toBeInTheDocument();
    expect(screen.getAllByText("기쁨")).toHaveLength(2);
    expect(screen.getByText("대화")).toBeInTheDocument();
  });

  it("speaks analyzed sentences with the mapped Korean style", () => {
    class MockUtterance {
      lang = "";
      rate = 1;
      pitch = 1;
      onend: (() => void) | null = null;
      onerror: (() => void) | null = null;

      constructor(readonly text: string) {}
    }

    const speak = vi.fn();
    const cancel = vi.fn();
    vi.stubGlobal("SpeechSynthesisUtterance", MockUtterance);
    Object.defineProperty(window, "speechSynthesis", {
      configurable: true,
      value: { speak, cancel },
    });

    render(<App />);
    fireEvent.change(screen.getByLabelText("읽고 싶은 글"), {
      target: { value: "정말 기뻤다!" },
    });
    fireEvent.click(
      screen.getByRole("button", { name: /감정 분석하기|문장 분석 시작/ }),
    );
    fireEvent.click(screen.getByRole("button", { name: "▶ 문장 듣기" }));

    expect(speak).toHaveBeenCalledOnce();
    const utterance = speak.mock.calls[0]?.[0] as MockUtterance;
    expect(utterance.text).toBe("정말 기뻤다!");
    expect(utterance.lang).toBe("ko-KR");
    expect(utterance.rate).toBe(1.08);
    expect(utterance.pitch).toBe(1.12);
  });

  it("hides playback controls when the feature flag is disabled", () => {
    vi.stubEnv("VITE_FF_SPEECH_PLAYBACK", "false");

    render(<App />);
    fireEvent.change(screen.getByLabelText("읽고 싶은 글"), {
      target: { value: "정말 기뻤다!" },
    });
    fireEvent.click(
      screen.getByRole("button", { name: /감정 분석하기|문장 분석 시작/ }),
    );

    expect(
      screen.queryByRole("button", { name: "▶ 문장 듣기" }),
    ).not.toBeInTheDocument();
  });

  it("can target emotion labels and the sentence count independently", () => {
    vi.stubEnv("VITE_FF_EMOTION_LABELS", "false");
    vi.stubEnv("VITE_FF_SEGMENT_COUNT", "false");

    render(<App />);
    fireEvent.change(screen.getByLabelText("읽고 싶은 글"), {
      target: { value: '"정말 좋아!"' },
    });
    fireEvent.click(
      screen.getByRole("button", { name: /감정 분석하기|문장 분석 시작/ }),
    );

    const segment = screen.getByRole("listitem");
    expect(within(segment).getByText('"정말 좋아!"')).toBeInTheDocument();
    expect(within(segment).getByText("대화")).toBeInTheDocument();
    expect(screen.queryByText("기쁨")).not.toBeInTheDocument();
    expect(screen.queryByText("1개 문장")).not.toBeInTheDocument();
  });

  it("tracks experiment exposure and analysis conversion with the same variant", () => {
    const userId = "analytics-user";
    localStorage.setItem("emocast.userId", userId);
    const events: ExperimentAnalyticsEvent[] = [];
    const onAnalytics = (event: Event) => {
      events.push((event as CustomEvent<ExperimentAnalyticsEvent>).detail);
    };
    const dataLayer: Array<Record<string, string>> = [];
    Object.defineProperty(window, "dataLayer", {
      configurable: true,
      value: dataLayer,
    });
    window.addEventListener("emocast:analytics", onAnalytics);

    render(<App />);
    const variant = getExperimentVariant("analyze-cta-copy", userId);
    const analyzeButton = screen.getByRole("button", {
      name: ANALYZE_CTA_LABELS[variant],
    });
    expect(analyzeButton).toBeInTheDocument();
    expect(events).toHaveLength(1);
    expect(events[0]?.event).toBe("experiment_exposure");

    fireEvent.change(screen.getByLabelText("읽고 싶은 글"), {
      target: { value: "정말 기뻤다!" },
    });
    fireEvent.click(analyzeButton);

    expect(events).toHaveLength(2);
    expect(events[1]?.event).toBe("experiment_conversion");
    expect(events[1]?.variant).toBe(events[0]?.variant);
    expect(events[1]?.anonymous_user_id).toBe(userId);
    expect(Date.parse(events[0]!.occurred_at)).not.toBeNaN();
    expect(events[1]).not.toHaveProperty("text");
    expect(dataLayer).toEqual(events);

    window.removeEventListener("emocast:analytics", onAnalytics);
  });

  it("keeps the control CTA and does not assign users without an analytics sink", () => {
    const userId = "untracked-user";
    localStorage.setItem("emocast.userId", userId);
    const events: ExperimentAnalyticsEvent[] = [];
    const onAnalytics = (event: Event) => {
      events.push((event as CustomEvent<ExperimentAnalyticsEvent>).detail);
    };
    window.addEventListener("emocast:analytics", onAnalytics);

    render(<App />);

    expect(
      screen.getByRole("button", { name: ANALYZE_CTA_LABELS.control }),
    ).toBeInTheDocument();
    expect(
      localStorage.getItem(
        `emocast.experiment.analyze-cta-copy.${encodeURIComponent(userId)}`,
      ),
    ).toBeNull();
    expect(events).toHaveLength(0);
    window.removeEventListener("emocast:analytics", onAnalytics);
  });

  it("does not count an empty submission as an experiment conversion", () => {
    localStorage.setItem("emocast.userId", "empty-submission-user");
    Object.defineProperty(window, "dataLayer", {
      configurable: true,
      value: [],
    });
    const events: ExperimentAnalyticsEvent[] = [];
    const onAnalytics = (event: Event) => {
      events.push((event as CustomEvent<ExperimentAnalyticsEvent>).detail);
    };
    window.addEventListener("emocast:analytics", onAnalytics);

    render(<App />);
    fireEvent.click(
      screen.getByRole("button", { name: /감정 분석하기|문장 분석 시작/ }),
    );

    expect(events.map(({ event }) => event)).toEqual(["experiment_exposure"]);
    window.removeEventListener("emocast:analytics", onAnalytics);
  });
});
