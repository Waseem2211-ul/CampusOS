import { useEffect, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { TrendingUp, Clock3, Trash2 } from "lucide-react";
import { Data, Props, rate, students } from "./model";
import { Panel, Field, Form } from "./ui";

export function Counter({ value }: { value: number | string }) {
  const reduced = useReducedMotion();
  const raw = String(value),
    number = parseFloat(raw),
    [display, set] = useState(raw);
  useEffect(() => {
    if (reduced || !Number.isFinite(number)) {
      set(raw);
      return;
    }
    const start = performance.now(),
      decimals = raw.split(".")[1]?.replace("%", "").length || 0;
    let frame: number;
    function tick(t: number) {
      const progress = Math.max(0, Math.min(1, (t - start) / 620));
      set(
        progress === 1
          ? raw
          : (number * (1 - (1 - progress) ** 3)).toFixed(decimals) +
              (raw.includes("%") ? "%" : ""),
      );
      if (progress < 1) frame = requestAnimationFrame(tick);
    }
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [raw, reduced, number]);
  return <strong aria-label={raw}>{display}</strong>;
}
function points(d: Data) {
  const prev = d.history
    .filter((h) => h.uid === d.me.id)
    .map((h) => ({ label: "Sem " + h.semester, value: h.cgpa }));
  return d.me.cgpa === null
    ? prev
    : [...prev, { label: "Current", value: d.me.cgpa }];
}
function plot(d: Data) {
  const rows = points(d),
    a = rows.map((r) => r.value);
  const bottom = Math.max(0, Math.min(...a) - 0.15),
    top = Math.min(10, Math.max(...a) + 0.12);
  return rows.map((r, i) => ({
    ...r,
    x: rows.length === 1 ? 50 : (i * 100) / (rows.length - 1),
    y: 100 - ((r.value - bottom) / (top - bottom)) * 100,
  }));
}
export function MiniChart({ d, title }: { d: Data; title: string }) {
  const reduced = useReducedMotion();
  if (title === "Attendance" && d.attendance.length)
    return (
      <svg viewBox="0 0 54 54" aria-hidden className="micro circle">
        <circle
          cx="27"
          cy="27"
          r="22"
          fill="none"
          stroke="currentColor"
          opacity=".17"
          strokeWidth="5.5"
        />
        <motion.circle
          cx="27"
          cy="27"
          r="22"
          strokeLinecap="round"
          strokeWidth="5.5"
          fill="none"
          stroke="currentColor"
          transform="rotate(-90 27 27)"
          initial={reduced ? false : { pathLength: 0 }}
          animate={{ pathLength: rate(d.attendance) / 100 }}
          transition={{ duration: 0.85, ease: "easeOut" }}
        />
        <path
          d="M19 27L25 33L35 22"
          stroke="currentColor"
          strokeWidth="2.8"
          fill="none"
          strokeLinejoin="round"
          strokeLinecap="round"
        />
      </svg>
    );
  const dots = plot(d);
  if (title === "CGPA" && dots.length > 1) {
    const path = dots
      .map((v, i) => (i ? "L" : "M") + v.x + " " + v.y * 0.39)
      .join(" ");
    return (
      <svg viewBox="-4 -6 110 52" aria-hidden className="micro miniGraph">
        <defs>
          <linearGradient id="fade" x2="0" y2="1">
            <stop stopColor="currentColor" stopOpacity=".38" />
            <stop offset="1" stopColor="currentColor" stopOpacity="0" />
          </linearGradient>
        </defs>
        <path fill="url(#fade)" d={path + " L100 46H0Z"} />
        <motion.path
          fill="none"
          stroke="currentColor"
          strokeWidth="3"
          strokeLinejoin="round"
          initial={reduced ? false : { pathLength: 0 }}
          animate={{ pathLength: 1 }}
          transition={{ duration: 0.76 }}
          d={path}
        />
        <circle
          cx="100"
          cy={dots[dots.length - 1].y * 0.39}
          r="4"
          fill="currentColor"
        />
      </svg>
    );
  }
  if (title === "Assignments" && d.work.length) {
    const done = d.answers.length;
    return (
      <div className="micro completion">
        <span>
          {done}/{d.work.length} done
        </span>
        <div>
          <i style={{ width: (100 * done) / d.work.length + "%" }} />
        </div>
      </div>
    );
  }
  if (title === "Open drives") {
    const drives = d.drives.filter((x) => x.due >= d.today);
    return (
      <div className="micro companies" aria-hidden>
        {drives.slice(0, 3).map((x) => (
          <span key={x.id}>{x.company.slice(0, 1)}</span>
        ))}
      </div>
    );
  }
  return null;
}

export function ProgressChart({ d }: { d: Data }) {
  const rows = plot(d);
  const [selected, pick] = useState<number | null>(null);
  const i =
    selected === null || selected >= rows.length ? rows.length - 1 : selected;
  const row = rows[i];
  const path = rows.map((v, n) => (n ? "L" : "M") + v.x + " " + v.y).join(" ");
  const diff = i > 0 ? row.value - rows[i - 1].value : 0;
  return (
    <Panel
      extra="progresscard"
      title="CGPA history"
      action={<TrendingUp size={19} color="var(--accent)" />}
    >
      {row ? (
        <>
          <div className="row">
            <div>
              <b className="current-score">{row.value.toFixed(2)}</b>
              <small>{row.label} · out of 10</small>
            </div>
            {i > 0 && (
              <span className={"badge " + (diff < 0 ? "peach" : "teal")}>
                {diff > 0 ? "+" : ""}
                {diff.toFixed(2)} vs {rows[i - 1].label}
              </span>
            )}
          </div>
          <div className="plotbox">
            <svg
              className="plot"
              viewBox="0 0 100 100"
              preserveAspectRatio="none"
              aria-hidden
            >
              <defs>
                <linearGradient id="area" x2="0" y2="1">
                  <stop stopColor="currentColor" stopOpacity=".35" />
                  <stop
                    offset="1"
                    stopColor="currentColor"
                    stopOpacity=".015"
                  />
                </linearGradient>
              </defs>
              {[0, 25, 50, 75, 100].map((y) => (
                <path
                  d={"M0 " + y + "h100"}
                  key={y}
                  stroke="var(--line)"
                  vectorEffect="non-scaling-stroke"
                  strokeDasharray="4 4"
                />
              ))}
              {rows.length > 1 && (
                <>
                  <path fill="url(#area)" d={path + " L100 100H0Z"} />
                  <path
                    fill="none"
                    d={path}
                    strokeWidth="3"
                    stroke="currentColor"
                    strokeLinejoin="round"
                    vectorEffect="non-scaling-stroke"
                  />
                </>
              )}
            </svg>
            {rows.map((r, j) => (
              <button
                key={r.label}
                className={"dotbtn " + (j === i ? "active" : "")}
                aria-label={r.label + " CGPA " + r.value.toFixed(2)}
                aria-pressed={j === i}
                style={{ left: r.x + "%" }}
                onFocus={() => pick(j)}
                onMouseEnter={() => pick(j)}
                onClick={() => pick(j)}
              >
                <i style={{ top: r.y + "%" }} />
                <span>
                  {r.label === "Current" ? "Now" : r.label.replace("Sem ", "S")}
                </span>
              </button>
            ))}
          </div>
        </>
      ) : (
        <p>No recorded grades yet.</p>
      )}
      <small>
        {d.me.id === "student" ? "Demo records · " : ""}
        {rows.length > 1
          ? "Select a point to compare terms."
          : "Past semesters appear after staff record them."}
      </small>
    </Panel>
  );
}
export function PriorGrades({ d, act }: Props) {
  const people = students(d);
  const [id, set] = useState(people[0]?.id || "");
  const records = d.history.filter((h) => h.uid === id);
  return (
    <Panel title="Past semester CGPA">
      <p>
        Save the cumulative score at the end of a previous semester. Placement
        eligibility follows the current CGPA above.
      </p>
      <label>
        Student record
        <select value={id} onChange={(e) => set(e.target.value)}>
          {people.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name}
            </option>
          ))}
        </select>
      </label>
      {records.map((h) => (
        <div className="item" key={h.semester}>
          <b>Semester {h.semester}</b>
          <span>{h.cgpa.toFixed(2)}</span>
          <button
            className="icon"
            aria-label={"Remove semester " + h.semester}
            onClick={() => {
              if (confirm("Remove this past result?")) act("removeSemester", h);
            }}
          >
            <Trash2 />
          </button>
        </div>
      ))}
      {id && (
        <Form
          key={id}
          extra="mt-4"
          label="Save semester"
          save={(f) => act("semester", { ...f, uid: id })}
        >
          <div className="pair">
            <label>
              Semester
              <select name="semester">
                {[1, 2, 3, 4, 5, 6, 7].map((n) => (
                  <option key={n}>{n}</option>
                ))}
              </select>
            </label>
            <Field
              name="cgpa"
              label="Past CGPA"
              type="number"
              min={0}
              max={10}
            />
          </div>
        </Form>
      )}
    </Panel>
  );
}
