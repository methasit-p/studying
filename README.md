# studying

Two study tools, hosted with GitHub Pages at **https://methasit-p.github.io/studying/**

| Path | What it is | Backend |
|---|---|---|
| `/` (`index.html`) | Study Timer: YPT-style subject timer with ranking | Its own Apps Script + Google Sheet |
| `/hub/` | Study Hub: tasks and deadlines, Google Classroom sync, Drive folders, summaries (สรุป) for each subject and course, email reminders, Ramkhamhaeng course planner and GPA, reading timer, bookstore, PDF tools, study music | `apps-script/study-hub/Code.gs` |

## Study Hub setup

Study Hub's page runs on GitHub Pages. Your data stays in your Google account: the page talks to your Apps Script, which reads and writes your Sheet, Drive, Classroom and Gmail.

1. **Update the Apps Script.** Open your Study Hub Apps Script project, replace all of `Code.gs` with `apps-script/study-hub/Code.gs` from this repo, and save. The other files (Index, Styles, App, App2) can stay; they are no longer served.
2. **Get the access key.** Choose `showApiKey` in the function menu, press **Run**, and copy the key from the execution log. Keep it private.
3. **Deploy.** Deploy > Manage deployments > edit (pencil) > Version: **New version**, with *Execute as: Me* and *Who has access: **Anyone***. Copy the URL ending in `/exec`.
4. **Connect.** Open https://methasit-p.github.io/studying/hub/, paste the URL and the key, and press Connect. Each browser asks once.

Optional: put the `/exec` URL in `hub/js/config.js` so you only paste the key on new devices. Never commit the key, because this repository is public.

### Summaries (สรุป)

Every subject page has a **Summaries** panel, and Ramkhamhaeng Hub has a **Summaries** tab with a list for each course. Add summary files from a computer or phone (up to 25 MB each), or add a link to a Drive file or any https page. Each summary can have a title and a short note.

- Files for a subject go to a `Summaries` folder inside that subject's Drive folder.
- Files for a Ramkhamhaeng course go to `Study Hub/Ramkhamhaeng summaries/<course code and name>`.
- The list is kept in the `Summaries` sheet. Removing a summary keeps the file in Drive unless you tick the box to move it to the trash.

This needs the updated `Code.gs`: copy it into Apps Script and deploy a new version (steps 1 and 3 above). Until then the panel shows a reminder.

### Use it as an app

The layout is built for phones: a tab bar at the bottom (Today, Tasks, Subjects, More) and a **+** button for adding a task in a few taps. Nothing changes in Apps Script for this.

- **Android APK**: download https://github.com/methasit-p/studying/releases/download/android-latest/study-hub.apk and open it to install. See `android-app/README.md`.
- **Install from the browser** (any phone or computer): Android Chrome, menu then *Install app*; iPhone Safari, Share then *Add to Home Screen*; desktop Chrome or Edge, the install icon in the address bar.
- Opened without internet, the app shows the tasks from the last time it loaded. Changes need internet.

### Security notes

- With access set to *Anyone*, the Apps Script URL is reachable by anyone, but every request must carry the access key, and only the functions listed in `API_FUNCTIONS` can be called.
- If the key leaks, run `resetApiKey` in the editor and connect again with the new key.
- The old Apps Script page is turned off (`SERVE_OLD_PAGE = false` in `Code.gs`), because with *Anyone* access it would have no key check.
- The reminder email's "Open Study Hub" button points to the GitHub Pages address automatically after you open the site once.

### Files

```
hub/index.html      page shell (was Index.html)
hub/css/styles.css  was Styles.html
hub/js/app.js       was App.html
hub/js/app2.js      was App2.html
hub/js/api.js       replaces google.script.run with fetch to the web app, plus the connect screen and offline copy
hub/js/shell.js     tab bar, Subjects and More pages, quick add, install and Android back button
hub/manifest.webmanifest, hub/sw.js, hub/icons/   make the site installable and open offline
android-app/        Android APK wrapper (Capacitor), built by .github/workflows/android-apk.yml
hub/js/config.js    optional default web app URL
apps-script/study-hub/Code.gs   backend with the JSON API (doPost) added
```
