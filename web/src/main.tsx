import { useState, useEffect, useRef } from "react";
import { createRoot } from "react-dom/client";
import { MotionConfig, motion } from "framer-motion";
import {
  ArrowRight,
  Search,
  Sun,
  Moon,
  Menu,
  X,
  LogOut,
  LayoutGrid,
  ClipboardCheck,
  CalendarDays,
  Files,
  ChartNoAxesColumn,
  Sparkles,
  BriefcaseBusiness,
  MessagesSquare,
  ListChecks,
  Users,
  Building2,
  Bell,
  ChevronRight,
  GraduationCap,
  UserRound,
  RefreshCw,
  ArrowUpRight,
} from "lucide-react";
import "@fontsource-variable/inter/index.css";
import "@fontsource-variable/manrope/index.css";
import "./style.css";
import "./upgrade.css";
import Calendar from "./Calendar";
import { CalendarRange } from "lucide-react";
import { ProgressChart, Counter, MiniChart } from "./Progress";
import { campusClock, useClock } from "./time";
import AccountPanel, { display, Avatar } from "./AccountPanel";
import Assistant from "./Assistant";
import { Updates, notifications, readSet } from "./Updates";
import Campus from "./Campus";
import {
  Config,
  Data,
  Props,
  Role,
  roles,
  Page,
  api,
  date,
  pending,
  pct,
  students,
  short,
  avg,
} from "./model";
import { Credit, Logo, Panel, Schedule, Deadlines, Empty, More } from "./ui";
import {
  Attendance,
  Timetable,
  Assignments,
  Grades,
  Department,
  Accounts,
} from "./Academics";
import { Placements, Board, Tasks } from "./CampusLife";
import Study from "./Study";

const nav = {
  Overview: LayoutGrid,
  Attendance: ClipboardCheck,
  Timetable: CalendarDays,
  Calendar: CalendarRange,
  Assignments: Files,
  "Marks & GPA": ChartNoAxesColumn,
  "My tasks": ListChecks,
  "Study room": Sparkles,
  Placements: BriefcaseBusiness,
  "Campus board": MessagesSquare,
  Department: Building2,
  Accounts: Users,
};
const pages = {
  Overview,
  Attendance,
  Timetable,
  Calendar,
  Assignments,
  "Marks & GPA": Grades,
  "My tasks": Tasks,
  "Study room": Study,
  Placements,
  "Campus board": Board,
  Department,
  Accounts,
};
function Login({ c, refresh }: { c: Config; refresh: () => Promise<void> }) {
  const [mode, setMode] = useState(c.demo ? "demo" : "login"),
    [role, setRole] = useState<Role>("student"),
    [busy, setBusy] = useState(false),
    [error, setError] = useState("");
  const local = !c.demo && !c.auth;
  const activating = mode === "activate";
  return (
    <div className="login">
      <main>
        <Logo />
        <div className="signin">
          <h1>{activating ? "Activate account" : mode === "register" ? "Get started." : "Welcome back."}</h1>
          <p>
            {mode === "demo"
              ? "Choose a role to explore the CSE workspace with sample data."
              : mode === "register"
                ? "Create your student account."
                : "Sign in with your campus account."}
          </p>
          {c.demo && (
            <div className="tabs">
              {["demo", "login", "register"].map((m, i) => (
                <button
                  key={m}
                  className={mode === m ? "chosen" : ""}
                  onClick={() => {
                    setMode(m);
                    setError("");
                  }}
                >
                  {["Try demo", "Sign in", "Register"][i]}
                </button>
              ))}
            </div>
          )}
          <form
            key={mode}
            className="stack"
            onSubmit={async (e) => {
              e.preventDefault();
              setBusy(true);
              setError("");
              try {
                const res = await api<{ message?: string }>("login", {
                  mode,
                  role,
                  ...Object.fromEntries(new FormData(e.currentTarget)),
                });
                if (res.message) {
                  setError(res.message);
                  setMode("login");
                } else await refresh();
              } catch (e) {
                setError(String(e).replace("Error: ", ""));
              } finally {
                setBusy(false);
              }
            }}
          >
            {mode === "demo" ? (
              <div className="rolelist">
                {(Object.keys(roles) as Role[]).map((r, i) => {
                  const Icon = [
                    GraduationCap,
                    UserRound,
                    Building2,
                    BriefcaseBusiness,
                    Users,
                  ][i];
                  return (
                    <button
                      key={r}
                      type="button"
                      aria-pressed={role === r}
                      className={role === r ? "selected" : ""}
                      onClick={() => setRole(r)}
                    >
                      <Icon size={19} />
                      {roles[r]}
                      <i />
                    </button>
                  );
                })}
              </div>
            ) : (
              <>
                {mode === "register" && (
                  <label>
                    Full name
                    <input
                      name="name"
                      autoComplete="name"
                      required
                      maxLength={65}
                    />
                  </label>
                )}
                {mode === "name" ? (
                  <>
                    <label>Full name with initials
                      <input name="name" autoComplete="username" required maxLength={65} />
                    </label>
                    <label>Date of birth
                      <input name="dob" type="date" required />
                    </label>
                  </>
                ) : (
                  <label>
                    {activating ? "Register number" : local && mode === "login" ? "Email or register number" : "Email address"}
                    <input name="email" inputMode={activating ? "numeric" : undefined}
                      maxLength={activating ? 12 : 200} type={local && mode !== "register" ? "text" : "email"}
                      required autoComplete="username" />
                  </label>
                )}
                {activating && (
                  <label>Private activation code from your administrator
                    <input name="invite" required autoComplete="one-time-code" />
                  </label>
                )}
                <label>
                  {activating ? "Choose a password" : "Password"}
                  <input
                    type="password"
                    name="password"
                    required
                    minLength={activating ? 12 : 8}
                    maxLength={128}
                    autoComplete={
                      activating || mode === "register" ? "new-password" : "current-password"
                    }
                    placeholder={activating ? "12 or more characters" : "Enter password"}
                  />
                </label>
              </>
            )}
            {error && (
              <div className="alert" role="alert">
                {error}
              </div>
            )}
            <button disabled={busy} className="primary tall">
              {busy
                ? "Opening…"
                : mode === "demo"
                  ? "Open workspace"
                  : mode === "register"
                    ? "Create account"
                    : activating ? "Activate and sign in" : "Sign in"}
              <ArrowRight size={18} />
            </button>
          </form>
          {local && mode === "login" && (
            <div className="stack">
              <button className="link mt-4" onClick={() => { setMode("name"); setError(""); }}>
                Sign in with name and date of birth
              </button>
              <button className="link" onClick={() => { setMode("activate"); setError(""); }}>
                Activate student account
              </button>
            </div>
          )}
          {!c.demo && (
            <button
              className="link mt-4"
              onClick={() => {
                setMode(mode === "login" ? "register" : "login");
                setError("");
              }}
            >
              {mode === "login"
                ? "Create a student account"
                : "Back to sign in"}
            </button>
          )}
        </div>
        <Credit />
      </main>
      <aside>
        <div className="poster">
          <div className="eyebrow">
            <Sparkles size={15} /> CampusOS &nbsp; / &nbsp; CSE
          </div>
          <h2>
            Your campus,
            <br />
            in one place.
          </h2>
        </div>
        <Campus />
      </aside>
    </div>
  );
}
function Overview(p: Props) {
  const { d, go } = p,
    s = d.me.role === "student",
    office = d.me.role === "placement",
    team = students(d);
  const { phase, greeting } = campusClock(useClock());
  const tasks = (s ? pending(d) : d.work).filter((w) => w.due >= d.today);
  const name = display(d);
  const active = d.drives.filter((x) => x.due >= d.today);
  const info: [Page, string, string | number, string][] = s
    ? [
        ["Attendance", "Attendance", pct(d.attendance), "All courses"],
        ["Marks & GPA", "CGPA", d.me.cgpa?.toFixed(2) ?? "—", "Out of 10"],
        ["Assignments", "Assignments", tasks.length, "Awaiting submission"],
        ["Placements", "Open drives", active.length, "Campus placements"],
      ]
    : office
      ? [
          [
            "Placements",
            "Open drives",
            active.length,
            "Accepting applications",
          ],
          [
            "Placements",
            "Applications",
            d.applications.length,
            "Across all drives",
          ],
          [
            "Placements",
            "Selected",
            d.applications.filter((a) => a.status === "Selected").length,
            "Placements",
          ],
          ["Campus board", "Posts", d.board.length, "Campus updates"],
        ]
      : [
          [
            d.me.role === "faculty" ? "Attendance" : "Department",
            "Students",
            team.length,
            "CSE department",
          ],
          ["Attendance", "Attendance", pct(d.attendance), "Class average"],
          [
            "Assignments",
            "To grade",
            d.answers.filter((a) => a.score == null).length,
            "Submissions",
          ],
          [
            "Marks & GPA",
            "Mean score",
            d.marks.length ? avg(d.marks.map((m) => m.score)).toFixed(1) : "—",
            "Out of 100",
          ],
        ];
  const target = s
    ? "Study room"
    : office
      ? "Placements"
      : d.me.role === "admin"
        ? "Accounts"
        : d.me.role === "hod"
          ? "Department"
          : "Attendance";
  return (
    <>
      <section className={"hero " + phase}>
        <Campus />
        <div className="copy">
          <div className="eyebrow">
            <CalendarDays size={15} />
            {date(d.today).toLocaleDateString("en-IN", {
              weekday: "long",
              month: "long",
              day: "numeric",
              year: "numeric",
            })}
          </div>
          <h1>
            {greeting}, {name}.
          </h1>
          <p>
            {s
              ? tasks.length
                ? "You have " +
                  tasks.length +
                  " pending assignment" +
                  (tasks.length === 1 ? "" : "s") +
                  ". Next deadline · " +
                  short(tasks[0].due) +
                  "."
                : "You’re up to date with your assignments."
              : roles[d.me.role] +
                " workspace · Computer Science & Engineering"}
          </p>
          <div className="hero-buttons">
            <button onClick={() => go(target)}>
              {s ? <Sparkles size={16} /> : <LayoutGrid size={16} />}{" "}
              {s
                ? "Open study room"
                : office
                  ? "Manage drives"
                  : target === "Attendance"
                    ? "Take attendance"
                    : "Open " + target.toLowerCase()}{" "}
              <ArrowUpRight size={16} />
            </button>
            <button className="ghost" onClick={() => go("Calendar")}>
              <CalendarRange size={16} />
              Calendar
            </button>
          </div>
        </div>
      </section>
      {s && <section className="panel stack" style={{padding:16}}><h3>Academic intelligence</h3><small>Attendance projection · assumes you attend every upcoming class; not a prediction of actual attendance.</small>{Object.entries(p.c.courses).map(([id,title])=>{const rows=d.attendance.filter(a=>a.course===id && a.uid===d.me.id);const present=rows.filter(a=>a.present).length;const needed=Math.max(0,Math.ceil((.75*rows.length-present)/.25));return <div key={id} className="row"><span className="grow">{title}</span><small>{rows.length?`${needed} consecutive classes to reach 75%` : "No attendance records"}</small></div>})}<small>Library: {d.notes.length} documents · Pending assignments: {tasks.length} · Open personal tasks: {d.tasks.filter(t=>!t.done).length}</small></section>}
      <div className="metrics">
        {info.map(([path, title, count, desc], i) => {
          const Icon = nav[path];
          return (
            <button key={title} onClick={() => go(path)}>
              <div className="flex items-center gap-2.5">
                <span
                  className={"symbol " + ["purple", "teal", "peach", "blue"][i]}
                >
                  <Icon size={18} />
                </span>
                {title}
              </div>
              <Counter value={count} />
              <MiniChart title={title} d={d} />
              <small>{desc}</small>
              <ArrowUpRight className="jump" size={16} />
            </button>
          );
        })}
      </div>
      <div className="columns">
        {office ? (
          <Panel
            title="Recruitment"
            action={<More click={() => go("Placements")} />}
          >
            {active.map((x) => (
              <div className="item" key={x.id}>
                <b>{x.company}</b>
                <span>{x.title}</span>
              </div>
            ))}
            {!active.length && <Empty>Create your first drive.</Empty>}
          </Panel>
        ) : (
          <div className="stack">
            <Schedule {...p} compact />
            {s && <ProgressChart d={d} />}
          </div>
        )}
        <div className="stack">
          {!office && <Deadlines {...p} items={tasks} />}
          <Panel
            title="Campus board"
            action={<More click={() => go("Campus board")} />}
          >
            {d.board.slice(0, office ? 4 : 2).map((x) => (
              <button
                className="item full"
                key={x.id}
                onClick={() => go("Campus board")}
              >
                <span className="badge purple">{x.kind}</span>
                <b className="grow">{x.title}</b>
                <small>{short(x.day)}</small>
              </button>
            ))}
            {!d.board.length && <Empty>No posts yet.</Empty>}
          </Panel>
          {s && (
            <Panel
              title="My checklist"
              action={<More click={() => go("My tasks")} />}
            >
              {d.tasks.slice(0, 4).map((t) => (
                <div className="item" key={t.id}>
                  <label className="tick grow">
                    <input
                      type="checkbox"
                      checked={!!t.done}
                      onChange={() =>
                        p.act(
                          "toggle",
                          { id: t.id },
                          t.done ? "Reopened" : "Completed",
                        )
                      }
                    />
                    <span className={t.done ? "line-through" : ""}>
                      {t.title}
                    </span>
                  </label>
                  <small>{short(t.due)}</small>
                </div>
              ))}
              {!d.tasks.length && <Empty>No personal tasks yet.</Empty>}
              <button className="secondary mt-4" onClick={() => go("Calendar")}>
                Plan a task
              </button>
            </Panel>
          )}
        </div>
      </div>
    </>
  );
}

function App() {
  const [c, setC] = useState<Config>(),
    [d, setD] = useState<Data>(),
    [loading, load] = useState(true),
    [page, setPage] = useState<Page>("Overview"),
    [menu, openMenu] = useState(false),
    [modal, open] = useState(""),
    [query, search] = useState(""),
    [msg, setMsg] = useState(""),
    [dark, theme] = useState(localStorage.getItem("theme") !== "light");
  const timer = useRef(0);
  const now = useClock();
  const [seen, mark] = useState<string[]>([]);
  useEffect(() => {
    mark(d ? readSet(d.me.id) : []);
  }, [d?.me.id]);
  useEffect(() => {
    if (!d) return;
    if (campusClock(now).today !== d.today)
      refresh().catch((e) => notify(String(e)));
  }, [now]);
  function read(ids: string[]) {
    if (!d) return;
    const unique = Array.from(new Set(ids)).slice(-2000);
    mark(unique);
    try {
      localStorage.setItem("campus-seen-" + d.me.id, JSON.stringify(unique));
    } catch {}
  }
  function notify(t: string) {
    setMsg(t.replace(/^Error: /, ""));
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setMsg(""), 4200);
  }
  function go(p: Page) {
    setPage(p);
    openMenu(false);
    open("");
    search("");
    window.scrollTo({ top: 0 });
  }
  function expired() {
    setD(undefined);
    go("Overview");
  }
  async function refresh() {
    try {
      setD(await api<Data>("state"));
    } catch (e) {
      if (String(e).includes("Please sign in")) expired();
      else throw e;
    }
  }
  async function act(action: string, body: object, msg = "Changes saved") {
    try {
      await api("do/" + action, body);
      await refresh();
      notify(msg);
      return true;
    } catch (e) {
      notify(String(e));
      return false;
    }
  }
  async function start() {
    try {
      const conf = await api<Config>("config");
      setC(conf);
      if (conf.session) await refresh();
    } catch (e) {
      notify(String(e));
    } finally {
      load(false);
    }
  }
  useEffect(() => {
    start();
    window.addEventListener("expired", expired);
    return () => window.removeEventListener("expired", expired);
  }, []);
  useEffect(() => {
    document.documentElement.classList.toggle("dark", dark);
    localStorage.setItem("theme", dark ? "dark" : "light");
  }, [dark]);
  useEffect(() => {
    function key(e: KeyboardEvent) {
      if (e.key === "Escape") {
        open("");
        openMenu(false);
      }
      if (d && (e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        search("");
        open("Search");
      }
    }
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, [d]);
  if (loading)
    return (
      <div className="center">
        <Logo />
      </div>
    );
  if (!c)
    return (
      <div className="center">
        <p>Start FastAPI and refresh this tab.</p>
        <button className="primary" onClick={start}>
          Retry
        </button>
      </div>
    );
  if (!d) return <Login c={c} refresh={refresh} />;
  const role = d.me.role,
    Screen = pages[page];
  const links = (Object.keys(nav) as Page[]).filter((x) =>
    x === "Accounts"
      ? role === "admin"
      : x === "Department"
        ? ["admin", "hod"].includes(role)
        : role !== "placement" ||
          !["Attendance", "Marks & GPA", "Timetable", "Assignments"].includes(
            x,
          ),
  );
  const searchitems: [Page, string][] = [
    ...links.map((x) => [x, x] as [Page, string]),
    ...d.board.map((b) => ["Campus board", b.title] as [Page, string]),
    ...d.drives.map(
      (x) => ["Placements", x.company + " · " + x.title] as [Page, string],
    ),
    ...(role === "placement"
      ? []
      : d.work.map((x) => ["Assignments", x.title] as [Page, string])),
  ];
  const found = searchitems.filter((x) =>
    x[1].toLowerCase().includes(query.toLowerCase()),
  );
  const updates = notifications(d);
  const unread = updates.filter((u) => !seen.includes(u.id)).length;
  const signOut = async () => {
    try {
      await api("logout", {});
      expired();
      setMsg("");
    } catch (e) {
      notify(String(e));
    }
  };
  const props = { d, c: { ...c, today: d.today }, go, act, notify, refresh };
  return (
    <div className="app">
      {menu && <div className="shade" onClick={() => openMenu(false)} />}
      <aside className={"side " + (menu ? "open" : "")}>
        <Logo />
        <div className="campusname">
          <span className="symbol purple">
            <GraduationCap size={21} />
          </span>
          <div>
            <b>CSE Department</b>
            <small>{c.demo ? "Demo workspace" : "Campus workspace"}</small>
          </div>
        </div>
        <nav>
          {links.map((x, i) => {
            const Icon = nav[x];
            return (
              <div key={x}>
                {(i === 0 || x === "Study room" || x === "Department") && (
                  <div className="groupname">
                    {i === 0
                      ? "Workspace"
                      : x === "Study room"
                        ? "Explore"
                        : "Manage"}
                  </div>
                )}
                <button
                  aria-current={x === page ? "page" : undefined}
                  onClick={() => go(x)}
                >
                  <Icon size={19} />
                  {x}
                  {x === "Assignments" &&
                    role === "student" &&
                    pending(d).some((w) => w.due >= d.today) && (
                      <span className="num">
                        {pending(d).filter((w) => w.due >= d.today).length}
                      </span>
                    )}
                </button>
              </div>
            );
          })}
        </nav>
        <div className="foot">
          <div id="assist-slot" />
          <button className="plain" onClick={signOut}>
            <LogOut size={17} />
            Sign out
          </button>
          <Credit />
        </div>
      </aside>
      <div className="body">
        <header>
          <button
            className="icon mobile"
            aria-label="Open navigation"
            onClick={() => openMenu(true)}
          >
            <Menu />
          </button>
          <span className="crumb">
            Workspace <ChevronRight size={14} />
          </span>
          <b className="grow">{page}</b>
          <button
            aria-label="Search"
            className="finder"
            onClick={() => {
              search("");
              open("Search");
            }}
          >
            <Search size={17} />
            <span>Search campus</span>
            <kbd>Ctrl K</kbd>
          </button>
          <button
            className="icon"
            aria-label="Refresh data"
            onClick={() =>
              refresh()
                .then(() => notify("Workspace refreshed"))
                .catch((e) => notify(String(e)))
            }
          >
            <RefreshCw />
          </button>
          <button
            className="icon"
            aria-label="Toggle theme"
            onClick={() => theme(!dark)}
          >
            {dark ? <Sun /> : <Moon />}
          </button>
          <button
            className="icon"
            aria-label="Updates"
            onClick={() => {
              open("Updates");
              refresh().catch((e) => notify(String(e)));
            }}
          >
            <Bell />
            {unread > 0 && <i title={unread + " unread"} />}
          </button>
          <button
            aria-label="Profile"
            className="profile"
            onClick={() => open("Profile")}
          >
            <Avatar d={d} />
            <span>
              <b>{display(d)}</b>
              <small>{roles[role]}</small>
            </span>
          </button>
        </header>
        <motion.main
          key={page}
          initial={{ opacity: 0.78, y: 8, scale: 0.997 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.28, ease: [0.2, 0.65, 0.25, 1] }}
        >
          <Screen {...props} />
        </motion.main>
      </div>
      <Assistant key={d.me.id} {...props} />
      {modal && (
        <div className="overlay" onClick={() => open("")}>
          <section
            className={"dialog " + (modal === "Updates" ? "glass" : "")}
            role="dialog"
            aria-modal="true"
            aria-label={modal}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="panelhead">
              <h2>{modal}</h2>
              <button
                className="icon"
                onClick={() => open("")}
                aria-label="Close"
              >
                <X />
              </button>
            </div>
            {modal === "Search" ? (
              <>
                <input
                  autoFocus
                  placeholder="Find pages, posts or drives"
                  value={query}
                  onChange={(e) => search(e.target.value)}
                />
                {found.map(([p, s], i) => (
                  <button key={i} className="item full" onClick={() => go(p)}>
                    {s}
                    <small>{p}</small>
                  </button>
                ))}
                {!found.length && <Empty>Nothing found.</Empty>}
              </>
            ) : modal === "Updates" ? (
              <Updates items={updates} seen={seen} read={read} go={go} />
            ) : (
              <AccountPanel
                {...props}
                logout={signOut}
                close={() => open("")}
              />
            )}
          </section>
        </div>
      )}
      {msg && (
        <div className="toast" role="status">
          {msg}
        </div>
      )}
    </div>
  );
}
createRoot(document.getElementById("root")!).render(
  <MotionConfig reducedMotion="user">
    <App />
  </MotionConfig>,
);
