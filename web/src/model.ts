export const credit = "Mohammed Waseem A";
export const roles = {
  student: "Student",
  faculty: "Faculty",
  hod: "Head of department",
  placement: "Placement officer",
  admin: "Administrator",
};
export type Role = keyof typeof roles;
export type Person = {
  id: string;
  name: string;
  email?: string;
  department?: string | null;
  source_semester?: number | null;
  pending_activation?: number;
  role: Role;
  cgpa: number | null;
  active: number;
};
export type Work = {
  id: string;
  title: string;
  body: string;
  course: string;
  due: string;
};
export type Config = {
  session: boolean;
  demo: boolean;
  cloud: boolean;
  courses: Record<string, string>;
  times: string[];
  today: string;
  auth: boolean;
};
export type Data = {
  me: Person;
  history: { uid: string; semester: number; cgpa: number }[];
  profile: { nickname: string; headline: string; photo: string };
  people: Person[];
  today: string;
  schedule: { day: number; slot: number; course: string; room: string }[];
  attendance: {
    uid: string;
    course: string;
    day: string;
    slot: number;
    present: number;
  }[];
  marks: { uid: string; course: string; score: number }[];
  work: Work[];
  answers: {
    uid: string;
    work_id: string;
    body: string;
    submitted: string;
    score: number | null;
    feedback: string;
  }[];
  drives: {
    id: string;
    title: string;
    company: string;
    body: string;
    due: string;
    minimum: number;
  }[];
  applications: { uid: string; drive: string; status: string }[];
  board: {
    id: string;
    uid: string;
    name: string;
    title: string;
    body: string;
    day: string;
    kind: string;
    total: number;
    joined: number;
    created: number;
  }[];
  tasks: { id: string; title: string; due: string; done: number }[];
  notes: { id: string; title: string }[];
};
export type Page =
  | "Overview"
  | "Attendance"
  | "Calendar"
  | "Timetable"
  | "Assignments"
  | "Marks & GPA"
  | "Study room"
  | "Placements"
  | "Campus board"
  | "My tasks"
  | "Department"
  | "Accounts";
export type Props = {
  d: Data;
  c: Config;
  go: (p: Page) => void;
  act: (action: string, body: object, msg?: string) => Promise<boolean>;
  refresh: () => Promise<void>;
  notify: (s: string) => void;
};
export type Fields = Record<string, string>;
export async function api<T = unknown>(
  path: string,
  data?: object,
): Promise<T> {
  const upload = data instanceof FormData;
  const res = await fetch("/api/" + path, {
    method: data ? "POST" : "GET",
    headers: {
      "X-Campus": "1",
      ...(!upload && data ? { "Content-Type": "application/json" } : {}),
    },
    body: upload ? data : data ? JSON.stringify(data) : undefined,
  });
  if (!res.ok) {
    if (res.status === 401 && !["login", "state"].includes(path))
      window.dispatchEvent(new Event("expired"));
    const error = await res.json().catch(() => ({}));
    throw new Error(
      typeof error.detail === "string"
        ? error.detail
        : "Request failed (" + res.status + "). Try again.",
    );
  }
  return res.json();
}
export const date = (s: string) => new Date(s + "T12:00:00");
export const short = (s: string) =>
  date(s).toLocaleDateString("en-IN", { month: "short", day: "numeric" });
export const days = [
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
  "Sunday",
];
export const weekday = (s: string) => (date(s).getDay() + 6) % 7;
export const avg = (xs: number[]) =>
  xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : 0;
export const rate = (xs: Data["attendance"]) =>
  avg(xs.map((x) => x.present)) * 100;
export const pct = (xs: Data["attendance"]) =>
  xs.length ? Number(rate(xs).toFixed(1)) + "%" : "—";
export const students = (d: Data) =>
  d.people.filter((p) => p.role === "student" && p.active);
export const rosterName = (d: Data, id: string) =>
  d.people.find((p) => p.id === id)?.name ?? "Former student";
export const courseColor = (c: Config, id: string) =>
  ["purple", "peach", "teal", "blue", "pink"][
    Object.keys(c.courses).indexOf(id)
  ] || "purple";
export const pending = (d: Data) =>
  d.work.filter(
    (w) => !d.answers.some((a) => a.uid === d.me.id && a.work_id === w.id),
  );
export function forecast(rows: Data["attendance"], goal = 75) {
  if (!rows.length) return "No classes recorded yet.";
  const present = rows.filter((r) => r.present).length;
  const diff = present * 100 - rows.length * goal;
  if (diff < 0)
    return (
      "Attend the next " +
      Math.ceil(-diff / (100 - goal)) +
      " in a row to reach " +
      goal +
      "%."
    );
  const free = Math.floor(diff / goal);
  return free
    ? "You can miss " + free + " more and stay at or above " + goal + "%."
    : "Attend the next class to stay at or above " + goal + "%.";
}
