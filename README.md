# Activity heatmap for LearnHarness

Your study year at a glance, inside [LearnHarness](https://github.com/amosblomqvist/learnharness): which days you studied, how much, and how steady you have been.

![The activity heatmap with a rainbow gradient from January to December: stat tiles for streaks, actions and today's goal above a year grid, with a hover card on one day](docs/images/hero.png)

**At a glance**

- 🟩 **Year grid** of your study days. Hover a day for the details, click it to jump to its sessions.
- 🔥 **Streaks, totals and a daily goal** you set in minutes.
- 🌈 **Gradients and shapes:** Chroma, Sunset and more, your own colours, or rough rock-like polygons.
- 🧠 **About you:** facts and charts that grow as you study.
- ⚙️ **Everything is optional:** pick what shows, how it looks, and 12-hour or 24-hour times.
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

## Using it

- **Filter:** All, Teaching or Practice sessions, from the buttons in the toolbar.
- **Shade by:** actions, active time or goal progress (Goal shows once you set a daily goal).
- **Colour:** click a swatch.
- **Years:** the arrows next to the year step back and forward.

Each of these is remembered between visits. The daily goal, gradients, time format and your own colour are set in **Settings**.


---

# Deep dive

Everything below is detail. You don't need it to use the plugin.

## Features in detail

- **Year grid:** one square per day, darker for more study. Hover a day, or move to it with the arrow keys, to see what you did. Click it or press Enter to list that day's sessions and jump to them.
- **Streaks and totals:** current and longest streak, active days, actions, your best day and, if you like, total active time.
- **Daily goal:** set any number of active minutes a day, up to 12 hours. Days that met it can show an outline, the darkest shade, a small dot or nothing, and a tile shows today's progress. It is off until you set it, and it never sends reminders.
- **Shade by time or goal:** colour days by how long you were active, or by how close each day came to your goal, so days that met it get the full colour.
- **Gradients:** blend colours across the grid. Squares still get darker the more you study, so the gradient sets the colour and your activity sets the depth.
- **Polygons:** every day is a rough polygon, like a small rock, with its own corners and angles. A day keeps the same shape every time you open the page.
- **About you:** facts that grow as you study, such as active time, words written, questions answered and when you tend to study.
- **Rhythm charts:** activity by weekday and by hour of day.

![The About you facts and rhythm charts](docs/images/about-you.png)

![Days shaded by progress to a daily goal, with a hover card showing the day's breakdown, first and last action, and that the goal was met](docs/images/goal-progress.png)

## Customize

Click **Customize** in the toolbar, or open **Settings** and pick **Activity heatmap**. Every option has a short line under it saying what it does, and changes show on the page straight away.

![A customized heatmap: a custom pink colour, large circles, goal days in full colour, a week starting on Sunday and the quick controls hidden](docs/images/customized.png)

| Group | What you can change |
| --- | --- |
| **Look** | Colour (nine presets or any colour from the picker), gradient, square shape (rounded, square, circle, polygons), size (small, medium, large), first day of the week, and time format (24-hour or 12-hour) |
| **Shading** | Shade by actions, active time or progress to your daily goal, how quickly squares fill, and which sessions count |
| **Daily goal** | Minutes a day (0 turns it off, up to 720), and how days that met it look: outline, full colour, small dot or no mark |
| **Sections** | The quick controls in the toolbar, the stat tiles, legend, About you, each rhythm chart and the explanation at the bottom |
| **Stat tiles** | Current streak, longest streak, active days, actions, active time, today's goal and best day |
| **Hover card** | Actions, active time, messages, answers and practice, first and last action, number of sessions, and goal progress |
| **About you** | Each fact on its own. Some only appear once you have the data for them, and their description says when |

### Gradients

**Gradient** opens under **Colour** in Settings.

- **Style:** Off, Chroma (a rainbow from January to December), Sunset, Ocean, Aurora, Ember, or **Your own** with two to four colours you pick.
- **Direction:** left to right (January to December), top to bottom (across the weekdays), corner to corner, or from the centre out.

With a gradient on, your single colour is still used for the tiles, charts and highlights.

![The Gradient section in Settings: style presets, your own three colours with add and remove buttons, and the direction](docs/images/gradient-settings.png)

![The plugin's settings page: colour swatches and a colour picker, shape, size, shading and daily goal options, each with a short description](docs/images/settings.png)

**Reset to defaults** at the bottom puts everything back. On older versions of LearnHarness that have no plugin settings page, **Customize** opens the same options inside the heatmap page.

## How the numbers are worked out

An **action** is a message you sent, a question you asked in the side helper, a question you answered or a practice submission. Answers and submissions from question and problem plugins count too. Dismissed questions, errors and the teacher's own messages don't.

**Active time** is an estimate, not a timer. Within one session, a gap of up to 15 minutes between two actions counts as active, and longer gaps count as breaks. Time spent waiting for the teacher's reply counts too, up to 15 minutes. Sessions open at the same time are not counted twice. Time before your first action and reading time after the last reply aren't counted.

**Times of day** in the hover card, the day list, the rhythm fact and the hour chart follow your time format setting.

**Honest gaps** counts how often you picked "I don't know". LearnHarness only offers that on multiple-choice questions, so the fact appears once you have picked it at least once.

**Streak** means consecutive calendar days with at least one action, in your own time zone.

**Shading** uses fixed amounts, so a shade means the same in every year and filter. You can pick how much a dark square takes:

| Strictness | Actions per day | Active minutes per day |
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
