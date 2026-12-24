import { ProgressChart, PriorGrades } from "./Progress";
import { countdown, useClock } from "./time";
import { useState } from "react";
import { Suspense, lazy } from "react";
const ClassChart = lazy(() => import("./ClassChart"));
import { QrCode, CheckCircle2 } from "lucide-react";
import {
  Props,
  api,
  students,
  pct,
  forecast,
  days,
  weekday,
  rosterName,
  avg,
  rate,
  short,
  courseColor,
  roles,
  Person,
} from "./model";
import {
  Title,
  Panel,
  Form,
  Course,
  Field,
  Due,
  Text,
  Empty,
  Schedule,
} from "./ui";

function StudentSelect({ d }: Pick<Props, "d">) {
  return (
    <label>
      Student
      <select name="uid" required>
        {students(d).map((s) => (
          <option key={s.id} value={s.id}>
            {s.name}
          </option>
        ))}
      </select>
    </label>
  );
}
export function Attendance({ d, c, act, notify }: Props) {
  const editing = ["admin", "faculty"].includes(d.me.role);
  const mine = d.me.role === "student";
  const [goal, setGoal] = useState("75"),
    [when, setWhen] = useState(d.today),
    [slot, setSlot] = useState(0),
    [qr, setQr] = useState<{ code: string; qr: string }>();
  const lesson = d.schedule.find(
    (s) => s.slot === slot && s.day === weekday(when),
  );
  const existing = d.attendance.filter(
    (a) => a.day === when && a.slot === slot,
  );
  const [course, choose] = useState("");
  const code =
    course ||
    existing[0]?.course ||
    lesson?.course ||
    Object.keys(c.courses)[0];
  const list = students(d);
  const track = mine
    ? Object.entries(c.courses).map(([id, name]) => ({
        id,
        name,
        rows: d.attendance.filter((x) => x.course === id),
      }))
    : list.map(({ id, name }) => ({
        id,
        name,
        rows: d.attendance.filter((x) => x.uid === id),
      }));
  async function startQr() {
    try {
      setQr(await api("do/code", { course: code, day: when, slot }));
    } catch (e) {
      notify(String(e));
    }
  }
  return (
    <>
      <Title
        title="Attendance"
        hint={
          mine
            ? "Check your record and plan for the next class."
            : "Each date and period has one class record."
        }
      />
      <div className="columns">
        <Panel
          title={mine ? "My courses" : "Class overview"}
          action={
            <span className="badge purple">{pct(d.attendance)} overall</span>
          }
        >
          {mine && (
            <label>
              Target <b>{goal}%</b>
              <input
                aria-label="Target attendance"
                type="range"
                min="50"
                max="95"
                value={goal}
                onChange={(e) => setGoal(e.target.value)}
              />
            </label>
          )}
          {track.map(({ id, name, rows }) => (
            <div className="record" key={id}>
              <div className="flex justify-between gap-2">
                <b>{name}</b>
                <b>{pct(rows)}</b>
              </div>
              <div className="meter">
                <div style={{ width: rate(rows) + "%" }} />
              </div>
              <small>
                {rows.filter((x) => x.present).length}/{rows.length} present{" "}
                {mine && " · " + forecast(rows, Number(goal))}
              </small>
            </div>
          ))}
          {!track.length && <Empty>No active students yet.</Empty>}
        </Panel>
        <div className="stack">
          {mine ? (
            <>
              <Panel title="Class check-in">
                <p>
                  Scan the QR with your phone’s camera and enter the displayed
                  code, or type the code your teacher shares.
                </p>
                <Form
                  save={(f) => act("checkin", f, "Checked in")}
                  label="Check in"
                >
                  <Field
                    name="code"
                    label="Attendance code"
                    hint="8 characters"
                  />
                </Form>
              </Panel>
              <Panel title="Recent classes">
                {[...d.attendance]
                  .sort((a, b) => b.day.localeCompare(a.day) || b.slot - a.slot)
                  .slice(0, 6)
                  .map((r) => (
                    <div key={r.day + r.slot} className="item">
                      <b>
                        {r.course} · {short(r.day)} · P{r.slot + 1}
                      </b>
                      <span
                        className={"badge " + (r.present ? "teal" : "peach")}
                      >
                        {r.present ? "Present" : "Absent"}
                      </span>
                    </div>
                  ))}
                {!d.attendance.length && <Empty>No classes marked.</Empty>}
              </Panel>
            </>
          ) : editing ? (
            <Panel title="Take attendance">
              <div className="stack">
                <div className="pair">
                  <label>
                    Date
                    <input
                      type="date"
                      max={d.today}
                      value={when}
                      onChange={(e) => {
                        setWhen(e.target.value);
                        choose("");
                        setQr(undefined);
                      }}
                    />
                  </label>
                  <label>
                    Period
                    <select
                      value={slot}
                      onChange={(e) => {
                        setSlot(Number(e.target.value));
                        choose("");
                        setQr(undefined);
                      }}
                    >
                      {c.times.map((s, i) => (
                        <option key={s} value={i}>
                          {i + 1} · {s}
                        </option>
                      ))}
                    </select>
                  </label>
                </div>
                <label>
                  Course
                  <select
                    value={code}
                    onChange={(e) => {
                      choose(e.target.value);
                      setQr(undefined);
                    }}
                  >
                    {Object.entries(c.courses).map(([id, n]) => (
                      <option key={id} value={id}>
                        {n}
                      </option>
                    ))}
                  </select>
                </label>
                {when === d.today && (
                  <button className="secondary" onClick={startQr}>
                    <QrCode size={17} />
                    Open 3-minute QR check-in
                  </button>
                )}
                {qr && (
                  <div className="qr">
                    <img src={qr.qr} alt="Attendance code" />
                    <strong>{qr.code}</strong>
                    <p>Refresh to see check-ins before saving a manual roll.</p>
                  </div>
                )}
                <p>
                  Check students who are present. Saving replaces the roll for
                  this period.
                </p>
                <Form
                  key={when + slot + JSON.stringify(existing)}
                  save={(f) =>
                    act(
                      "attendance",
                      {
                        day: when,
                        course: code,
                        slot,
                        records: Object.fromEntries(
                          list.map((s) => [s.id, f[s.id] === "on"]),
                        ),
                      },
                      "Class roll saved",
                    )
                  }
                  label="Save attendance"
                  clear={false}
                >
                  {list.map((s) => (
                    <label className="tick" key={s.id}>
                      <input
                        type="checkbox"
                        name={s.id}
                        defaultChecked={
                          !!existing.find((x) => x.uid === s.id)?.present
                        }
                      />
                      {s.name}
                    </label>
                  ))}
                </Form>
              </div>
            </Panel>
          ) : (
            <Panel title="Review">
              <p>
                Faculty record attendance. Review individual performance in
                Department.
              </p>
            </Panel>
          )}
        </div>
      </div>
    </>
  );
}
export function Timetable(p: Props) {
  const { d, c, act } = p;
  return (
    <>
      <Title title="Timetable" hint="CSE · Weekly class plan" />
      <div className="columns">
        <Schedule {...p} />
        <div className="stack">
          {["admin", "hod"].includes(d.me.role) && (
            <Panel title="Edit a period">
              <Form save={(f) => act("schedule", f)} label="Update timetable">
                <div className="pair">
                  <label>
                    Weekday
                    <select name="day">
                      {days.slice(0, 5).map((s, i) => (
                        <option key={i} value={i}>
                          {s}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label>
                    Period
                    <select name="slot">
                      {c.times.map((t, i) => (
                        <option key={t} value={i}>
                          {t}
                        </option>
                      ))}
                    </select>
                  </label>
                </div>
                <Course c={c} />
                <Field name="room" label="Room" />
              </Form>
            </Panel>
          )}
          <Panel title="Exam dates">
            {d.board
              .filter((x) => x.kind === "Exam" && x.day >= d.today)
              .sort((a, b) => a.day.localeCompare(b.day))
              .map((b) => (
                <div className="record" key={b.id}>
                  <small>{short(b.day)}</small>
                  <b>{b.title}</b>
                  <p>{b.body}</p>
                </div>
              ))}
            {!d.board.some((x) => x.kind === "Exam" && x.day >= d.today) && (
              <Empty>No upcoming exams.</Empty>
            )}
          </Panel>
        </div>
      </div>
    </>
  );
}
export function Assignments({ d, c, act }: Props) {
  const now = useClock();
  const mine = d.me.role === "student",
    edit = ["faculty", "admin"].includes(d.me.role);
  return (
    <>
      <Title
        title="Assignments"
        hint={
          mine
            ? "Submit your work and read feedback."
            : "Review coursework and submissions."
        }
      />
      <div className="columns">
        <div className="stack">
          {d.work.map((w) => {
            const answers = d.answers.filter((a) => a.work_id === w.id),
              a = answers[0];
            return (
              <Panel key={w.id}>
                <div className="row">
                  <span className={"badge " + courseColor(c, w.course)}>
                    {w.course}
                  </span>
                  <small>
                    {short(w.due)} ·{" "}
                    {a && mine ? "Submitted" : countdown(w.due, now)}
                  </small>
                </div>
                <h2 className="mt-3">{w.title}</h2>
                <p className="pre">{w.body}</p>
                {mine ? (
                  <>
                    {a && (
                      <div className="notice">
                        <b>
                          {a.score != null
                            ? a.score + "/100 · " + a.feedback
                            : "Submitted · " + short(a.submitted)}
                        </b>
                        <p className="pre">{a.body}</p>
                      </div>
                    )}
                    {w.due >= d.today && a?.score == null && (
                      <details>
                        <summary>
                          {a ? "Edit submission" : "Submit work"}
                        </summary>
                        <Form
                          save={(f) =>
                            act("submit", { ...f, id: w.id }, "Work submitted")
                          }
                          clear={false}
                          label={a ? "Update submission" : "Submit"}
                        >
                          <Text
                            label="Answer or project link"
                            max={8000}
                            value={a?.body}
                          />
                        </Form>
                      </details>
                    )}
                  </>
                ) : (
                  <details>
                    <summary>
                      {answers.length} submission
                      {answers.length === 1 ? "" : "s"}
                    </summary>
                    {answers.map((a) => (
                      <div className="record" key={a.uid}>
                        <b>{rosterName(d, a.uid)}</b>
                        <p className="pre">{a.body}</p>
                        {a.score != null && (
                          <div className="notice">
                            {a.score}/100 · {a.feedback}
                          </div>
                        )}
                        {edit && (
                          <Form
                            clear={false}
                            save={(f) =>
                              act(
                                "grade",
                                { ...f, id: w.id, uid: a.uid },
                                "Grade shared",
                              )
                            }
                            label="Send grade"
                          >
                            <Field
                              name="score"
                              label="Score out of 100"
                              type="number"
                              min={0}
                              max={100}
                              defaultValue={a.score ?? undefined}
                            />
                            <Text
                              name="feedback"
                              label="Feedback"
                              max={1000}
                              value={a.feedback || ""}
                            />
                          </Form>
                        )}
                      </div>
                    ))}
                    {!answers.length && <p>No submissions yet.</p>}
                  </details>
                )}
              </Panel>
            );
          })}
          {!d.work.length && (
            <Panel>
              <Empty>No assignments yet.</Empty>
            </Panel>
          )}
        </div>
        {edit ? (
          <Panel title="New assignment">
            <Form
              save={(f) => act("work", f, "Assignment published")}
              label="Publish assignment"
            >
              <Course c={c} />
              <Field name="title" label="Assignment title" />
              <Text label="Instructions" />
              <Due c={c} />
            </Form>
          </Panel>
        ) : (
          <Panel title="Progress">
            {d.work.map((w) => (
              <div key={w.id} className="item">
                <b>{w.title}</b>
                <span className="badge teal">
                  {mine
                    ? d.answers.some((a) => a.work_id === w.id)
                      ? "Submitted"
                      : "Pending"
                    : d.answers.filter((a) => a.work_id === w.id).length +
                      " received"}
                </span>
              </div>
            ))}
            {!d.work.length && <Empty>No work to track.</Empty>}
          </Panel>
        )}
      </div>
    </>
  );
}
export function Grades({ d, c, act }: Props) {
  const mine = d.me.role === "student";
  const [rows, setRows] = useState([
    ["", ""],
    ["", ""],
  ]);
  const filled = rows.filter(
    ([a, b]) =>
      a !== "" &&
      b !== "" &&
      Number(a) >= 0 &&
      Number(a) <= 10 &&
      Number(b) > 0,
  );
  const sum = filled.reduce((t, [, b]) => t + Number(b), 0);
  return (
    <>
      <Title
        title="Marks & GPA"
        hint={
          mine
            ? "Internal assessments and your own grade calculator."
            : "Internal assessment results across CSE."
        }
      />
      <div className="columns">
        <div className="stack">
          {mine && <ProgressChart d={d} />}
          <Panel title={mine ? "My marks" : "Course averages"}>
            {Object.entries(c.courses).map(([k, v]) => {
              const a = d.marks.filter((m) => m.course === k);
              return (
                <div key={k} className="item">
                  <div>
                    <b>{v}</b>
                    <small>{k}</small>
                  </div>
                  <b>
                    {a.length
                      ? +avg(a.map((m) => m.score)).toFixed(2) + "/100"
                      : "—"}
                  </b>
                </div>
              );
            })}
            {!mine &&
              students(d).map((s) => (
                <details key={s.id}>
                  <summary>{s.name}</summary>
                  {d.marks
                    .filter((m) => m.uid === s.id)
                    .map((m) => (
                      <p key={m.course}>
                        {m.course} · {m.score}/100
                      </p>
                    ))}
                </details>
              ))}
          </Panel>
        </div>
        <div className="stack">
          {["admin", "faculty"].includes(d.me.role) && (
            <Panel title="Record internal mark">
              <Form save={(f) => act("mark", f)}>
                <StudentSelect d={d} />
                <Course c={c} />
                <Field
                  name="score"
                  label="Mark out of 100"
                  min={0}
                  max={100}
                  type="number"
                />
              </Form>
            </Panel>
          )}
          <Panel title="GPA calculator">
            <p>
              Enter course grade points and credits for GPA, or semester GPAs
              and credits for CGPA. Estimates stay separate from recorded
              grades.
            </p>
            {rows.map((r, i) => (
              <div className="pair mb-3" key={i}>
                {r.map((s, j) => (
                  <label key={j}>
                    {j ? "Credits" : "Grade points"}
                    <input
                      type="number"
                      min={j ? 1 : 0}
                      max={j ? undefined : 10}
                      step={j ? 1 : 0.01}
                      value={s}
                      onChange={(e) =>
                        setRows(
                          rows.map((a, k) =>
                            k !== i
                              ? a
                              : a.map((b, m) => (m === j ? e.target.value : b)),
                          ),
                        )
                      }
                    />
                  </label>
                ))}
              </div>
            ))}
            <div className="row">
              <button
                className="link"
                onClick={() => setRows([...rows, ["", ""]])}
              >
                + Add row
              </button>
              <button
                className="link"
                onClick={() =>
                  setRows([
                    ["", ""],
                    ["", ""],
                  ])
                }
              >
                Reset
              </button>
            </div>
            <div className="notice">
              Weighted GPA ·{" "}
              <b>
                {sum
                  ? (
                      filled.reduce(
                        (a, [x, y]) => a + Number(x) * Number(y),
                        0,
                      ) / sum
                    ).toFixed(2)
                  : "—"}
              </b>
              <small>
                {filled.length} valid rows · {sum} credits
              </small>
            </div>
          </Panel>
        </div>
      </div>
    </>
  );
}

export function Department(p: Props) {
  const { d, act } = p;
  const people = students(d);
  const data = people.map((p) => ({
    name: p.name.split(" ")[0],
    Attendance: +rate(d.attendance.filter((a) => a.uid === p.id)).toFixed(1),
    Marks: +avg(
      d.marks.filter((m) => m.uid === p.id).map((m) => m.score),
    ).toFixed(1),
  }));
  return (
    <>
      <Title title="Department" hint="CSE · Student performance" />
      <div className="columns">
        <div className="stack">
          <Panel title="Attendance and internal marks">
            <div className="row mt-3 mb-3">
              <span className="badge purple">Attendance %</span>
              <span className="badge teal">Marks / 100</span>
            </div>
            {data.length ? (
              <Suspense fallback={<p>Loading chart…</p>}>
                <ClassChart data={data} />
              </Suspense>
            ) : (
              <Empty>No students yet.</Empty>
            )}
            <small>Missing scores appear as zero in this chart.</small>
          </Panel>
          <Panel title="Student records">
            {people.map((s) => (
              <div className="item" key={s.id}>
                <b>{s.name}</b>
                <small>
                  Attendance {pct(d.attendance.filter((a) => a.uid === s.id))}
                </small>
                <span className="badge teal">{s.cgpa ?? "—"} CGPA</span>
              </div>
            ))}
          </Panel>
        </div>
        <div className="stack">
          <Panel title="Update recorded CGPA">
            <p>Placement eligibility uses this value.</p>
            <Form save={(f) => act("cgpa", f)}>
              <StudentSelect d={d} />
              <Field name="cgpa" label="CGPA" type="number" min={0} max={10} />
            </Form>
          </Panel>
          <PriorGrades {...p} />
        </div>
      </div>
    </>
  );
}

function RosterImport({ refresh }: Pick<Props, "refresh">) {
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  return (
    <Panel title="Import CSE students">
      <form className="stack" onSubmit={async e => {
        e.preventDefault();
        const form = e.currentTarget;
        setBusy(true);
        setMessage("Checking register numbers and matching photos…");
        try {
          const result = await api<{added: number; skipped: number}>("roster/import", new FormData(form));
          setMessage(result.added + " added · " + result.skipped + " already on file");
          form.reset();
          await refresh();
        } catch (err) {
          setMessage(String(err));
        } finally {
          setBusy(false);
        }
      }}>
        <p>Choose the numbered CSE roster with photos. Existing students are skipped. The PDF is discarded after processing.</p>
        <label>Roster PDF<input type="file" name="file" accept=".pdf" required /></label>
        <button className="primary" disabled={busy}>{busy ? "Importing…" : "Import students"}</button>
        <p role="status">{message}</p>
      </form>
    </Panel>
  );
}

function StudentAccess({ person }: {person: Person}) {
  const [photo, setPhoto] = useState("");
  const [token, setToken] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  return (
    <div className="stack">
      <p>{person.department} · Semester on record {person.source_semester}</p>
      {photo ? <img src={photo} width={96} alt="Student profile" /> :
        <button className="link" onClick={async () => {
          try { setPhoto((await api<{photo:string}>("roster/photo/" + person.id)).photo); }
          catch (err) { setError(String(err)); }
        }}>View photo</button>}
      {!!person.active && (
        <button className="link" disabled={busy} onClick={async () => {
          if (!window.confirm("Issue a private link valid for 24 hours? This replaces any unused link. Activating a new browser signs out the previous one.")) return;
          setBusy(true);
          setToken("");
          setError("");
          try { setToken((await api<{token:string}>("roster/invite", {id:person.id})).token); }
          catch (err) { setError(String(err)); }
          finally { setBusy(false); }
        }}>{person.pending_activation ? "Issue activation link" : "Replace trusted browser"}</button>
      )}
      {token && <p>Share privately with this student only. Valid for 24 hours.
        <input aria-label="Private activation link" readOnly value={location.origin + "/#activate=" + token}
          onFocus={event => event.currentTarget.select()} />
        <button className="link" onClick={() => setToken("")}>Hide link</button></p>}
      {error && <p role="alert">{error}</p>}
    </div>
  );
}

function Account({ p, d, c, act }: { p: Person } & Props) {
  const [role, set] = useState<string>(p.role);
  const locked = p.id === d.me.id || (c.demo && p.id in roles);
  return (
    <details>
      <summary>
        {p.department ? p.email + " · " : ""}{p.name} · {roles[p.role]} {p.active ? "" : "(disabled)"}
      </summary>
      <p>{p.department ? "Register number " : ""}{p.email}</p>
      {p.department && <StudentAccess person={p} />}
      {locked ? (
        <p>Protected workspace account.</p>
      ) : (
        <Form
          clear={false}
          save={(f) =>
            act("person", { ...f, id: p.id, active: f.active === "on" })
          }
        >
          <label>
            Role
            <select
              name="role"
              value={role}
              onChange={(e) => set(e.target.value)}
            >
              {Object.entries(roles).filter(([k]) => !p.department || k === "student").map(([k, v]) => (
                <option key={k} value={k}>
                  {v}
                </option>
              ))}
            </select>
          </label>
          {role === "student" && (
            <Field
              name="cgpa"
              type="number"
              label="CGPA"
              min={0}
              max={10}
              optional
              defaultValue={p.cgpa ?? ""}
            />
          )}
          <label className="tick">
            <input type="checkbox" name="active" defaultChecked={!!p.active} />
            <CheckCircle2 size={16} />
            Active
          </label>
        </Form>
      )}
    </details>
  );
}
export function Accounts(p: Props) {
  return (
    <>
      <Title
        title="Account management"
        hint="New registrations start as students. Changing access signs that account out."
      />
      {!p.c.demo && !p.c.auth && <RosterImport refresh={p.refresh} />}
      <Panel title="Campus accounts">
        {[...p.d.people].sort((a, b) => {
          if (a.department && b.department) return (a.email || "").localeCompare(b.email || "");
          return Number(!!a.department) - Number(!!b.department);
        }).map((x) => (
          <Account key={x.id} p={x} {...p} />
        ))}
      </Panel>
    </>
  );
}
