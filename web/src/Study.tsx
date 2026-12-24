import LearningLab from "./LearningLab";
import NextTools from "./NextTools";
import AIChat from "./AIChat";
import MyCampus from "./MyCampus";
import { useState } from "react";
import {
  BookOpenText,
  Sparkles,
  Upload,
  Send,
  Trash2,
  LoaderCircle,
} from "lucide-react";
import { Props, api } from "./model";
import { Panel, Title, Empty } from "./ui";
type Card = { front: string; back: string; page: number };
type Result = {
  text: string;
  cloud: boolean;
  cards?: Card[];
  sources: { text: string; page: number; document?: string }[];
};
function Practice({ card, i, quiz }: { card: Card; i: number; quiz: boolean }) {
  const [value, set] = useState(""),
    [show, toggle] = useState(false);
  return (
    <div className="record">
      <b>
        {i + 1}. {card.front}
      </b>
      {quiz && (
        <input
          className="my-3"
          placeholder="Your answer"
          value={value}
          onChange={(e) => {
            set(e.target.value);
            toggle(false);
          }}
        />
      )}
      <button className="link mt-2" onClick={() => toggle(!show)}>
        {show ? "Hide answer" : quiz ? "Check answer" : "Flip card"}
      </button>
      {show && (
        <div className="notice">
          {quiz
            ? value.trim().toLowerCase() === card.back.toLowerCase()
              ? "Correct · "
              : "Answer · "
            : ""}
          {card.back} · Page {card.page}
        </div>
      )}
    </div>
  );
}
export default function Study({ d, c, refresh, notify, act }: Props) {
  const [id, choose] = useState(d.notes[0]?.id || ""),
    [question, ask] = useState(""),
    [mode, setMode] = useState("Ask"),
    [result, show] = useState<Result>(),
    [busy, set] = useState(false),
    [cloud, enable] = useState(false);
  const [multi, setMulti] = useState(false);
  const [model, setModel] = useState(localStorage.getItem("campus-ai-model") || "");
  const note = d.notes.find((n) => n.id === id);
  const modes = ["Ask", "Summary", "Quiz", "Flashcards", "Plan", "2 marks", "13 marks", "16 marks"];
  const hint = cloud
    ? "Cloud mode sends your request and up to five selected passages to OpenRouter. Charges may apply. Use non-sensitive notes."
    : "Local mode uses text matching, extracts and fill-in-the-blank practice. Your notes stay on this server.";
  async function run() {
    set(true);
    show(undefined);
    try {
      show(
        await api<Result>("study", {
          id,
          ...(multi ? {ids: d.notes.slice(0,10).map(n=>n.id)} : {}),
          model,
          mode,
          question: question.trim() || mode,
          cloud,
        }),
      );
    } catch (e) {
      notify(String(e));
    } finally {
      set(false);
    }
  }
  return (
    <>
      <Title
        title="Study room"
        hint="Study your own notes with page references."
      />
      <div className="columns study">
        <Panel title="My library">
          <div className="stack">
            <label className="uploader">
              <Upload size={21} /> Add notes
              <small>Text PDF or TXT · 5 MB · 50 pages</small>
              <input
                disabled={busy}
                multiple
                type="file"
                accept=".txt,.pdf"
                onChange={async (e) => {
                  const el = e.currentTarget, files = Array.from(el.files || []);
                  if (!files.length) return;
                  set(true);
                  try {
                    for (const file of files) { const f = new FormData(); f.append("file",file); const data = await api<{ id: string }>("upload", f); choose(data.id); }
                    await refresh();
                    show(undefined);
                    notify("Notes added");
                  } catch (e) {
                    notify(String(e));
                  } finally {
                    set(false);
                    el.value = "";
                  }
                }}
              />
            </label>
            {d.notes.map((x) => (
              <div className="row" key={x.id}>
                <button
                  disabled={busy}
                  className={"note grow " + (id === x.id ? "selected" : "")}
                  onClick={() => {
                    choose(x.id);
                    show(undefined);
                  }}
                >
                  <BookOpenText size={18} />
                  {x.title}
                </button>
                <button
                  disabled={busy}
                  className="icon"
                  aria-label="Delete note"
                  onClick={async () => {
                    if (
                      confirm("Delete these notes?") &&
                      (await act(
                        "deleteNote",
                        { id: x.id },
                        "Notes deleted",
                      )) &&
                      id === x.id
                    ) {
                      choose(d.notes.find((n) => n.id !== id)?.id || "");
                      show(undefined);
                    }
                  }}
                >
                  <Trash2 />
                </button>
              </div>
            ))}
            {!d.notes.length && <Empty>Add notes to start studying.</Empty>}
          </div>
        </Panel>
        <div className="stack">
          {d.me.role === "student" && <MyCampus d={d} />}
          <AIChat key={d.me.id} d={d} c={c} go={()=>{}} refresh={refresh} notify={notify} act={act}/>
          <LearningLab key={d.me.id} d={d} c={c} go={()=>{}} refresh={refresh} notify={notify} act={act}/>
          <NextTools d={d} c={c} go={()=>{}} refresh={refresh} notify={notify} act={act}/>
          <Panel
            title={
              <span className="flex gap-2 items-center">
                <Sparkles size={20} color="var(--accent)" />
                Study assistant
              </span>
            }
            action={
              <span className="badge purple">
                {cloud ? "OpenRouter" : "Local"}
              </span>
            }
          >
            <div className="stack">
              <label className="tick"><input type="checkbox" checked={multi} disabled={busy} onChange={e=>{setMulti(e.target.checked);show(undefined)}}/> Search across first ten library documents</label>
              {cloud && <select aria-label="Study model" value={model} disabled={busy} onChange={e=>{setModel(e.target.value);localStorage.setItem("campus-ai-model",e.target.value)}}><option value="">Server configured model</option><option value="openrouter/free">OpenRouter free router</option></select>}
              <div className="chips">
                {modes.map((m) => (
                  <button
                    key={m}
                    disabled={busy || (m.endsWith(" marks") && !cloud)}
                    className={mode === m ? "chosen" : ""}
                    onClick={() => {
                      setMode(m);
                      show(undefined);
                    }}
                  >
                    {m}
                  </button>
                ))}
              </div>
              {note && <small>Source · {note.title}</small>}
              <form
                className="stack"
                onSubmit={(e) => {
                  e.preventDefault();
                  run();
                }}
              >
                {(mode === "Ask" || cloud) && (
                  <textarea
                    aria-label="Question"
                    required={mode === "Ask" || mode.endsWith(" marks")}
                    maxLength={900}
                    rows={3}
                    value={question}
                    onChange={(e) => ask(e.target.value)}
                    placeholder={
                      mode === "Ask"
                        ? "Try “What is a token?”"
                        : "Optional focus topic or language"
                    }
                  />
                )}
                <button
                  className="primary"
                  disabled={
                    (!note && !multi) || busy || ((mode === "Ask" || mode.endsWith(" marks")) && !question.trim()) || (mode.endsWith(" marks") && !cloud)
                  }
                >
                  {busy ? (
                    <LoaderCircle size={17} className="spin" />
                  ) : (
                    <Send size={16} />
                  )}
                  {busy
                    ? "Working…"
                    : mode === "Ask"
                      ? "Ask about my notes"
                      : "Create " + mode.toLowerCase()}
                </button>
              </form>
              {c.cloud && (
                <label className="tick">
                  <input
                    type="checkbox"
                    disabled={busy}
                    checked={cloud}
                    onChange={(e) => {
                      enable(e.target.checked);
                      show(undefined);
                    }}
                  />
                  Use cloud AI for this document
                </label>
              )}
              <small>{hint}</small>
              {result && (
                <div className="result">
                  <b>
                    {result.cloud
                      ? "AI response · verify against your notes"
                      : "Local study aid"}
                  </b>
                  <p className="pre">{result.text}</p>
                  {result.cards?.map((a, i) => (
                    <Practice key={i} i={i} card={a} quiz={mode === "Quiz"} />
                  ))}
                  {result.sources.map((s, i) => (
                    <details key={i}>
                      <summary>
                        Source {i + 1} · {s.document || "Page " + s.page} {s.document ? "· citation ["+s.page+"]" : ""}
                      </summary>
                      <p className="pre">{s.text}</p>
                    </details>
                  ))}
                </div>
              )}
            </div>
          </Panel>
        </div>
      </div>
    </>
  );
}
