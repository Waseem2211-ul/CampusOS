# CampusOS 2.0

**Created by Mohammed Waseem A**  
An academic workspace for one computer science department.

This package contains the editable React and TypeScript interface, a compiled copy for first launch, a FastAPI service, local sample data, tests and VS Code tasks. The records, organizations and marks are fictional. The credited demo account uses the creator’s display name.

## Quick start on Fedora

With the original ZIP in Downloads, run the following in a terminal. It works even if the terminal starts in a different directory.

```bash
python3 ~/Downloads/CampusOS_v2.zip --studio
```

This creates an editable **CampusOS_v2** directory in your home folder and opens it in a new VS Code window if the code command is installed. It installs dependencies in that project, starts FastAPI and Vite together and opens the local application. Use Python 3.10+ and Node 22.12+ with npm. The first installation requires a connection. If Node.js is unavailable, the archive starts the included compiled interface instead. Use the address printed in the terminal. The launcher can select a different port when one is occupied.

Omit `--studio` for the faster compiled demo without Node. Repeating the ZIP command uses the previously extracted project and keeps your edits. To start live editing directly from the extracted project, run `python3 run.py --studio` or choose **Terminal → Run Task → CampusOS | Live editing**. Ctrl+C stops both servers.

**Your existing project stays separate.** This version starts with a new sample database. To reuse a previous demo, stop both servers. Back up the original demo.sqlite3 and copy it into the new project before first launch. If the new copy already has a demo.sqlite3, move that file to a different backup folder first. New profile and semester tables are added at startup. Keep the old copy available until you have checked your data. The launcher never imports earlier secrets.

## What's new

- Dashboard statistics count up, including an attendance ring and CGPA sparkline. The clock and skyline follow Indian Standard Time. The hero switches across morning, afternoon, evening and night. Reduced motion settings are respected.
- Select points in **CGPA history** on Overview or Marks & GPA. Past terms are recorded separately from the current CGPA. The demo student uses sample history. An HOD or administrator can add and update prior semesters in Department.
- Open **Calendar** to browse exams, events, assignments, drives, and reminders. Select a date to view its timetable and add a personal task. Assignments close at the end of the stated day in India. The dashboard countdown refreshes every 15 seconds.
- Click your profile in the header to set a preferred name, headline and photo. A cropped photo is stored on the app server for this account. Keep demo profiles fictional.
- Open the notification bell to refresh your activity, filter unread items or mark everything read. Read status is saved per account in the current browser.
- Open **Ask Campus** to ask about your schedule and records, or choose a study document for source excerpts. The floating chat supports local answers and optional model responses with your own configured API key. Each question is processed separately.

## 1. Open the project manually

Extract the ZIP first. In VS Code choose **File → Open Folder** and select the **CampusOS_v2** folder containing this README and run.py. Use **Terminal → New Terminal**. Use Python 3.12 if possible. The first launch requires internet access to install Python packages. You can leave all cloud settings blank.

| Purpose | Windows PowerShell | Fedora or Linux |
|---|---|---|
| Start the local app | `py run.py` | `python3 run.py` |
| Run automated tests | `py run.py --test` | `python3 run.py --test` |
| Run the backend with live reload | `py run.py --dev` | `python3 run.py --dev` |
| Repair Python dependencies | `py run.py --install` | `python3 run.py --install` |

On Windows, if only the python command is available, substitute `python` for `py`. VS Code also has **Terminal → Run Task → CampusOS | Run demo**.

The launcher creates a Python environment in .venv, installs the packages in requirements.txt and opens [the local dashboard](http://127.0.0.1:8000). If the browser stays closed, use that link. Keep the terminal running. Stop with **Ctrl+C**. There is no need to activate the environment manually.

Choose **Try demo → Student → Open workspace**. To change roles, sign out at the bottom of the navigation. The mobile menu opens from the upper left. The moon switches themes. The profile opens your campus card. Press **Ctrl+K** to find pages, assignments, drives and posts.

## 2. See all five roles in action

| Role | Try this | Expected result |
|---|---|---|
| Faculty | Publish a new assignment with today's due date. Under Attendance, generate a QR code for today's class. | The work appears on student dashboards. The attendance code lasts three minutes. |
| Student | Enter the code, submit a text answer or repository URL, then apply to an eligible placement. | Your record shows one attendance mark, a submission and an application. |
| Faculty | Expand the submission under Assignments, enter a mark and feedback. | A graded submission becomes read-only for the student. |
| Placement officer | Expand applications under Placements. Move the applicant to Interview. | The applicant sees their new stage in Placements and Updates. |
| Head of department | Check Department, then use Timetable to change a room. | The chart uses the same records. The weekly schedule reflects the change. |
| Administrator | Register a throwaway account first through Register, then log in as administrator. Change the new user's role under Accounts. | The account is signed out and gets the new role on its next login. The five sample roles are locked. |

To simulate two users, use separate browser profiles or a normal and a private window. Tabs in the same profile share the login. Use the refresh button after another user saves. For the QR flow, a phone can read the code as text and the student can type it into the laptop. The QR contains just a short code. It does not open your laptop’s local server. A manual roll replaces the existing period record.

## 3. Explore study features

- Open **Study room** as the demo student. Try “How many classes can I miss and maintain 75%?” or “What are my deadlines?” under **Ask about my campus**. This uses local rules and your own records. A course code such as CS3501 limits the attendance calculation.
- In **Study assistant**, choose the sample compiler notes or upload sample-notes.txt. Try “What is a lexeme?” Open the sources to compare the extracted passages.
- Try **Quiz**, **Flashcards**, **Summary** and **Plan**. Local mode uses keyword matches, excerpts, blanked words and a three-day template. It works without model credits. Page numbers refer to original PDF pages. TXT is one page.
- To try generative answers, follow [the optional setup](SETUP.md). The cloud toggle appears only when the key and model are configured. You can ask for a Tamil or Tanglish explanation. Check the result against the cited material.
- Use only small trusted text PDFs or UTF-8 TXT files. PDF scans need OCR first. The parser accepts up to 50 pages and 5 MB, retains up to 15,000 characters per PDF page or 120,000 per TXT file, and the assistant selects up to five passages. A summary can miss topics in longer files.

## 4. Edit the source

The basic run.py command serves web/dist, which is included so the demo does not require Node.js. Live editing requires Node 22.12+ and npm. The single --studio command above is the simplest way to start both servers. If you prefer two independent terminals, stop the initial server and open them in the project root.

**Terminal 1** runs the backend. On Windows use `py run.py --dev`. On Fedora use `python3 run.py --dev`.

**Terminal 2** runs the live interface.

```sh
cd web
npm ci
npm run dev
```

Open [the development interface](http://127.0.0.1:5173). It forwards API requests to port 8000. If npm is blocked by PowerShell, run `npm.cmd ci` and `npm.cmd run dev`. After editing, stop the frontend, run `npm run build` inside web and restart the normal launcher. This updates the bundled interface.

| Change | File to open |
|---|---|
| Navigation, sign-in, overview, theme, search | web/src/main.tsx |
| Colors, spacing and responsive breakpoints | web/src/style.css |
| Animated skyline, campus time and deadlines | web/src/Campus.tsx and web/src/time.ts |
| New dashboard styling | web/src/upgrade.css |
| Calendar and grade trends | web/src/Calendar.tsx and web/src/Progress.tsx |
| Profile editor and alert panel | web/src/AccountPanel.tsx and web/src/Updates.tsx |
| Floating campus assistant | web/src/Assistant.tsx |
| Shared components, timetable rows and forms | web/src/ui.tsx |
| API types, project credit and attendance math | web/src/model.ts |
| Timetable, grades, attendance and accounts | web/src/Academics.tsx |
| Department chart | web/src/ClassChart.tsx |
| Events, notices, tasks and placements | web/src/CampusLife.tsx |
| Document assistant and campus questions | web/src/Study.tsx and web/src/MyCampus.tsx |
| Data model, demo students, courses and periods | server/store.py |
| Logins, permissions, actions and state | server/main.py |
| PDF extraction, retrieval and OpenRouter | server/study.py |
| Automated workflow tests | tests/test_campus.py |

For a first edit, change the hero greeting in main.tsx, save it, and check that the page on port 5173 updates. Then add a new notice as faculty and follow the request from CampusLife.tsx through the post action in main.py to the board table in store.py.

## 5. Make it your own in seven days

| Day | Your work | How to verify |
|---|---|---|
| 1 | Run it, review the source map, edit the colors and greeting. | Open the student dashboard on desktop and mobile. |
| 2 | Customize the weekly timetable and course list for a fictional section. | Compare two attendance calculations by hand. |
| 3 | Trace the assignment flow and add a test for a late submission. | A late answer should be refused by the server. |
| 4 | Test ten questions against a set of your own study notes. | Record relevant passages and missed questions. |
| 5 | Test placement cutoffs and event registration. | Try a student exactly at the cutoff and one below it. |
| 6 | Review all five roles and personalize the demo data. | Check that a student cannot change marks. |
| 7 | Run tests, rebuild the interface and record a two-minute walkthrough. | Show an assignment, its grade and a cited note answer. |

## Scope

This is a single-department learning MVP. It includes campus posts and RSVP counts, assessment results, tasks, an editable timetable, a GPA estimator and in-app updates on refresh. It does not send applications to employers, send emails to students, verify classroom presence, stream live notifications, provide a vector search index or issue official credentials. Recorded CGPA is maintained by authorized staff. A student calculator estimate has no effect on eligibility.

Use fictional records during development. Demo mode permits local access to every role. Keep it on your laptop. See [SETUP.md](SETUP.md) before trying a separate private server. The original app is credited to Mohammed Waseem A. Bundled libraries, icons and fonts retain their own notices in THIRD-PARTY-NOTICES.txt.

## Version 5.0
See [VERSION5.md](VERSION5.md) for new features and verification limits.
