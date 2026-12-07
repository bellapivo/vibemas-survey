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

  // The first card.
  from: "bella pivo",
  title: "vibemas",
  // Source: Bella's welcome text to new subscribers on her texting line (Nov 2026),
  // then her spoken line from the end of Vibemas day 2.
  intro: "I turn people's questions into content :) I'm definitely going to be listening to you.",
  startButton: "Start",

  // The last card, after someone sends their answers.
  // Source: the thank-you message on the "ask me a question" form at bellapivo.com.
  thanks: "got it. i read every question, even when i can't answer every one.",

  // Your questions, one card each, in order.
  // Each question has:
  //   ask:       the question
  //   type:      "short", "long", "email", "choice" (pick one), "multi" (pick any) or "scale" (1 to 10)
  //   choices:   the options, for "choice" and "multi"
  //   from, to:  the numbers for a "scale" (1 and 10 if you leave them out)
  //   low, high: optional words under each end of a "scale", like "not really" and "absolutely"
  //   required:  true if they can't skip it
  //   hint:      optional small line under the question
  //   placeholder: optional grey example text inside the answer box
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

    // Source: the "send me your site" form on bellapivo.com. It asks these two only
    // when someone picks "yes, and tag me", so they work the same way here.
    {
      ask: "where should i tag you?",
      type: "choice",
      choices: ["instagram", "tiktok", "linkedin", "youtube", "substack", "x", "other"],
      required: true,
      onlyIf: { ask: "can i make this into content?", answer: "yes, and tag me" },
    },
    {
      ask: "your @ there",
      type: "short",
      placeholder: "@you",
      required: true,
      onlyIf: { ask: "can i make this into content?", answer: "yes, and tag me" },
    },
  ],

  // Index card colors, used in turn. Pick any color at https://htmlcolorcodes.com
  // Light colors read best, like real index cards.
  colors: ["#fbf6ea", "#ffe27a", "#ffc4d3", "#bfe2f6", "#cdeec4", "#ffd0a3"],
};
