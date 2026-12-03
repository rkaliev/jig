# Mobile: screenshots and videos on Android and iOS

The contract is in `media.md`. This recipe ran on an Android 15 emulator (arm64 system image, Google APIs) with Maestro 2.13, and with Cucumber-JS 13, WebdriverIO 10 and Appium 4 with the UiAutomator2 driver; the demo app was the system Settings app. iOS was not run here: its parts below are marked.

## The device

- **One emulator image for every canonical shot,** the same system image and device profile in CI and on the machine that refreshes shots; fonts and rendering differ between images.
- **The app's language** is set per app, without restarting the system (Android 13 and newer): `adb shell cmd locale set-app-locales <package> --locales ar`. Changing the system language through `persist.sys.locale` or the emulator's `-change-locale` did not take effect on Android 15 here. Clearing the app's data (`pm clear`, Maestro's `clearState`) also resets its language, so clear first, then set the language, and launch without clearing.
- **A fixed status bar** (Android's demo mode), so the clock and the battery are the same in every shot; `shots.sh` below sets it before each run:

```bash
adb shell settings put global sysui_demo_allowed 1
adb shell am broadcast -a com.android.systemui.demo -e command enter
adb shell am broadcast -a com.android.systemui.demo -e command clock -e hhmm 0900
adb shell am broadcast -a com.android.systemui.demo -e command battery -e level 100 -e plugged false
adb shell am broadcast -a com.android.systemui.demo -e command network -e wifi show -e level 4
adb shell am broadcast -a com.android.systemui.demo -e command notifications -e visible false
```

  iOS Simulator (not run here): `xcrun simctl status_bar booted override --time 9:00 --batteryLevel 100 --batteryState charged`.
- **What changes by itself** (free storage, counters, dates) can't be masked in Maestro: show screens without it, crop, or use demo data that doesn't change. Each shot's tolerance is set on its own (`thresholdPercentage`); a larger font scale dropped the match to 95% here, and the shot failed at 99%.

## Maestro

The flow carries the article's tag and takes its shots through a shared subflow, which writes the shot on a refresh and compares it on a check. In docs mode it records a video; `label` on a command is what its caption is keyed by.

`.maestro/open-settings.yaml`:

```yaml
appId: com.android.settings
tags:
  - doc:open-settings
---
- stopApp
- runFlow:
    when:
      true: ${MODE == 'docs'}
    commands:
      - startRecording: videos/${LOCALE}/open-settings
- launchApp:
    label: the user opens Settings
- waitForAnimationToEnd
- runFlow:
    file: subflows/shot.yaml
    env:
      SHOT: public/${LOCALE}/images/open-settings/settings-home
- runFlow:
    when:
      true: ${MODE == 'docs'}
    commands:
      - scroll:
          label: the user scrolls through the sections
      - waitForAnimationToEnd
      - stopRecording
```

`.maestro/subflows/shot.yaml` (kept out of `.maestro/`'s top level, which Maestro runs as flows):

```yaml
# The shared snapshot step: refresh writes the shot into the guide, check compares the screen with it.
# Called with SHOT=<guide-relative path without .png> and MODE=refresh|check|docs (docs takes no shot).
appId: com.android.settings
---
- runFlow:
    when:
      true: ${MODE == 'refresh'}
    commands:
      - takeScreenshot: ${SHOT}
- runFlow:
    when:
      true: ${MODE == 'check'}
    commands:
      - assertScreenshot:
          path: ../../guide/${SHOT}.png
          thresholdPercentage: 99
```

Maestro writes screenshots and recordings only inside its output folder, as `<run>/<flow>/takeScreenshot/<path>.png` and `<run>/<flow>/startRecording/<path>.mp4`. A small script runs the flows for one locale and copies the results to their places: shots into `guide/`, videos and their captions into `guide/site/videos/<audience>/<locale>/`, by the audience of the article (`site.md` keeps internal videos off the public site).

`shots.sh`:

```sh
#!/bin/sh
# Takes the guide's shots on the running Android device, one locale at a time: ./shots.sh refresh|check|docs <locale>
# docs records the videos (flows with startRecording) into guide/site/videos/<audience>/<locale>/ with their captions,
# the audience being the folder that holds the article.
# The app's language is set per app (Android 13+), after clearing its data: `pm clear` also resets the app's
# language, so the flows launch the app without clearState.
# Maestro writes screenshots only under its output folder (<run>/<flow>/takeScreenshot/<path>); refresh copies
# them into guide/ at the same <path>.
set -eu
mode=$1 locale=$2 app=com.android.settings out=.maestro-out
# A fixed status bar: the same clock, battery and signal in every shot.
adb shell settings put global sysui_demo_allowed 1
for cmd in "enter" "clock -e hhmm 0900" "battery -e level 100 -e plugged false" "network -e wifi show -e level 4" "notifications -e visible false"; do
  # shellcheck disable=SC2086
  adb shell am broadcast -a com.android.systemui.demo -e command $cmd >/dev/null
done
adb shell pm clear "$app" >/dev/null
adb shell cmd locale set-app-locales "$app" --locales "$locale"
rm -rf "$out"
maestro test --no-ansi --test-output-dir "$out" -e MODE="$mode" -e LOCALE="$locale" .maestro/
if [ "$mode" = refresh ]; then
  find "$out" -path '*/takeScreenshot/*' -name '*.png' | while read -r f; do
    rel=${f#*/takeScreenshot/}
    mkdir -p "guide/$(dirname "$rel")" && cp "$f" "guide/$rel" && echo "shot: guide/$rel"
  done
fi
if [ "$mode" = docs ]; then
  find "$out" -path '*/startRecording/*' -name '*.mp4' | while read -r f; do
    flow_dir=${f%%/startRecording/*}
    article=$(basename "$f" .mp4)
    file=$(ls guide/*/"$locale"/*/"$article".md* | head -1)
    audience=$(echo "$file" | cut -d/ -f2)
    dest=guide/site/videos/$audience/$locale
    mkdir -p "$dest" && cp "$f" "$dest/$article.mp4"
    node captions.mjs "$flow_dir/commands.json" "guide/$audience/$locale/captions.json" "$dest/$article.vtt"
    echo "video: $dest/$article.mp4"
  done
fi
```

`captions.mjs` builds the caption track from the recorded flow's command log:

```js
// Builds a WebVTT caption track for a Maestro recording: node captions.mjs <commands.json> <captions.json> <out.vtt>
// One cue per command that has a `label`, from its start relative to startRecording, with the text that
// captions.json gives for that label; labels without a caption get no cue.
import { readFileSync, writeFileSync } from 'node:fs';

const [commandsFile, captionsFile, out] = process.argv.slice(2);
const commands = JSON.parse(readFileSync(commandsFile, 'utf8'));
const captions = JSON.parse(readFileSync(captionsFile, 'utf8'));
const name = (c) => Object.keys(c.command ?? {})[0];
const start = commands.find((c) => name(c) === 'startRecordingCommand')?.metadata.timestamp;
const stop = commands.find((c) => name(c) === 'stopRecordingCommand')?.metadata.timestamp;
if (!start || !stop) throw new Error('the flow has no startRecording/stopRecording');
const cues = commands
  .map((c) => ({ at: c.metadata.timestamp, label: c.command[name(c)]?.label }))
  .filter((c) => c.label && captions[c.label] && c.at >= start && c.at <= stop);
const stamp = (ms) => new Date(ms).toISOString().slice(11, 23);
const lines = ['WEBVTT', ''];
cues.forEach((c, i) => lines.push(`${stamp(c.at - start)} --> ${stamp((cues[i + 1]?.at ?? stop) - start)}`, captions[c.label], ''));
writeFileSync(out, lines.join('\n'));
```

| Run | Command | Result |
|---|---|---|
| Check (CI, every PR touching the app or `guide/`, and nightly) | `./shots.sh check <locale>` | fails on a screen below its shot's threshold, with the match in the output |
| Refresh | `./shots.sh refresh <locale>` | rewrites the shots; look at each before committing it |
| Videos (publish) | `./shots.sh docs <locale>` | an `.mp4` (H.264) and a `.vtt` per flow that records; a job with an emulator runs it and passes the videos to the publish job (`site.md`) |

Look at a recorded video's first frame on macOS with `qlmanage -t -s 360 -o . <video>.mp4`; the Playwright image's ffmpeg doesn't read H.264.

## Cucumber-JS with WebdriverIO and Appium

The same contract through Gherkin: the scenario is tagged `@doc:<article>` and names its shots on the shared step. Here the step writes the shot on a refresh and records the video in docs mode; compare shots on a check with the project's visual-check tool (for WebdriverIO, `@wdio/visual-service`), which this run didn't cover. A shot taken this way passed Maestro's check of the same screen.

```js
// Cucumber-JS + WebdriverIO + Appium (UiAutomator2). The device and the app's language are prepared before the
// run (the app's data cleared, then its language set), so the session keeps the app state (noReset).
import { Before, After, Given, Then, setDefaultTimeout } from '@cucumber/cucumber';
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { remote } from 'webdriverio';

setDefaultTimeout(120_000);
const guide = resolve(import.meta.dirname, '../../../guide');
const locale = process.env.LOCALE ?? 'en';
const mode = process.env.MODE ?? 'check';

Before(async function ({ pickle }) {
  this.article = pickle.tags.map((t) => t.name).find((t) => t.startsWith('@doc:'))?.slice(5);
  this.driver = await remote({
    hostname: '127.0.0.1', port: 4723, logLevel: 'error',
    capabilities: {
      platformName: 'Android', 'appium:automationName': 'UiAutomator2', 'appium:udid': process.env.UDID ?? 'emulator-5554',
      'appium:appPackage': 'com.android.settings', 'appium:appActivity': '.Settings', 'appium:noReset': true,
    },
  });
  if (mode === 'docs') await this.driver.startRecordingScreen();
});

After(async function () {
  if (mode === 'docs' && this.article) {
    const video = await this.driver.stopRecordingScreen();
    const out = resolve(guide, 'site/public/videos', locale, `${this.article}.mp4`);
    mkdirSync(dirname(out), { recursive: true });
    writeFileSync(out, Buffer.from(video, 'base64'));
  }
  await this.driver.deleteSession();
});

Given('the user opens Settings', async function () {
  await this.driver.$('android=new UiSelector().resourceId("com.android.settings:id/search_action_bar")').waitForDisplayed();
});

// The shared snapshot step. Refresh writes the shot into the guide; check mode compares through the project's
// visual-check tool (for WebdriverIO, @wdio/visual-service), not shown here.
Then('the guide shows {string}', async function (shot) {
  if (mode !== 'refresh') return;
  const file = resolve(guide, 'public', locale, 'images', this.article, `${shot}.png`);
  mkdirSync(dirname(file), { recursive: true });
  await this.driver.saveScreenshot(file);
});
```

Run with the Appium server up and the device prepared as above: `MODE=refresh LOCALE=en npx cucumber-js`. Keep Appium's drivers inside the project (`APPIUM_HOME=<project>/.appium-home`), so a run doesn't depend on what is installed in the home folder.

## iOS (not run here)

The same flows run on an iOS Simulator with Maestro or Appium (XCUITest). Name a shot `<shot>.ios.png` only where the iOS screen differs; otherwise the Android shot stands for both. Set the app's language with the simulator's per-app language or the app's launch arguments (`-AppleLanguages "(ar)"`), and check it in the first shot.
