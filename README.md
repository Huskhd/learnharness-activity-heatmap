# Activity heatmap for LearnHarness

Your study year at a glance, inside [LearnHarness](https://github.com/amosblomqvist/learnharness): which days you studied, how much, how steady you have been, and when you study best.

![The activity heatmap with a rainbow gradient from January to December: stat tiles for streaks, actions and today's goal above a year grid, with a hover card on one day](docs/images/hero.png)

**At a glance**

- 🟩 **Year grid:** one square per day, darker the more you studied. Step through past years.
- 🔍 **Hover or click a day:** see what you did and when, then jump straight into that day's sessions.
- 🔥 **Streaks and totals:** current and longest streak, active days, actions, active time and your best day.
- 🎯 **Daily goal:** set the minutes you want each day and watch today's progress.
- 🧠 **About you:** facts that grow as you study, like your rhythm, words written and quiz score.
- 📊 **Rhythm charts:** which weekdays and hours you study most.
- 🎚️ **Filters and shading:** teaching or practice sessions only, shaded by actions, time or goal progress.
- 🌈 **Make it yours:** colours, gradients, square shapes (including rock-like polygons), sizes, 12-hour or 24-hour times, and exactly which parts show.
- 🔒 **Stays on your computer.** No network, and it never changes your sessions.

![The same grid with the Polygons shape, rough rock-like shapes, and a Sunset gradient running corner to corner](docs/images/polygons.png)

*Pictures on this page are drawn from the plugin's real output with made-up sample data. Your page uses your app's own theme and fonts.*

## Install

You need LearnHarness 0.6.0 or newer on desktop.

1. Open **Settings → Community plugins**.
2. If the page says **Restricted mode**, click **Exit restricted mode**. Community plugins stay off until you do.
3. Click **Browse** and search for **Activity heatmap**.
4. Select it and click **Install**, then switch it on.
5. If LearnHarness asks you to restart, close the app and open it again.
6. Click **Activity heatmap** in the left sidebar. There is also a button on the graph screen.

## Update

When a new version is out, **Browse** shows an **Update** button on Activity heatmap. Click it and restart LearnHarness if asked.

Your settings are kept. They live in the plugin's own `data` folder, and LearnHarness only replaces the plugin's code when it updates, turns it off or uninstalls it. If an older version ever finds settings saved by a newer one, it reads what it can but won't overwrite them.

## A quick tour

Open **Activity heatmap** from the left sidebar, or from its button on the graph screen. From top to bottom the page has:

1. **Toolbar:** the year with arrows to step back and forward, **Today**, the session filter (All, Teaching, Practice), Shade by (Actions, Time, Goal), colour swatches and **Customize**.
2. **Stat tiles:** your streaks and totals for the year shown.
3. **Year grid:** hover a day for a summary, click it for the full list of that day's sessions.
4. **Legend:** what each shade means.
5. **About you:** facts about how you study, across all time.
6. **Rhythm charts:** by weekday and by hour of day.
7. **Explanation:** a short note on how things are counted.

Everything you pick in the toolbar is remembered between visits. Anything you don't want can be hidden in **Customize**.

---

# Deep dive

Everything below is detail. You don't need it to use the plugin.

## The year grid

- **One square per day,** with weeks as columns and weekdays as rows, starting on Monday or Sunday as you choose. Month names run along the top.
- **Shade:** empty days are faint, and four darker steps show more study. The legend under the grid gives the exact ranges.
- **Today** has a ring around it. Days still to come this year are drawn faintly.
- **Goal days:** with a daily goal set, days that met it get an outline, full colour, a small dot or no mark, as you prefer.
- **Years:** the arrows step through years. **Today** jumps back to this year and opens today's details.
- **Keyboard:** Tab into the grid, then use the arrow keys to move by day or week, Home and End for the first and last day, and Enter or Space to open a day.

![Days shaded by progress to a daily goal, with a hover card showing the day's breakdown, first and last action, and that the goal was met](docs/images/goal-progress.png)

### Hover card

Hover a day to see its date and the lines you chose:

| Line | Shows | On by default |
| --- | --- | --- |
| Actions | How many things you did | Yes |
| Active time | How long you studied | Yes |
| Breakdown | For example "4 messages · 2 answers" | No |
| First and last action | The time of your first and last action | No |
| Sessions | How many sessions you used | No |
| Goal progress | Minutes towards your daily goal, when one is set | Yes |

### Day details

Click a day, or press Enter on it, to open a panel under the grid with the full breakdown, active time, first and last action, goal progress, and every session you used that day, busiest first, marked Teaching or Practice. Click a session to open it. Click the day again to close the panel.

## Stat tiles

Tiles count the year shown and the session filter, except the streaks, which always count up to today.

| Tile | Shows | On by default |
| --- | --- | --- |
| Current streak | Days in a row up to today, and whether today is done yet | Yes |
| Longest streak | Your best run, and whether you're on it now | Yes |
| Active days | Days with any study in the year | Yes |
| Actions | Everything you did in the year, with a daily average | Yes |
| Active time | Time studied in the year, with a daily average | No |
| Today's goal | Today's minutes with a progress bar, and how many days met the goal this year. Shows when a goal is set | Yes |
| Best day | Your busiest day in the year | Yes |

## About you

These cover all time for the sessions the filter shows, and update as you study. Each one appears once you have the data for it.

![The About you facts and rhythm charts](docs/images/about-you.png)

| Fact | Shows | Appears |
| --- | --- | --- |
| Active time | Total time studied, and how much of it was this week | After your first minute |
| This week | Actions this week against last week | Always |
| Questions answered | How many of the teacher's questions you answered, and your next milestone | After your first answer |
| Words written | Roughly how much you've written, in pages | After your first written word |
| Longest answer | Your longest written answer and its date | Once one is 20 words or more |
| Knowledge graph | Ideas and reasoning chains in your graph, across all sessions | Once your graph has ideas |
| Your rhythm | Early bird, morning, afternoon or evening learner, or night owl, with your busiest hour and weekday | After 10 actions |
| Last 30 days | How many of the last 30 days you studied, and how long you've been learning here | Always |
| Streak record | How close you are to your best streak, or that you're on it | While you're on a streak |
| Multiple-choice checks | Your score on multiple-choice questions | After 3 answers |
| Honest gaps | How often you picked "I don't know". LearnHarness only offers it on multiple-choice questions | Once you have picked it |

## Rhythm charts

Two bar charts for the year shown: **By weekday** and **By hour of day**. Hover a bar for its exact count. Hour labels follow your time format.

## Toolbar

- **Filter:** All, Teaching or Practice sessions. Changes every number on the page except the knowledge graph.
- **Shade by:** Actions, Time (active minutes) or Goal (progress to your daily goal). Goal shows once you set a goal.
- **Colour:** nine swatches, plus your own colour once you pick one in Settings.
- **Customize:** opens the plugin's settings.

The filter, shading and colour can also be hidden from the toolbar and changed only in Settings.

## Settings

Open **Customize** in the toolbar, or **Settings** and pick **Activity heatmap**. Every option has a short line under it saying what it does, and changes show on the page straight away.

![A customized heatmap: a custom pink colour, large circles, goal days in full colour, a week starting on Sunday and the quick controls hidden](docs/images/customized.png)

| Group | Setting | Choices (default first) |
| --- | --- | --- |
| **Look** | Colour | Emerald, eight more presets, or any colour from the picker |
| | Gradient | Off, Chroma, Sunset, Ocean, Aurora, Ember, or your own 2 to 4 colours, in four directions (see below) |
| | Square shape | Rounded, Square, Circle, Polygons |
| | Square size | Medium, Small, Large |
| | Weeks start on | Monday, Sunday |
| | Time format | 24-hour (14:30), 12-hour (2:30 PM) |
| **Shading** | Shade squares by | Actions, Active time, Progress to daily goal |
| | How quickly squares fill | Standard, Gentle, Demanding |
| | Sessions counted | All sessions, Teaching, Practice |
| **Daily goal** | Minutes a day | 0 (off) up to 720 |
| | Days that met it | Outline, Full colour, Small dot, No mark |
| **Sections** | Show or hide | Toolbar buttons, stat tiles, legend, About you, each rhythm chart and the explanation |
| **Stat tiles** | Show or hide | Each tile on its own |
| **Hover card** | Show or hide | Each line on its own |
| **About you** | Show or hide | Each fact on its own |

![The plugin's settings page: colour swatches and a colour picker, shape, size, shading and daily goal options, each with a short description](docs/images/settings.png)

### Gradients

**Gradient** opens under **Colour** in Settings.

- **Style:** Chroma is a rainbow, and Sunset, Ocean, Aurora and Ember are softer blends. **Your own** takes two to four colours you pick, with + and × to add or remove one.
- **Direction:** left to right (January to December), top to bottom (across the weekdays), corner to corner, or from the centre out.

Squares still get darker the more you study, so the gradient sets the colour and your activity sets the depth. Your single colour is still used for the tiles, charts and highlights.

![The Gradient section in Settings: style presets, your own three colours with add and remove buttons, and the direction](docs/images/gradient-settings.png)

### Polygons

With the **Polygons** shape, every day is a rough polygon, like a small rock, with its own corners and angles. A day keeps the same shape every time you open the page.

**Reset to defaults** at the bottom of Settings puts everything back. On older versions of LearnHarness that have no plugin settings page, **Customize** opens the same options inside the heatmap page. At the very bottom there's a line for ideas: ping @Husk HD in the official LearnHarness Discord.

## How the numbers are worked out

An **action** is a message you sent, a question you asked in the side helper, a question you answered or a practice submission. Answers and submissions from question and problem plugins count too. Dismissed questions, errors and the teacher's own messages don't.

**Active time** is an estimate, not a timer. Within one session, a gap of up to 15 minutes between two actions counts as active, and longer gaps count as breaks. Time spent waiting for the teacher's reply counts too, up to 15 minutes. Sessions open at the same time are not counted twice. Time before your first action and reading time after the last reply aren't counted.

**Times of day** in the hover card, the day list, the rhythm fact and the hour chart follow your time format setting.

**Streak** means consecutive calendar days with at least one action, in your own time zone.

**Shading** uses fixed amounts, so a shade means the same in every year and filter. **How quickly squares fill** sets how much a dark square takes:

| Setting | Actions per day | Active minutes per day |
| --- | --- | --- |
| Gentle | 1–2, 3–5, 6–10, 11+ | under 10, 10–19, 20–39, 40+ |
| Standard (default) | 1–5, 6–15, 16–30, 31+ | under 15, 15–44, 45–89, 90+ |
| Demanding | 1–10, 11–30, 31–60, 61+ | under 30, 30–89, 90–179, 180+ |

**Daily goal** is met when a day's active time, in the sessions the filter shows, reaches the goal. When you shade by goal, squares fill in four steps: under a third, a third to two thirds, over two thirds, and goal met.

## Your data and privacy

- **Reads** your saved sessions and the size of your knowledge graph, on your own computer.
- **Never changes** your sessions, graph or app settings.
- **Stays light:** it only works while its page is open, and after your first visit it re-reads only the sessions that changed.
- **Writes one file**, `plugins/activity-heatmap/data/prefs.json`, with your choices. It is replaced in one step, so a crash can't leave it half written, and a file it can't read is set aside rather than deleted.
- **Makes no network requests.** Nothing leaves your computer.
- **Counts words, never copies them.** The page only receives timestamps and counts.

LearnHarness plugins run with the same access as the app, so only install plugins you trust. This one is four short, unminified files you can read in the `dist` folder.

## Troubleshooting

- **Activity heatmap isn't in Browse.** Make sure restricted mode is off, and that your LearnHarness is 0.6.0 or newer.
- **Switched on, but nothing in the sidebar.** Restart LearnHarness. Plugin code loads when the app starts.
- **The page says "No activity yet".** Answer a question or send a message in any session, then open the page again.
- **A setting won't save.** The page shows a note with **Try again**. If it keeps failing, check that the plugins folder isn't read-only.

## Install by hand

Use this only if you can't install from Browse.

1. Download `activity-heatmap-<version>.zip` from the [Releases page](https://github.com/Huskhd/learnharness-activity-heatmap/releases).
2. Open your plugins folder. On desktop, the folder button next to **Installed plugins** opens it. The usual places are:

   | System | Plugins folder |
   | --- | --- |
   | Windows | `%APPDATA%\LearnHarness\data\plugins` |
   | macOS | `~/Library/Application Support/LearnHarness/data/plugins` |
   | Linux | `~/.config/LearnHarness/data/plugins` |

3. Unzip it so you end up with `plugins/activity-heatmap/dist/manifest.json`. If your unzip tool added an extra folder, move `activity-heatmap` up into `plugins`.
4. In **Settings → Community plugins**, click **Refresh**, switch Activity heatmap on and restart LearnHarness.

To update by hand, replace only the `dist` folder and leave `data` next to it alone.

## Development

The `dist` folder is what ships, with no build step. Tests need Node.js 20 or newer:

```sh
npm install
npm test
npm run package
```

`npm run package` writes `release/activity-heatmap-<version>.zip` in the layout the LearnHarness catalog accepts.

### Releasing a new version

1. Bump `version` in `dist/manifest.json` and merge to `main`.
2. Run `npm run package`.
3. Publish a GitHub release tagged `v<version>` (it must match the manifest) and attach the zip. Don't mark it as a pre-release.
4. Keep the `learnharness-plugin` topic on this repository so the catalog can find it. New releases go through the catalog's review, so they may take a while to show up in Browse.

## License

[MIT](LICENSE)

This is an independent community plugin. It is not part of, or endorsed by, the LearnHarness project.
