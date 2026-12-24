import { createPortal } from "react-dom";
import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  Sparkles,
  ArrowUp,
  RotateCcw,
  X,
  BookOpen,
  GraduationCap,
} from "lucide-react";
import { Props, api, short, roles } from "./model";
import { personalResponse } from "./MyCampus";
import { display } from "./AccountPanel";

type Message = {
  q: string;
  answer: string;
  source: string;
  refs?: { page: number; text: string }[];
};
export default function Assistant({ d, c, go }: Props) {
  const [open, set] = useState(false),
    [log, record] = useState<Message[]>([]),
    [value, edit] = useState(""),
    [doc, choose] = useState(""),
    [busy, wait] = useState(false),
    [cloud, agree] = useState(false);
  const list = useRef<HTMLDivElement>(null),
    field = useRef<HTMLInputElement>(null);
  const student = d.me.role === "student";
  const note = d.notes.find((x) => x.id === doc);
  const chips = note
    ? ["Summarize these notes", "Create a quiz", "Make a revision plan"]
    : student
      ? [
          "My deadlines",
          "Attendance at 75%",
          "Eligible drives",
          "CGPA",
          "Today’s classes",
        ]
      : ["Campus events", "My tasks", "Assignments", "Open drives"];
  useEffect(() => {
    if (open) {
      const exit = (e: KeyboardEvent) => {
        if (e.key === "Escape") set(false);
      };
      document.addEventListener("keydown", exit);
      field.current?.focus();
      return () => document.removeEventListener("keydown", exit);
    }
  }, [open]);
  useEffect(() => {
    if (list.current) list.current.scrollTop = list.current.scrollHeight;
  }, [log, busy, open]);
  function local(q: string) {
    if (/event|notice|campus board/i.test(q))
      return (
        d.board
          .slice(0, 6)
          .map((x) => short(x.day) + " · " + x.title)
          .join("\n") || "There are no campus posts."
      );
    if (/cgpa|grades|marks/i.test(q) && student)
      return (
        "Current CGPA · " +
        (d.me.cgpa ?? "Not recorded") +
        "\n" +
        d.marks.map((m) => m.course + " · " + m.score + "/100").join("\n")
      );
    if (/my tasks/i.test(q))
      return (
        d.tasks
          .filter((t) => !t.done)
          .map((x) => short(x.due) + " · " + x.title)
          .join("\n") || "No unfinished tasks."
      );
    if (!student && /drive|placement/i.test(q))
      return (
        d.drives
          .filter((x) => x.due >= d.today)
          .map((x) => x.company + " · " + short(x.due))
          .join("\n") || "No open drives."
      );
    if (!student && /assignment|grade/i.test(q))
      return (
        d.work.map((x) => x.title + " · " + short(x.due)).join("\n") ||
        "No assignments."
      );
    if (!student)
      return "I can show campus events, tasks, assignments and open drives. Choose a document for note search.";
    return personalResponse(q, d);
  }
  async function ask(q: string) {
    q = q.trim();
    if (!q || busy) return;
    edit("");
    wait(true);
    let msg: Message = { q, source: "Campus records · local", answer: "" };
    try {
      if (!note) msg.answer = local(q);
      else {
        const mode = /summar/i.test(q)
          ? "Summary"
          : /quiz/i.test(q)
            ? "Quiz"
            : /plan/i.test(q)
              ? "Plan"
              : "Ask";
        const r = await api<{
          text: string;
          cloud: boolean;
          cards?: { front: string; back: string }[];
          sources: Message["refs"];
        }>("study", { id: note.id, mode, question: q, cloud });
        msg.source = note.title + " · " + (r.cloud ? "OpenRouter" : "Local");
        msg.answer = r.cards
          ? r.cards.map((x, i) => i + 1 + ". " + x.front).join("\n") +
            "\n\nAnswers · " +
            r.cards.map((x) => x.back).join(", ")
          : r.text;
        msg.refs = r.sources;
      }
    } catch (e) {
      msg = { q, answer: String(e), source: "Could not answer" };
    }
    record((a) => [...a.slice(-19), msg]);
    wait(false);
    setTimeout(() => field.current?.focus(), 40);
  }
  const [slot, setSlot] = useState<HTMLElement | null>(null);
  useEffect(() => {
    const wide = matchMedia("(min-width:981px)");
    function update() {
      setSlot(wide.matches ? document.getElementById("assist-slot") : null);
    }
    update();
    wide.addEventListener("change", update);
    return () => wide.removeEventListener("change", update);
  }, []);
  const toggle = (
    <button
      className="assistantButton"
      aria-expanded={open}
      aria-label={open ? "Hide campus assistant" : "Open campus assistant"}
      onClick={() => set(!open)}
    >
      <Sparkles size={19} />
      <span>Ask Campus</span>
    </button>
  );
  return (
    <div className="assistHost">
      <AnimatePresence>
        {open && (
          <motion.section
            className="assistant"
            role="dialog"
            aria-label="Campus assistant"
            initial={{ opacity: 0, y: 15, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 10, scale: 0.98 }}
            transition={{ duration: 0.18 }}
          >
            <div className="row assistBar">
              <span className="assistIcon">
                <Sparkles size={19} />
              </span>
              <div className="grow">
                <b>Campus assistant</b>
                <small>
                  {note
                    ? cloud
                      ? "Cloud AI · OpenRouter"
                      : "Local note search"
                    : "Local campus answers"}
                </small>
              </div>
              <button
                className="icon"
                disabled={busy}
                aria-label="Clear chat"
                onClick={() => record([])}
              >
                <RotateCcw />
              </button>
              <button
                className="icon"
                aria-label="Close assistant"
                onClick={() => set(false)}
              >
                <X />
              </button>
            </div>
            <div className="sourcePicker">
              <select
                aria-label="Assistant source"
                value={note?.id || ""}
                disabled={busy}
                onChange={(e) => {
                  choose(e.target.value);
                  agree(false);
                }}
              >
                <option value="">My campus</option>
                {d.notes.map((n) => (
                  <option key={n.id} value={n.id}>
                    {n.title}
                  </option>
                ))}
              </select>
              {note && c.cloud && (
                <label className="tick">
                  <input
                    type="checkbox"
                    disabled={busy}
                    checked={cloud}
                    onChange={(e) => agree(e.target.checked)}
                  />
                  Send this question and excerpts to OpenRouter. Charges may
                  apply.
                </label>
              )}
            </div>
            <div className="messages" ref={list} aria-live="polite">
              {!log.length && (
                <div className="intro">
                  <GraduationCap size={25} />
                  <h2>Hi, {display(d)}.</h2>
                  <p>
                    {note
                      ? "Ask about this document and check the matching passages."
                      : student
                        ? "Check your schedule, attendance or deadlines. Choose a note above to study."
                        : "Check campus events or your own tasks. Choose a document for note search."}
                  </p>
                </div>
              )}
              {log.map((m, i) => (
                <div className="exchange" key={i}>
                  <div className="query">{m.q}</div>
                  <small>{m.source}</small>
                  <div className="reply pre">{m.answer}</div>
                  {m.refs?.length ? (
                    <details>
                      <summary>Show passages</summary>
                      {m.refs.map((x, j) => (
                        <p key={j}>
                          Page {x.page} · {x.text}
                        </p>
                      ))}
                    </details>
                  ) : null}
                </div>
              ))}
              {busy && <div className="reply">Checking…</div>}
            </div>
            <div className="suggestions">
              {chips.map((x) => (
                <button key={x} disabled={busy} onClick={() => ask(x)}>
                  {x}
                </button>
              ))}
            </div>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                ask(value);
              }}
            >
              <input
                ref={field}
                required
                autoComplete="off"
                maxLength={900}
                aria-label="Ask Campus"
                placeholder={
                  note ? "Ask about your notes…" : "Ask about your campus…"
                }
                value={value}
                onChange={(e) => edit(e.target.value)}
              />
              <button
                aria-label="Send question"
                disabled={busy || !value.trim()}
              >
                <ArrowUp size={18} />
              </button>
            </form>
            <button
              className="link openStudy"
              onClick={() => {
                set(false);
                go("Study room");
              }}
            >
              <BookOpen size={14} /> Manage notes in Study room
            </button>
          </motion.section>
        )}
      </AnimatePresence>
      {slot ? createPortal(toggle, slot) : !open && toggle}
    </div>
  );
}
