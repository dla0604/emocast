import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import App from "./App";
import { personaScenarios } from "./lib/personaScenarios";

afterEach(() => {
  cleanup();
  localStorage.clear();
});

describe("LLM persona usability scenarios", () => {
  it.each(personaScenarios)("$persona can complete the scenario", (scenario) => {
    render(<App />);
    fireEvent.change(screen.getByLabelText("읽고 싶은 글"), {
      target: { value: scenario.input },
    });
    fireEvent.click(
      screen.getByRole("button", { name: /감정 분석하기|문장 분석 시작/ }),
    );

    const segments = screen.getAllByRole("listitem");
    expect(segments).toHaveLength(scenario.expectedSegments.length);
    scenario.expectedSegments.forEach((expected, index) => {
      const segment = within(segments[index]!);
      expect(segment.getByText(expected.text)).toBeInTheDocument();
      expect(segment.getByText(expected.emotion)).toBeInTheDocument();
      expect(segment.getByText(expected.kind)).toBeInTheDocument();
    });
  });
});
