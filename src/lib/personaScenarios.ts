export interface PersonaScenario {
  id: string;
  persona: string;
  task: string;
  input: string;
  expectedSegments: Array<{
    text: string;
    emotion: string;
    kind: string;
  }>;
}

export const personaScenarios: PersonaScenario[] = [
  {
    id: "casual-listener",
    persona: "Casual audio listener",
    task: "Paste an upbeat line and confirm its emotion before listening.",
    input: "정말 기뻤어요!",
    expectedSegments: [{ text: "정말 기뻤어요!", emotion: "기쁨", kind: "서술" }],
  },
  {
    id: "literature-reader",
    persona: "Korean fiction reader",
    task: "Check that narration and quoted dialogue are distinguished.",
    input: '그는 웃으며 말했다. "정말 좋아!"',
    expectedSegments: [
      { text: "그는 웃으며 말했다.", emotion: "기쁨", kind: "서술" },
      { text: '"정말 좋아!"', emotion: "기쁨", kind: "대화" },
    ],
  },
  {
    id: "screen-reader-user",
    persona: "Screen-reader user",
    task: "Submit a short sentence and locate the labeled result.",
    input: "그 소식에 눈물이 났다.",
    expectedSegments: [{ text: "그 소식에 눈물이 났다.", emotion: "슬픔", kind: "서술" }],
  },
  {
    id: "korean-learner",
    persona: "Korean-language learner",
    task: "Try a short quoted exclamation and inspect its labels.",
    input: "“정말 반가워!”",
    expectedSegments: [{ text: "“정말 반가워!”", emotion: "기쁨", kind: "대화" }],
  },
  {
    id: "older-beginner",
    persona: "Older first-time web user",
    task: "Paste a simple neutral sentence and find the preview.",
    input: "창밖에 비가 내린다.",
    expectedSegments: [{ text: "창밖에 비가 내린다.", emotion: "차분함", kind: "서술" }],
  },
  {
    id: "commuter",
    persona: "Mobile commuter",
    task: "Paste multiple lines and check that each sentence is shown.",
    input: "나는 행복했다.\n그녀는 눈물을 흘렸다.",
    expectedSegments: [
      { text: "나는 행복했다.", emotion: "기쁨", kind: "서술" },
      { text: "그녀는 눈물을 흘렸다.", emotion: "슬픔", kind: "서술" },
    ],
  },
  {
    id: "privacy-conscious",
    persona: "Privacy-conscious journalist",
    task: "Analyze a quoted sentence without exposing the input in analytics.",
    input: '"무서워!!!"',
    expectedSegments: [{ text: '"무서워!!!"', emotion: "긴장", kind: "대화" }],
  },
  {
    id: "writer",
    persona: "Dialogue-focused writer",
    task: "Check that a quoted line remains dialogue after punctuation.",
    input: "그는 말했다. “정말 좋아!”",
    expectedSegments: [
      { text: "그는 말했다.", emotion: "차분함", kind: "서술" },
      { text: "“정말 좋아!”", emotion: "기쁨", kind: "대화" },
    ],
  },
  {
    id: "thriller-reader",
    persona: "Thriller audiobook fan",
    task: "Check tension detection when more than one emotion keyword appears.",
    input: "무서워서 눈물이 났다.",
    expectedSegments: [{ text: "무서워서 눈물이 났다.", emotion: "긴장", kind: "서술" }],
  },
  {
    id: "unsupported-audio",
    persona: "User on a browser without speech synthesis",
    task: "Analyze text and still get a preview when playback is unavailable.",
    input: "창문을 열었다.",
    expectedSegments: [{ text: "창문을 열었다.", emotion: "차분함", kind: "서술" }],
  },
];
