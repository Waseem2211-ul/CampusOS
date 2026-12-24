import { useState } from "react";
import { BriefcaseBusiness, Trash2, CalendarPlus } from "lucide-react";
import { Props, rosterName, short } from "./model";
import { Title, Panel, Form, Field, Due, Text, Empty } from "./ui";

export function Placements({ d, c, act }: Props) {
  const mine = d.me.role === "student",
    staff = ["admin", "placement"].includes(d.me.role);
  const [eligible, filter] = useState(false);
  const drives = d.drives.filter(
    (x) =>
      !eligible ||
      (d.me.cgpa !== null && x.minimum <= d.me.cgpa && x.due >= d.today),
  );
  return (
    <>
      <Title
        title="Placements"
        hint={
          mine
            ? "Recorded CGPA · " +
              (d.me.cgpa ?? "Ask your HOD to update your record")
            : "Campus recruitment and application tracking."
        }
        action={
          mine && (
            <label className="tick">
              <input
                type="checkbox"
                checked={eligible}
                onChange={(e) => filter(e.target.checked)}
              />
              Eligible only
            </label>
          )
        }
      />
      <div className="columns">
        <div className="stack">
          {drives.map((x) => {
            const apps = d.applications.filter((a) => a.drive === x.id),
              closed = x.due < d.today,
              ok = d.me.cgpa !== null && d.me.cgpa >= x.minimum;
            return (
              <Panel key={x.id}>
                <div className="item">
                  <span className="symbol blue">
                    <BriefcaseBusiness size={19} />
                  </span>
                  <div className="grow">
                    <b>{x.company}</b>
                    <small>
                      {closed ? "Closed" : "Apply by"} · {short(x.due)}
                    </small>
                  </div>
                  <span className="badge purple">{x.minimum}+ CGPA</span>
                </div>
                <h2>{x.title}</h2>
                <p className="pre">{x.body}</p>
                {mine ? (
                  apps[0] ? (
                    <div className="notice">
                      Your application · <b>{apps[0].status}</b>
                    </div>
                  ) : (
                    <button
                      className="primary"
                      disabled={closed || !ok}
                      onClick={() =>
                        act("apply", { id: x.id }, "Application recorded")
                      }
                    >
                      {closed
                        ? "Closed"
                        : ok
                          ? "Apply now"
                          : "CGPA requirement not met"}
                    </button>
                  )
                ) : (
                  (staff || d.me.role === "hod") && (
                    <details>
                      <summary>
                        {apps.length} application{apps.length === 1 ? "" : "s"}
                      </summary>
                      {apps.map((a) => (
                        <div className="record" key={a.uid}>
                          <b>{rosterName(d, a.uid)}</b>
                          {staff ? (
                            <Form
                              clear={false}
                              label="Update status"
                              save={(f) =>
                                act("status", { ...f, id: x.id, uid: a.uid })
                              }
                            >
                              <label>
                                Stage
                                <select
                                  aria-label="Stage"
                                  name="status"
                                  defaultValue={a.status}
                                >
                                  {[
                                    "Applied",
                                    "Shortlisted",
                                    "Interview",
                                    "Selected",
                                    "Declined",
                                  ].map((s) => (
                                    <option key={s}>{s}</option>
                                  ))}
                                </select>
                              </label>
                            </Form>
                          ) : (
                            <p>{a.status}</p>
                          )}
                        </div>
                      ))}
                      {!apps.length && <p>No applicants yet.</p>}
                    </details>
                  )
                )}
              </Panel>
            );
          })}
          {!drives.length && (
            <Panel>
              <Empty>No matching drives.</Empty>
            </Panel>
          )}
        </div>
        {staff ? (
          <Panel title="Post a drive">
            <Form
              save={(f) => act("drive", f, "Drive published")}
              label="Publish drive"
            >
              <Field name="company" label="Company" />
              <Field name="title" label="Position" />
              <Field
                label="Minimum CGPA"
                name="minimum"
                type="number"
                min={0}
                max={10}
              />
              <Due c={c} label="Apply by" />
              <Text />
            </Form>
          </Panel>
        ) : (
          <Panel title={mine ? "My applications" : "Recruitment"}>
            <p>
              {c.demo
                ? "All companies and opportunities in this demo are fictional. "
                : ""}
              Applications are recorded inside CampusOS.
            </p>
            {mine &&
              d.applications.map((a) => (
                <div className="item" key={a.drive}>
                  <b>{d.drives.find((x) => x.id === a.drive)?.company}</b>
                  <span className="badge teal">{a.status}</span>
                </div>
              ))}
            {mine && !d.applications.length && (
              <Empty>No applications yet.</Empty>
            )}
          </Panel>
        )}
      </div>
    </>
  );
}

export function Board({ d, c, act }: Props) {
  const [filter, set] = useState("All");
  const kinds = ["Event", "Notice", "Exam", "Team", "Club", "Lost & found"];
  const items = d.board.filter((b) => filter === "All" || b.kind === filter);
  return (
    <>
      <Title
        title="Campus board"
        hint="Notices, events and student groups."
        action={
          <select
            aria-label="Filter posts"
            className="compact"
            value={filter}
            onChange={(e) => set(e.target.value)}
          >
            {["All", ...kinds].map((s) => (
              <option key={s}>{s}</option>
            ))}
          </select>
        }
      />
      <div className="columns">
        <div className="stack">
          {items.map((b) => (
            <Panel key={b.id}>
              <div className="row">
                <span
                  className={
                    "badge " +
                    ["purple", "blue", "teal", "peach", "pink", "purple"][
                      kinds.indexOf(b.kind)
                    ]
                  }
                >
                  {b.kind}
                </span>
                <small>{short(b.day)}</small>
              </div>
              <h2 className="mt-4">{b.title}</h2>
              <p className="pre">{b.body}</p>
              <div className="row">
                <small>{b.name}</small>
                {["Event", "Club"].includes(b.kind) && (
                  <button
                    disabled={b.day < d.today}
                    className="link"
                    onClick={() =>
                      act(
                        "rsvp",
                        { id: b.id },
                        b.joined ? "Registration removed" : "You’re registered",
                      )
                    }
                  >
                    <CalendarPlus size={16} />
                    {b.day < d.today
                      ? "Closed"
                      : b.joined
                        ? "Leave"
                        : "Register"}{" "}
                    · {b.total}
                  </button>
                )}
                {(d.me.id === b.uid || d.me.role === "admin") && (
                  <button
                    className="icon"
                    aria-label="Remove post"
                    onClick={() => {
                      if (confirm("Remove this post and its registrations?"))
                        act("remove", { id: b.id }, "Post removed");
                    }}
                  >
                    <Trash2 />
                  </button>
                )}
              </div>
            </Panel>
          ))}
          {!items.length && (
            <Panel>
              <Empty>No posts in this category.</Empty>
            </Panel>
          )}
        </div>
        <Panel title="Create post">
          <Form
            label="Post to board"
            save={async (f) => {
              const ok = await act("post", f, "Post published");
              if (ok) set("All");
              return ok;
            }}
          >
            <label>
              Category
              <select name="kind">
                {kinds.slice(d.me.role === "student" ? 3 : 0).map((k) => (
                  <option key={k}>{k}</option>
                ))}
              </select>
            </label>
            <Field name="title" label="Title" />
            <Text />
            <Due c={c} name="day" label="Post or event date" />
          </Form>
        </Panel>
      </div>
    </>
  );
}

export function Tasks({ d, c, act }: Props) {
  return (
    <>
      <Title title="My tasks" hint="A private list for your week." />
      <div className="columns">
        <Panel
          title="Checklist"
          action={
            <span className="badge teal">
              {d.tasks.filter((t) => t.done).length}/{d.tasks.length} done
            </span>
          }
        >
          {d.tasks.map((t) => (
            <div className="item" key={t.id}>
              <label className="tick grow">
                <input
                  type="checkbox"
                  checked={!!t.done}
                  onChange={() =>
                    act(
                      "toggle",
                      { id: t.id },
                      t.done ? "Reopened" : "Completed",
                    )
                  }
                />
                <span className={t.done ? "line-through" : ""}>{t.title}</span>
              </label>
              <small>{short(t.due)}</small>
              <button
                aria-label="Delete task"
                className="icon"
                onClick={() => act("deleteTask", { id: t.id }, "Task deleted")}
              >
                <Trash2 />
              </button>
            </div>
          ))}
          {!d.tasks.length && <Empty>Create your first task.</Empty>}
        </Panel>
        <Panel title="Add task">
          <Form label="Add task" save={(f) => act("task", f, "Task added")}>
            <Field name="title" label="Task" />
            <Due c={c} />
          </Form>
        </Panel>
      </div>
    </>
  );
}
