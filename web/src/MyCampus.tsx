// These requests use the student's own records. Grades and attendance never go to the model.
import { useState } from "react";
import {
  Data,
  Props,
  pending,
  forecast,
  pct,
  short,
  weekday,
  days,
} from "./model";
import { Panel } from "./ui";
export function personalResponse(question: string, d: Data) {
  const q = question.toLowerCase();
  if (/attendance|miss|skip|absent|வருகை/.test(q)) {
    const code = q.match(/\b[a-z]{2,3}\d{3,4}\b/i)?.[0].toUpperCase();
    const threshold = Number(q.match(/\b([1-9]\d?)\s*%/)?.[1] || 75);
    const classes = d.attendance.filter((a) => !code || a.course === code);
    return (
      (code || "Overall") +
      " attendance · " +
      pct(classes) +
      "\n" +
      forecast(classes, threshold) +
      "\nAssumes one attendance mark per period. Check individual course rules."
    );
  }
  if (/eligible|placement|intern|drive|வேலை/.test(q)) {
    if (d.me.cgpa == null) return "No recorded CGPA. Ask the HOD to update it.";
    return (
      d.drives
        .filter((x) => x.due >= d.today && x.minimum <= d.me.cgpa!)
        .map((x) => x.company + " · " + x.title + " · Apply by " + short(x.due))
        .join("\n") || "No open drive matches your CGPA."
    );
  }
  if (/assignment|due|deadline|pending|task/.test(q)) {
    const items = [...pending(d), ...d.tasks.filter((t) => !t.done)].sort(
      (a, b) => a.due.localeCompare(b.due),
    );
    return (
      items
        .map(
          (x) =>
            x.title +
            " · " +
            short(x.due) +
            (x.due < d.today ? " (overdue)" : ""),
        )
        .join("\n") || "You are up to date."
    );
  }
  if (/exam|test|தேர்வு/.test(q)) {
    return (
      d.board
        .filter((b) => b.kind === "Exam" && b.day >= d.today)
        .map((b) => short(b.day) + " · " + b.title + "\n" + b.body)
        .join("\n") || "No upcoming exams posted."
    );
  }
  if (/timetable|class|schedule|today|tomorrow/.test(q)) {
    const day = days.findIndex((x) => q.includes(x.toLowerCase()));
    const target =
      day === -1
        ? (weekday(d.today) + (q.includes("tomorrow") ? 1 : 0)) % 7
        : day;
    return (
      d.schedule
        .filter((x) => x.day === target)
        .map(
          (x) =>
            days[target] +
            " · Period " +
            (x.slot + 1) +
            " · " +
            x.course +
            " · " +
            x.room,
        )
        .join("\n") || "No classes on " + days[target] + "."
    );
  }
  return "Try a question about attendance, assignments, exams, classes or placement drives.";
}
export default function MyCampus({ d }: Pick<Props, "d">) {
  const [query, set] = useState(""),
    [prompt, ask] = useState("");
  return (
    <Panel
      title="Ask about my campus"
      action={<span className="badge teal">On device</span>}
    >
      <form
        className="stack"
        onSubmit={(e) => {
          e.preventDefault();
          ask(query);
        }}
      >
        <div className="chips">
          {[
            "Attendance at 75%",
            "Eligible drives",
            "Deadlines",
            "Exams",
            "Classes today",
          ].map((q) => (
            <button
              type="button"
              key={q}
              onClick={() => {
                set(q);
                ask(q);
              }}
            >
              {q}
            </button>
          ))}
        </div>
        <div className="row">
          <input
            aria-label="Campus question"
            placeholder="Can I miss CS3501 and keep 80% attendance?"
            required
            value={query}
            onChange={(e) => set(e.target.value)}
          />
          <button className="secondary">Ask</button>
        </div>
      </form>
      {prompt && (
        <div className="notice pre" role="status">
          {personalResponse(prompt, d)}
        </div>
      )}
    </Panel>
  );
}
