import { useState } from "react";
import {
  ChevronLeft,
  ChevronRight,
  Check,
  ArrowUpRight,
  Plus,
} from "lucide-react";
import { Props, Page, date, days, short, weekday } from "./model";
import { Panel, Title, Form, Field, Empty } from "./ui";
import { countdown, useClock } from "./time";

type Entry = {
  label: string;
  day: string;
  kind: string;
  detail: string;
  page: Page;
  tone: string;
  done?: boolean;
};
export const dayKey = (dt: Date) =>
  [
    dt.getFullYear(),
    String(dt.getMonth() + 1).padStart(2, "0"),
    String(dt.getDate()).padStart(2, "0"),
  ].join("-");
export default function Calendar({ d, c, act, go }: Props) {
  const [selected, select] = useState(d.today),
    [filter, choose] = useState("Everything");
  const now = useClock();
  const chosen = date(selected),
    year = chosen.getFullYear(),
    month = chosen.getMonth();
  const first = new Date(year, month, 1, 12),
    offset = (first.getDay() + 6) % 7;
  const dates = Array.from(
    {
      length:
        Math.ceil((new Date(year, month + 1, 0).getDate() + offset) / 7) * 7,
    },
    (_, n) => new Date(year, month, n + 1 - offset, 12),
  );
  const list: Entry[] = [];
  if (d.me.role !== "placement")
    for (const w of d.work) {
      const done =
        d.me.role === "student" && d.answers.some((a) => a.work_id === w.id);
      list.push({
        day: w.due,
        label: w.title,
        kind: "Assignments",
        detail: done ? "Submitted" : w.course + " · " + countdown(w.due, now),
        page: "Assignments",
        tone: "peach",
        done,
      });
    }
  for (const x of d.board)
    if (["Exam", "Event", "Club"].includes(x.kind))
      list.push({
        day: x.day,
        label: x.title,
        kind: x.kind === "Exam" ? "Exams" : "Events",
        page: "Campus board",
        detail: x.kind + (x.joined ? " · Registered" : "") + " · " + x.body,
        tone: x.kind === "Exam" ? "pink" : "teal",
      });
  for (const t of d.tasks)
    list.push({
      day: t.due,
      label: t.title,
      kind: "Tasks",
      detail: t.done ? "Completed" : "Personal task",
      tone: "purple",
      done: !!t.done,
      page: "My tasks",
    });
  for (const x of d.drives)
    list.push({
      day: x.due,
      label: x.company,
      kind: "Drives",
      detail: x.title + " · Applications close",
      tone: "blue",
      page: "Placements",
    });
  const events = list.filter(
    (x) => filter === "Everything" || x.kind === filter,
  );
  const onDay = (key: string) => events.filter((x) => x.day === key);
  const matches = onDay(selected);
  const periods =
    d.me.role === "placement"
      ? []
      : d.schedule.filter((x) => x.day === weekday(selected));
  function move(n: number) {
    select(dayKey(new Date(year, month + n, 1, 12)));
  }
  return (
    <>
      <Title
        title="Academic calendar"
        hint="Coursework, campus events and your own reminders."
        action={
          <button
            className="secondary"
            onClick={() => {
              select(d.today);
              choose("Everything");
            }}
          >
            Today
          </button>
        }
      />
      <div className="columns calendar-layout">
        <div className="stack">
          <Panel
            extra="month"
            title={chosen.toLocaleDateString("en-IN", {
              month: "long",
              year: "numeric",
            })}
            action={
              <div className="row">
                <button
                  aria-label="Previous month"
                  className="icon"
                  onClick={() => move(-1)}
                >
                  <ChevronLeft />
                </button>
                <button
                  aria-label="Next month"
                  className="icon"
                  onClick={() => move(1)}
                >
                  <ChevronRight />
                </button>
              </div>
            }
          >
            <div className="filters">
              {[
                "Everything",
                "Tasks",
                "Events",
                "Exams",
                "Drives",
                ...(d.me.role === "placement" ? [] : ["Assignments"]),
              ].map((x) => (
                <button
                  aria-pressed={x === filter}
                  key={x}
                  onClick={() => choose(x)}
                >
                  {x}
                </button>
              ))}
            </div>
            <div className="monthgrid">
              {days.map((w) => (
                <b key={w}>{w.slice(0, 3)}</b>
              ))}
              {dates.map((dt) => {
                const k = dayKey(dt),
                  items = onDay(k);
                return (
                  <button
                    className={
                      (dt.getMonth() !== month ? "other " : "") +
                      (k === selected ? "picked " : "") +
                      (k === d.today ? "today" : "")
                    }
                    key={k}
                    aria-label={k + ", " + items.length + " items"}
                    aria-pressed={k === selected}
                    onClick={() => select(k)}
                  >
                    <strong>{dt.getDate()}</strong>
                    <div className="pips">
                      {items.slice(0, 3).map((x, i) => (
                        <i key={i} className={x.tone} />
                      ))}
                    </div>
                    {items.length > 0 && (
                      <small>
                        {items.length} {items.length === 1 ? "item" : "items"}
                      </small>
                    )}
                  </button>
                );
              })}
            </div>
          </Panel>
          <Panel title="Upcoming dates">
            {events
              .filter((x) => x.day >= d.today && !x.done)
              .sort((a, b) => a.day.localeCompare(b.day))
              .slice(0, 5)
              .map((item, i) => (
                <button
                  key={i}
                  className="item full"
                  onClick={() => select(item.day)}
                >
                  <span className={"badge " + item.tone}>
                    {short(item.day)}
                  </span>
                  <b className="grow">{item.label}</b>
                  <ChevronRight size={16} />
                </button>
              ))}
            {!events.some((x) => x.day >= d.today && !x.done) && (
              <Empty>No upcoming dates in this view.</Empty>
            )}
          </Panel>
        </div>
        <div className="stack">
          <Panel
            title={chosen.toLocaleDateString("en-IN", {
              weekday: "long",
              day: "numeric",
              month: "long",
            })}
          >
            {matches.length ? (
              matches.map((item, i) => (
                <button
                  key={i}
                  className="item full"
                  onClick={() => go(item.page)}
                >
                  <span className={"badge " + item.tone}>
                    {item.done ? <Check size={16} /> : item.kind}
                  </span>
                  <span className="grow">
                    <b>{item.label}</b>
                    <small>{item.detail}</small>
                  </span>
                  <ArrowUpRight size={16} />
                </button>
              ))
            ) : (
              <Empty>No items for this date.</Empty>
            )}
            {periods.length > 0 && (
              <details>
                <summary>Weekly timetable · {periods.length} periods</summary>
                {periods.map((x) => (
                  <div key={x.slot} className="item">
                    <small>{c.times[x.slot]}</small>
                    <b className="grow">{x.course}</b>
                    <span className="room">{x.room}</span>
                  </div>
                ))}
              </details>
            )}
          </Panel>
          {selected >= d.today && (
            <Panel
              title={
                <span className="row">
                  <Plus size={17} />
                  Task for {short(selected)}
                </span>
              }
            >
              <Form
                key={selected}
                label="Add to calendar"
                save={async (f) => {
                  const saved = await act(
                    "task",
                    { ...f, due: selected },
                    "Task added to calendar",
                  );
                  if (saved) choose("Everything");
                  return saved;
                }}
              >
                <Field
                  name="title"
                  label="Personal task"
                  hint="Revise the first two units"
                />
              </Form>
            </Panel>
          )}
        </div>
      </div>
    </>
  );
}
