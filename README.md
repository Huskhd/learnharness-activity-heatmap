# Activity heatmap for LearnHarness

A community plugin for [LearnHarness](https://github.com/amosblomqvist/learnharness) that shows which days you studied, how much, and how consistent you have been.

- **Year grid:** one square per day, darker for more activity. The legend shows how many actions each shade stands for, and the shades use the same counts in every year. Hover a day (or move to it with the arrow keys) to see its actions and roughly how long you were active; click it or press Enter to see its sessions and jump to them.
- **Streaks and totals:** current streak, longest streak, active days, actions and your best day.
- **About you:** facts that update as you study, such as active time, words written, questions answered with the next milestone, and when you tend to study.
- **Rhythm charts:** activity by weekday and by hour of day.
- **Shade by time:** colour days by how long you were active instead of by how many actions you took.
- **Daily goal:** optionally pick a goal of 15 to 120 minutes of active time. Days that met it get a dot, and a tile shows today's progress. It is off by default and never sends reminders.
- **Options:** filter by Teaching or Practice sessions, and choose one of five colours.

An "action" is a message you sent, a question you answered, or a practice submission. Answers and submissions from question and problem plugins count too. Dismissed questions, errors and the teacher's own messages do not.

"Active time" is an estimate, not a timer: within a session, a gap of up to 15 minutes between two actions counts as active, and longer gaps count as breaks. Sessions open at the same time are not counted twice, so a day with a single action shows "under a minute".

<!-- Add a screenshot here: ![Activity heatmap](screenshot.png) -->

## Requirements

- LearnHarness 0.6.0 or newer (desktop app).
- Nothing else. The plugin is plain JavaScript, so there is no build step and you do not need Node.js or Git.

## Install

1. **Download the plugin.** Go to the [Releases page](https://github.com/Huskhd/learnharness-activity-heatmap/releases) and download `activity-heatmap-1.0.0.zip`.
2. **Find your plugins folder.** In LearnHarness, open **Settings → Community plugins** and copy the plugins directory path shown there. The usual locations are:

   | System | Plugins folder |
   | --- | --- |
   | Windows | `%APPDATA%\LearnHarness\data\plugins` |
   | macOS | `~/Library/Application Support/LearnHarness/data/plugins` |
   | Linux | `~/.config/LearnHarness/data/plugins` |

3. **Extract the zip into that folder.** You should end up with a folder named exactly `activity-heatmap` that contains a `dist` folder:

   ```text
   plugins/
     activity-heatmap/
       dist/
         manifest.json
         main.js
         backend.cjs
         styles.css
   ```

   The folder must be called `activity-heatmap`. If your unzip tool added an extra layer (for example `activity-heatmap-1.0.0/activity-heatmap/`), move the inner `activity-heatmap` folder up into `plugins`.
4. **Refresh the list.** Back in **Settings → Community plugins**, click **Refresh**. "Activity heatmap" appears in the list, switched off.
5. **Enable it.** Turn the plugin on.
6. **Restart LearnHarness.** Close the app completely and open it again.
7. **Open it.** Click **Activity heatmap** in the left sidebar. There is also a button on the graph screen.

If you cloned or downloaded the repository instead of the release zip, copy its `dist` folder to `plugins/activity-heatmap/dist/` and continue from step 4.

## Update

1. Download the new release zip.
2. Replace the `dist` folder inside `plugins/activity-heatmap/` with the new one. Leave the `data` folder next to it alone; it holds your colour, filter, shading and goal choices.
3. Restart LearnHarness.

## Uninstall

1. Turn the plugin off in **Settings → Community plugins**.
2. Close LearnHarness and delete the `plugins/activity-heatmap` folder.

Your sessions and knowledge graph are not affected.

## Troubleshooting

- **The plugin is not in the list.** Check that `manifest.json` is at `plugins/activity-heatmap/dist/manifest.json`, with no extra folder in between, then click Refresh.
- **It is listed with a version error.** Update LearnHarness to 0.6.0 or newer.
- **Enabled, but nothing in the sidebar.** Restart LearnHarness; plugin code only loads at launch.
- **The page says "No activity yet".** Answer a question or send a message in any session, then open the page again.

## Development

The plugin needs no build. The `dist` folder is what ships. Tests are for development only and need Node.js 20 or newer:

```sh
npm install
npm test
```

They cover how saved messages are counted, the calendar maths (midnight, daylight saving, leap days), streaks, shading, and the page itself in a simulated browser (hover, keyboard, filters, loading and saving).

## Privacy and security

LearnHarness plugins are trusted local code: they run inside the app with the same access to your computer as the app itself. Only install plugins you trust. This one is four short, unminified files, so you can read them before installing.

What this plugin does:

- **Reads** your saved sessions and the size of your knowledge graph, on your own machine.
- **Never changes** your sessions, graph or settings.
- **Writes one file:** `plugins/activity-heatmap/data/prefs.json`, holding your colour, filter, shading and goal choices.
- **Makes no network requests.** Nothing leaves your computer, and there is no analytics or tracking.
- **Counts words, never copies them.** The text of your answers stays in LearnHarness; the page only receives timestamps and counts.

## How the numbers are worked out

- **Streak:** consecutive calendar days with at least one action, in your local time zone. A streak stays alive until a full day passes with no activity.
- **Active time:** within one session, the time between two actions counts when the gap is 15 minutes or less. Sessions open at the same time are not counted twice. It is an estimate.
- **Square colour:** fixed counts of actions per day (0, 1–5, 6–15, 16–30, 31 or more), so a shade means the same in every year and filter. When shading by time: under 15, 15 to 44, 45 to 89, and 90 or more active minutes.
- **Daily goal:** a day meets it when its active time, in the sessions shown by the filter, reaches the goal.

## License

[MIT](LICENSE)

This is an independent community plugin. It is not part of, or endorsed by, the LearnHarness project.
