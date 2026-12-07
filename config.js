// ================================================================
//  YOUR SURVEY
//  This is the only file you need to change.
//
//  How to edit: change the words between the "quotes".
//  Keep the quotes, and keep the comma at the end of each line.
//  Lines that start with // are notes for you. The page ignores them.
//
//  The survey below is a real one: the questions Bella Pivo asks her
//  own audience. Each one says where it came from. Swap in yours.
// ================================================================

const CONFIG = {

  // Where answers go. Paste your Google Sheet's web app link here.
  // The README shows you how to get it (about 3 minutes, free).
  // Leave it as "" to try the survey first. Nothing is saved until you add it.
  sheetUrl: "",

  // The first screen.
  from: "bella pivo",
  title: "vibemas",
  // Source: Bella's welcome text to new subscribers on her texting line (Nov 2026),
  // then her spoken line from the end of Vibemas day 2.
  intro: "I turn people's questions into content :) I'm definitely going to be listening to you.",
  startButton: "Start",

  // The last screen, after someone sends their answers.
  // Source: the thank-you message on the "ask me a question" form at bellapivo.com.
  thanks: "got it. i read every question, even when i can't answer every one.",

  // Your questions, one per screen, in order.
  // Each question has:
  //   ask:       the question
  //   type:      "short", "long", "email", "choice" (pick one), "multi" (pick any) or "scale" (1 to 10)
  //   choices:   the options, for "choice" and "multi"
  //   required:  true if they can't skip it
  //   hint:      optional small line under the question
  //   onlyIf:    optional. Only ask this when an earlier question got a certain answer.
  questions: [

    // Source: Bella's welcome text to new subscribers on her texting line (Nov 2026):
    // "Text me back, I turn people's questions into content :) What do you want to learn most??"
    {
      ask: "What do you want to learn most??",
      type: "long",
      required: true,
    },

    // Source: Bella's ask at the end of Vibemas day 2 (Dec 2026): "let me know what other tools,
    // projects, or silly things that you want to, you know, have me show and go build next"
    {
      ask: "What other tools, projects, or silly things do you want me to show and go build next?",
      type: "long",
    },

    // Source: the "ask me a question" form on bellapivo.com ("pick a vibe", her four content pillars).
    {
      ask: "pick a vibe",
      hint: "pick the closest one",
      type: "choice",
      choices: [
        "inside venture (VC, deals, founders)",
        "building in public (content, systems, creator life)",
        "women in AI / tech",
        "personal (life, hobbies, why i’m weird)",
      ],
      required: true,
    },

    // Source: the "ask me a question" form on bellapivo.com.
    {
      ask: "email, so i can reach you",
      type: "email",
      required: true,
    },

    // Source: the "ask me a question" form on bellapivo.com (same three answers).
    {
      ask: "can i make this into content?",
      type: "choice",
      choices: [
        "yes, and tag me",
        "yes, but don’t tag me",
        "no, keep this private",
      ],
      required: true,
    },

    // Source: the "ask me a question" form on bellapivo.com. It only shows up there
    // when someone picks "yes, and tag me", so it works the same way here.
    {
      ask: "your @ + platform",
      type: "short",
      hint: "@you on tiktok / linkedin",
      required: true,
      onlyIf: { ask: "can i make this into content?", answer: "yes, and tag me" },
    },
  ],

  // One color per screen, used in turn. Pick any color at https://htmlcolorcodes.com
  colors: ["#2f4bbf", "#f2b134", "#e86fa0", "#5b3cc4", "#7cc6e8", "#a6d65b"],
};
