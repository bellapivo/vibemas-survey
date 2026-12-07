# I hit the limit, so I built my own

**Make your own survey just by talking to Claude. The answers live in your own Google Sheet, not someone else's dashboard, and you never pay to see them.**

[![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new/clone?repository-url=https%3A%2F%2Fgithub.com%2Fbellapivo%2Fvibemas-survey&project-name=my-survey&repository-name=my-survey)

<img src="screenshot.png" alt="A survey question on an index card pinned to a corkboard, with an answer circled in red pen" width="560">

One question per index card. People write their answer or circle one, and the card comes off the board.

## Make it yours

1. **Make your own copy.** Click **Fork** at the top right of this page, then **Create fork**. You need a free GitHub account.
2. **Write your questions.** In your copy, click **config.js**, then the pencil icon. Swap in your own questions and card colors. The notes in the file show you how. Click **Commit changes**.
3. **Connect a Google Sheet** (about 3 minutes):
   - Open [sheets.new](https://sheets.new) to make a blank sheet. Click **Extensions**, then **Apps Script**.
   - Delete what's there. Paste in everything from **google-sheet-script.gs** in your copy. Click the save icon.
   - Click **Deploy**, then **New deployment**. Click the gear icon and pick **Web app**. Set **Who has access** to **Anyone**. Click **Deploy**.
   - Google asks for permission. Pick your account, click **Advanced**, then **Go to (your project)**, then **Allow**. It looks scary, but it's your own script writing to your own sheet.
   - Copy the **Web app** link (it ends in `/exec`). Paste it into `sheetUrl` in config.js and commit.
4. **Put it online.** Go to [vercel.com/new](https://vercel.com/new) and sign in with GitHub. Find your copy, click **Import**, then **Deploy**. You get a link like `your-survey.vercel.app`.

Then take your own survey once. A new row shows up in your sheet. **Shortcut:** the Deploy button at the top does steps 1 and 4 in one click.

**Before you connect a sheet,** the survey runs in demo mode. It saves nothing and shows you the row your sheet would get.

## Change it by talking to Claude

Paste config.js into Claude, say what you want in plain words, and paste back what it gives you. For example:

- "Turn this into an RSVP for my dinner on the 12th."
- "Add a 1 to 10 question: how likely are you to come to my next workshop?"
- "Make the cards pink and mint."

**If something breaks,** the page tells you which line of config.js has the typo. It is almost always a missing comma or quote mark.

Free to use, change and share (MIT license).
