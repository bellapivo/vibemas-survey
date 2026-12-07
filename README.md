# I hit the limit, so I built my own

A survey that asks one question at a time, like Typeform, for free. The answers land in a Google Sheet that you own.

[![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new/clone?repository-url=https%3A%2F%2Fgithub.com%2Fbellapivo%2Fvibemas-survey&project-name=my-survey&repository-name=my-survey)

<img src="screenshot.png" alt="A survey question on a bright sheet of construction paper" width="560">

## Make it yours

1. **Make your own copy.** Click **Fork** at the top right of this page, then **Create fork**. You need a free GitHub account.
2. **Write your questions.** In your copy, click **config.js**, then the pencil icon. Swap in your own questions and colors. The notes in the file show you how. Click **Commit changes**.
3. **Connect a Google Sheet** (about 3 minutes):
   - Open [sheets.new](https://sheets.new) to make a blank sheet. Click **Extensions**, then **Apps Script**.
   - Delete what's there. Paste in everything from **google-sheet-script.gs** in this folder. Click the save icon.
   - Click **Deploy**, then **New deployment**. Click the gear icon and pick **Web app**. Set **Who has access** to **Anyone**. Click **Deploy**.
   - Google asks for permission. Pick your account, click **Advanced**, then **Go to (your project)**, then **Allow**. It looks scary, but it's your own script writing to your own sheet.
   - Copy the **Web app** link (it ends in `/exec`). Paste it into `sheetUrl` in config.js and commit.
4. **Put it online.** Go to [vercel.com/new](https://vercel.com/new) and sign in with GitHub. Find your copy, click **Import**, then **Deploy**. You get a link like `your-survey.vercel.app`.

Then take your own survey once. A new row shows up in your sheet.

**Shortcut:** the Deploy button at the top does steps 1 and 4 in one click.

**Before you connect a sheet,** the survey runs in demo mode. It saves nothing and shows you the row your sheet would get.

**If something breaks,** the page tells you which line of config.js has the typo. It is almost always a missing comma or quote mark.

Free to use, change and share (MIT license).
