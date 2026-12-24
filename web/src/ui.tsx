import { useClock, countdown } from "./time";
import { ReactNode, useState } from "react";
import { ArrowUpRight, ChevronRight, Inbox, LoaderCircle } from "lucide-react";
import {
  Config,
  Fields,
  Props,
  days,
  short,
  courseColor,
  weekday,
  Work,
  credit,
} from "./model";
export function Logo() {
  return (
    <div className="logo">
      <img src="/mark.svg" alt="" />
      Campus<span>OS</span>
    </div>
  );
}
export function Credit() {
  return (
    <div className="credit">
      Created by <strong>{credit}</strong>
    </div>
  );
}
export function Panel({
  title,
  action,
  children,
  extra = "",
}: {
  title?: ReactNode;
  action?: ReactNode;
  children: ReactNode;
  extra?: string;
}) {
  return (
    <section className={"panel " + extra}>
      {(title || action) && (
        <div className="panelhead">
          <h2>{title}</h2>
          {action}
        </div>
      )}
      {children}
    </section>
  );
}
export function Empty({ children }: { children: ReactNode }) {
  return (
    <div className="empty">
      <Inbox size={24} />
      {children}
    </div>
  );
}
export function Title({
  title,
  hint,
  action,
}: {
  title: string;
  hint?: string;
  action?: ReactNode;
}) {
  return (
    <div className="title">
      <div>
        <h1>{title}</h1>
        {hint && <p>{hint}</p>}
      </div>
      {action}
    </div>
  );
}
export function More({
  click,
  label = "View all",
}: {
  click: () => void;
  label?: string;
}) {
  return (
    <button type="button" className="link" onClick={click}>
      {label}
      <ArrowUpRight size={15} />
    </button>
  );
}
export function Form({
  children,
  save,
  label = "Save",
  extra = "",
  clear = true,
}: {
  children: ReactNode;
  save: (data: Fields) => Promise<boolean>;
  label?: string;
  extra?: string;
  clear?: boolean;
}) {
  const [busy, set] = useState(false);
  return (
    <form
      className={"stack " + extra}
      onSubmit={async (e) => {
        e.preventDefault();
        const el = e.currentTarget;
        set(true);
        try {
          if (
            (await save(Object.fromEntries(new FormData(el)) as Fields)) &&
            clear
          )
            el.reset();
        } finally {
          set(false);
        }
      }}
    >
      {children}
      <button className="primary" disabled={busy}>
        {busy ? <LoaderCircle className="spin" size={18} /> : label}
      </button>
    </form>
  );
}
export function Field({
  name,
  label,
  defaultValue,
  min,
  max,
  type = "text",
  hint,
  optional = false,
}: {
  name: string;
  label: string;
  defaultValue?: string | number;
  min?: number | string;
  max?: number;
  type?: string;
  hint?: string;
  optional?: boolean;
}) {
  return (
    <label>
      {label}
      <input
        required={!optional}
        name={name}
        type={type}
        placeholder={hint}
        defaultValue={defaultValue}
        min={min}
        max={max}
        step={type === "number" ? "0.01" : undefined}
        maxLength={140}
      />
    </label>
  );
}
export function Text({
  label = "Details",
  name = "body",
  value = "",
  max = 2000,
}: {
  label?: string;
  name?: string;
  value?: string;
  max?: number;
}) {
  return (
    <label>
      {label}
      <textarea
        name={name}
        defaultValue={value}
        required
        rows={3}
        maxLength={max}
      />
    </label>
  );
}
export function Course({ c, selected }: { c: Config; selected?: string }) {
  return (
    <label>
      Course
      <select name="course" defaultValue={selected}>
        {Object.entries(c.courses).map(([id, s]) => (
          <option key={id} value={id}>
            {s}
          </option>
        ))}
      </select>
    </label>
  );
}
export function Due({
  c,
  name = "due",
  label = "Due date",
}: {
  c: Config;
  name?: string;
  label?: string;
}) {
  return (
    <Field
      name={name}
      type="date"
      min={c.today}
      defaultValue={c.today}
      label={label}
    />
  );
}
export function Schedule({
  d,
  c,
  go,
  compact = false,
}: Props & { compact?: boolean }) {
  const today = weekday(d.today);
  const [day, setDay] = useState(today > 4 ? 0 : today);
  return (
    <Panel
      title={compact ? "Class schedule" : "Weekly schedule"}
      action={compact ? <More click={() => go("Timetable")} /> : null}
    >
      <div className="week">
        {days.slice(0, 5).map((s, i) => (
          <button
            key={s}
            className={day === i ? "chosen" : ""}
            onClick={() => setDay(i)}
          >
            {s.slice(0, 3)}
            {i === today && <i />}
          </button>
        ))}
      </div>
      {today > 4 && (
        <p className="muted">No weekend classes. Showing {days[day]}.</p>
      )}
      {d.schedule
        .filter((s) => s.day === day)
        .slice(0, 5)
        .map((s) => (
          <div className="lesson" key={s.slot}>
            <time>{c.times[s.slot]}</time>
            <span className={"stripe " + courseColor(c, s.course)} />
            <div className="grow">
              <b>{c.courses[s.course]}</b>
              <small>
                {s.course} · Period {s.slot + 1}
              </small>
            </div>
            <span className="room">{s.room}</span>
          </div>
        ))}
    </Panel>
  );
}
export function Deadlines({ items, d, c, go }: Props & { items: Work[] }) {
  const now = useClock();
  return (
    <Panel
      title={d.me.role === "student" ? "Due next" : "Assignments"}
      action={<More click={() => go("Assignments")} />}
    >
      {items.length === 0 && <Empty>You’re all caught up.</Empty>}
      {items.slice(0, 4).map((w) => (
        <button
          className="item full"
          key={w.id}
          onClick={() => go("Assignments")}
        >
          <span className={"daytile " + courseColor(c, w.course)}>
            <strong>{Number(w.due.slice(-2))}</strong>
            {short(w.due).replace(/[0-9]/g, "").trim()}
          </span>
          <span className="grow">
            <b>{w.title}</b>
            <small>
              {w.course} · {w.due < d.today ? "Overdue" : c.courses[w.course]}
            </small>
          </span>
          <span
            className={"deadline " + (w.due === d.today ? "urgent" : "")}
            title="Due by 11:59 PM IST"
          >
            {countdown(w.due, now)}
          </span>
        </button>
      ))}
    </Panel>
  );
}
