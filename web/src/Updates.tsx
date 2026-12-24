import { useState } from "react";
import {
  BriefcaseBusiness,
  CalendarDays,
  ClipboardList,
  CheckCheck,
  ChevronRight,
  Megaphone,
} from "lucide-react";
import { Data, Page, short, pending } from "./model";
import { Empty } from "./ui";
type Update = { id: string; page: Page; name: string; detail: string };
export function notifications(d: Data) {
  const items: Update[] = [],
    student = d.me.role === "student";
  if (student) {
    for (const a of d.answers.filter((a) => a.score != null))
      items.push({
        id: "result-" + a.work_id + "-" + a.score,
        page: "Assignments",
        name: d.work.find((w) => w.id === a.work_id)?.title || "Assignment",
        detail: "Graded · " + a.score + "/100",
      });
    for (const a of d.applications)
      items.push({
        id: "stage-" + a.drive + a.status,
        page: "Placements",
        name: d.drives.find((x) => x.id === a.drive)?.company || "Placement",
        detail: "Application · " + a.status,
      });
    for (const w of pending(d).filter((x) => x.due >= d.today))
      items.push({
        id: "work-" + w.id + w.due,
        page: "Assignments",
        name: w.title,
        detail: "Assignment due · " + short(w.due),
      });
  }
  if (["faculty", "admin"].includes(d.me.role))
    for (const a of d.answers.filter((a) => a.score == null))
      items.push({
        id: "answer-" + a.work_id + a.uid + a.submitted,
        page: "Assignments",
        name: d.work.find((w) => w.id === a.work_id)?.title || "Coursework",
        detail: "Ready to grade · " + short(a.submitted),
      });
  for (const b of d.board)
    items.push({
      id: "board-" + b.id + b.created,
      page: "Campus board",
      name: b.title,
      detail: b.kind + " · " + short(b.day),
    });
  for (const t of d.tasks.filter((t) => !t.done))
    items.push({
      id: "task-" + t.id,
      page: "Calendar",
      name: t.title,
      detail: "Personal reminder · " + short(t.due),
    });
  return items;
}
export function readSet(uid: string): string[] {
  try {
    return JSON.parse(localStorage.getItem("campus-seen-" + uid) || "[]");
  } catch {
    return [];
  }
}
export function Updates({
  items,
  seen,
  read,
  go,
}: {
  items: Update[];
  seen: string[];
  read: (ids: string[]) => void;
  go: (page: Page) => void;
}) {
  const [only, filter] = useState(false);
  const unread = items.filter((u) => !seen.includes(u.id));
  const visible = only ? unread : items;
  return (
    <>
      <div className="row mb-3">
        <div className="filters">
          <button aria-pressed={!only} onClick={() => filter(false)}>
            All
          </button>
          <button aria-pressed={only} onClick={() => filter(true)}>
            Unread · {unread.length}
          </button>
        </div>
        <button
          disabled={!unread.length}
          className="link"
          onClick={() => read(items.map((u) => u.id))}
        >
          <CheckCheck size={15} />
          Mark all read
        </button>
      </div>
      {visible.map((u) => {
        const Icon =
          u.page === "Placements"
            ? BriefcaseBusiness
            : u.page === "Assignments"
              ? ClipboardList
              : u.page === "Calendar"
                ? CalendarDays
                : Megaphone;
        return (
          <button
            key={u.id}
            className="item full update"
            onClick={() => {
              read([...seen, u.id]);
              go(u.page);
            }}
          >
            <span
              className={
                "symbol " +
                (u.page === "Placements"
                  ? "teal"
                  : u.page === "Assignments"
                    ? "peach"
                    : "purple")
              }
            >
              <Icon size={17} />
            </span>
            <div className="grow">
              <b>{u.name}</b>
              <small>{u.detail}</small>
            </div>
            {!seen.includes(u.id) && <i />}
            <ChevronRight size={14} />
          </button>
        );
      })}
      {!visible.length && (
        <Empty>{only ? "You’re all caught up." : "No updates yet."}</Empty>
      )}
    </>
  );
}
