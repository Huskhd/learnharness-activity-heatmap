# Activity heatmap for LearnHarness

A study activity heatmap for [LearnHarness](https://github.com/amosblomqvist/learnharness). It shows which days you studied, how much, how consistent you have been, and when you tend to study.

![The activity heatmap with a rainbow gradient from January to December: stat tiles for streaks, actions and today's goal above a year grid, with a hover card on one day](docs/images/hero.png)

## Features

| Feature | Description |
| --- | --- |
| Year grid | One square per day, shaded by how much you studied, with navigation to earlier years |
| Day details | A hover summary for each day, and a list of that day's sessions that opens each one |
| Stat tiles | Current and longest streak, active days, actions, active time and best day |
| Daily goal | A target in active minutes per day, with today's progress and the days that met it |
| About you | All-time facts such as study rhythm, words written and multiple-choice score |
| Rhythm charts | Activity by weekday and by hour of day |
| Filters and shading | One session type only, shaded by actions, active time or goal progress |
| Customization | Colours, gradients, square shape and size, week start, 12-hour or 24-hour time, and which sections show |
| Privacy | Runs locally, makes no network requests and never changes your sessions |

![The same grid with the Polygons shape, rough rock-like shapes, and a Sunset gradient running corner to corner](docs/images/polygons.png)

*Pictures on this page are drawn from the plugin's real output with sample data. The plugin uses your app's own theme and fonts.*

## Requirements

LearnHarness 0.6.0 or newer, on desktop.

## Install

1. Open **Settings → Community plugins**.
2. If the page says **Restricted mode**, click **Exit restricted mode**. Community plugins stay off until you do.
3. Click **Browse** and search for **Activity heatmap**.
4. Select it, click **Install** and switch it on.
5. Restart LearnHarness if it asks you to.
6. Open **Activity heatmap** from the left sidebar or from its button on the graph screen.

## Update

When a new version is available, **Browse** shows an **Update** button on Activity heatmap. Click it and restart LearnHarness if asked.

Settings are kept across updates. They are stored in the plugin's own `data` folder, and LearnHarness replaces only the plugin's code when it updates, disables or uninstalls it. If an older version finds settings saved by a newer one, it reads what it can and does not overwrite them.

## Page layout

| Section | Contents |
| --- | --- |
| Toolbar | Year and its arrows, **Today**, session filter, Shade by, colour swatches and **Customize** |
| Stat tiles | Streaks and totals for the year shown |
| Year grid | Hover a day for a summary, or click it for that day's sessions |
| Legend | The range each shade stands for |
| About you | All-time facts about how you study |
| Rhythm charts | Activity by weekday and by hour of day |
| Explanation | A short note on how activity is counted |

Toolbar choices are remembered between visits. Any section can be hidden in **Customize**.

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

Click a day, or press Enter on it, to open a panel under the grid with the full breakdown, active time, first and last action, goal progress, and every session you used that day, busiest first, marked Teaching, Practice or Other. Click a session to open it. Click the day again to close the panel.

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

- **Filter:** All, Teaching or Practice sessions. **Other** appears once you have sessions of a kind added by another plugin. Changes every number on the page except the knowledge graph.
- **Shade by:** Actions, Time (active minutes) or Goal (progress to your daily goal). Goal shows once you set a goal.
- **Colour:** nine swatches, plus your own colour once you pick one in Settings.
- **Customize:** opens the plugin's settings.

To open the page from the keyboard, set a key for **Activity heatmap** in the app's Keyboard settings. It has none until you choose one.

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
| | Sessions counted | All sessions, Teaching, Practice, Other |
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

**Reset to defaults** at the bottom of Settings puts everything back. On older versions of LearnHarness that have no plugin settings page, **Customize** opens the same options inside the heatmap page. At the very bottom there's a line for ideas: ping Husk HD (@huskhd123) in the official LearnHarness Discord.

## How the numbers are worked out

An **action** is a message you sent, a question you asked in the side helper, a question you answered or a practice submission. Answers and submissions from question and problem plugins count too. Dismissed questions, errors and the teacher's own messages don't.

**Active time** is the estimate described in [How active time is logged](#how-active-time-is-logged).

**Times of day** in the hover card, the day list, the rhythm fact and the hour chart follow your time format setting.

**Streak** means consecutive calendar days with at least one action, in your own time zone.

**Shading** uses fixed amounts, so a shade means the same in every year and filter. **How quickly squares fill** sets how much a dark square takes:

| Setting | Actions per day | Active minutes per day |
| --- | --- | --- |
| Gentle | 1–2, 3–5, 6–10, 11+ | under 10, 10–19, 20–39, 40+ |
| Standard (default) | 1–5, 6–15, 16–30, 31+ | under 15, 15–44, 45–89, 90+ |
| Demanding | 1–10, 11–30, 31–60, 61+ | under 30, 30–89, 90–179, 180+ |

**Daily goal** is met when a day's active time, in the sessions the filter shows, reaches the goal. When you shade by goal, squares fill in four steps: under a third, a third to two thirds, over two thirds, and goal met.

### How active time is logged

The plugin doesn't run a timer or watch what you do in the app. Active time is worked out each time the page opens, from the timestamps LearnHarness already saves with every session. That is why it also covers days from before you installed the plugin.

| Counted as active | Not counted |
| --- | --- |
| The time between two actions in the same session, when they are 15 minutes or less apart | A gap of more than 15 minutes between actions, which counts as a break |
| Waiting for the teacher's reply after an action, up to 15 minutes and until your next action | A reply that finishes more than 15 minutes after your action |
| Overlapping time in sessions open together, counted once | Time before your first action of a stretch |
| | Reading after the last reply, when no action follows |

For example, say you send messages at 10:00, 10:10 and 10:40, and the teacher replies 2 minutes after each. That gives 14 minutes. The first 12 run from 10:00 to the reply at 10:12. The 28 minutes after that count as a break, and the wait from 10:40 to 10:42 adds the last 2.

Time that runs past midnight is split between the two days. A single action with no reply to wait for adds a square to the grid but no minutes.

Live timer plugins, such as Study Timer, count time while the window is in focus and you are using it, on any page. They will usually show a different total. Both numbers are correct for what they measure.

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
