import { describe, expect, it } from "vitest";
import { analyzeText } from "./analyzeText";

describe("analyzeText", () => {
  it("splits sentences and marks dialogue and emotion labels", () => {
    expect(analyzeText('그는 웃으며 말했다. "정말 좋아!" 그녀는 눈물을 흘렸다.')).toEqual([
      {
        text: "그는 웃으며 말했다.",
        kind: "narration",
        style: { emotion: "joy", label: "기쁨", rate: 1.08, pitch: 1.12 },
      },
      {
        text: '"정말 좋아!"',
        kind: "dialogue",
        style: { emotion: "joy", label: "기쁨", rate: 1.08, pitch: 1.12 },
      },
      {
        text: "그녀는 눈물을 흘렸다.",
        kind: "narration",
        style: { emotion: "sadness", label: "슬픔", rate: 0.9, pitch: 0.88 },
      },
    ]);
  });

  it("returns no segments for empty or whitespace-only input", () => {
    expect(analyzeText(" \n\t ")).toEqual([]);
  });

  it("uses the neutral style when no rule matches", () => {
    expect(analyzeText("바람이 분다.")[0]?.style).toEqual({
      emotion: "neutral",
      label: "차분함",
      rate: 1,
      pitch: 1,
    });
  });

  it.each([
    ["무서워서 급히 도망쳤다.", "tension"],
    ["기뻤지만 눈물이 나고 슬펐다.", "sadness"],
    ["행복해서 웃으며 좋아했다.", "joy"],
    ["조용히 창밖을 바라봤다.", "neutral"],
  ] as const)("classifies Korean emotion keywords in %s", (text, emotion) => {
    expect(analyzeText(text)[0]?.style.emotion).toBe(emotion);
  });

  it("prioritizes tension over sadness and joy, then sadness over joy", () => {
    expect(analyzeText("행복했지만 슬프고 무서웠다.")[0]?.style.emotion).toBe(
      "tension",
    );
    expect(analyzeText("기뻤지만 슬퍼서 울었다.")[0]?.style.emotion).toBe(
      "sadness",
    );
  });

  it("preserves smart quote delimiters and splits repeated punctuation", () => {
    expect(analyzeText("“무서워!!”\n「정말 좋아?!」")).toMatchObject([
      { text: "“무서워!!”", kind: "dialogue", style: { emotion: "tension" } },
      { text: "「정말 좋아?!」", kind: "dialogue", style: { emotion: "joy" } },
    ]);
  });

  it("does not split a sentence at a newline only once a sentence is complete", () => {
    expect(analyzeText("첫 문장\n다음 문장")).toHaveLength(2);
  });
});
