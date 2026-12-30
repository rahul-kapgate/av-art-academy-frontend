"use client";
import { ContentSkeleton } from "@/src/components/ui/loading-skeletons";
import { useState, useEffect, useCallback } from "react";
import { apiRequest, apiBlobRequest } from "@/src/lib/api/client";
import { getApiErrorMessage } from "@/src/lib/api/apiError";
type Attachment = { id: string; name: string };
type Attempt = {
  result?: {
    score: number;
    feedback: string;
    corrected: boolean;
    scores: Record<string, number>;
  };
  id: string;
  attempt: number;
  status: string;
  deadline: string | null;
  note: string;
  files: Attachment[];
};
type Task = {
  assignment: string;
  title: string;
  category: string;
  instructions: string;
  marks: number;
  attempts: number | null;
  minutes: number | null;
  due_at: string | null;
  files: Attachment[];
  criteria: { id: string; label: string; marks: number }[];
  history: Attempt[];
};
const date = (v: string) =>
  new Date(v).toLocaleString("en-IN", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Asia/Kolkata",
  }) + " IST";
const btn =
  "rounded-xl border border-cyan-400/40 px-4 py-2 text-sm font-semibold text-cyan-300 disabled:opacity-50";
export default function Assessments({ courseId }: { courseId: string }) {
  const base = "/me/courses/" + courseId + "/assessments";
  const [tasks, set] = useState<Task[]>(),
    [error, warn] = useState(""),
    [busy, lock] = useState(false),
    [now, tick] = useState(0);
  const reload = useCallback(async () => {
    set(
      await apiRequest<Task[]>({
        url: base,
        method: "GET",
        requiresAuth: true,
      }),
    );
  }, [base]);
  useEffect(() => {
    const update = () => tick(Date.now());
    const initial = setTimeout(update, 0);
    const timer = setInterval(update, 1000);
    const abort = new AbortController();
    apiRequest<Task[]>({
      url: base,
      method: "GET",
      requiresAuth: true,
      signal: abort.signal,
    })
      .then((data) => {
        if (!abort.signal.aborted) set(data);
      })
      .catch((e) => {
        if (!abort.signal.aborted) warn(getApiErrorMessage(e));
      });
    return () => {
      clearTimeout(initial);
      clearInterval(timer);
      abort.abort();
    };
  }, [base]);
  async function act(path: string, data: unknown = {}) {
    lock(true);
    warn("");
    try {
      if (path)
        await apiRequest({
          url: base + path,
          method: "POST",
          data,
          requiresAuth: true,
          headers:
            data instanceof File ? { "Content-Type": data.type } : undefined,
        });
      await reload();
    } catch (e) {
      warn(getApiErrorMessage(e));
    } finally {
      lock(false);
    }
  }
  async function view(path: string) {
    try {
      const blob = await apiBlobRequest({ url: base + path, method: "GET" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.target = "_blank";
      a.rel = "noopener";
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 120000);
    } catch (e) {
      warn(getApiErrorMessage(e));
    }
  }
  return (
    <section className="space-y-5 text-white">
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold">Assessments</h2>
        <button className={btn} disabled={busy} onClick={() => act("")}>
          Refresh
        </button>
      </div>
      {error && (
        <p className="sticky top-24 bg-red-950 p-3" role="alert">
          {error}
        </p>
      )}
      {!tasks && !error && <ContentSkeleton kind="rows" label="Loading assignments…" />}
      {tasks?.length === 0 && <p>No assignments yet.</p>}
      {tasks?.map((a) => {
        const path = "/" + a.assignment,
          last = a.history[0],
          closed = a.due_at && Date.parse(a.due_at) <= now;
        const expired = last?.deadline && Date.parse(last.deadline) <= now;
        const draft = last?.status === "draft" && !expired && !closed;
        const start =
          !closed &&
          (!last ||
            last.status === "revision" ||
            (((expired && last.status === "draft") ||
              last.status === "evaluated") &&
              (!a.attempts || last.attempt < a.attempts)));
        return (
          <article
            key={path}
            className="space-y-4 rounded-2xl border border-slate-700 bg-[#10192f] p-5"
          >
            <p className="text-sm text-cyan-300">
              {a.category} · {a.marks} marks ·{" "}
              {a.minutes ? a.minutes + " min" : "Untimed"} ·{" "}
              {a.attempts ?? "Unlimited"} attempts
            </p>
            <h3 className="text-xl font-bold">{a.title}</h3>
            <p className="whitespace-pre-wrap">{a.instructions}</p>
            <p className="text-sm text-slate-300">
              {a.criteria
                .map((k) => k.label + " (" + k.marks + ")")
                .join(" · ")}
            </p>
            {a.due_at && (
              <p>
                {closed ? "Closed" : "Due"} {date(a.due_at)}
              </p>
            )}
            {a.files.map((f, i) => (
              <button
                key={f.id}
                className={btn}
                onClick={() => view(path + "/files/" + f.id)}
              >
                Reference {i + 1}
              </button>
            ))}
            {start && (
              <button
                disabled={busy}
                className={btn}
                onClick={() => {
                  if (!a.minutes || confirm("Start the timer now?"))
                    void act(path + "/start");
                }}
              >
                Start {last ? "next " : ""}attempt
              </button>
            )}
            {draft && (
              <form
                className="space-y-3"
                onSubmit={(e) => {
                  e.preventDefault();
                  void act(path + "/" + last.id + "/submit", {
                    note: new FormData(e.currentTarget).get("note"),
                  });
                }}
              >
                {last.deadline && (
                  <p className="text-amber-300">
                    {Math.max(
                      0,
                      Math.ceil((Date.parse(last.deadline) - now) / 1000),
                    )}{" "}
                    seconds remaining
                  </p>
                )}
                <label>
                  Artwork · up to 5 images or PDFs, 10 MB each
                  <input
                    type="file"
                    className="block w-full py-3"
                    disabled={busy || last.files.length >= 5}
                    accept="image/jpeg,image/png,image/webp,application/pdf"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) void act(path + "/" + last.id + "/files", f);
                      e.target.value = "";
                    }}
                  />
                </label>
                <textarea
                  name="note"
                  maxLength={2000}
                  placeholder="Optional note for your teacher"
                  className="w-full rounded-xl bg-slate-800 p-3"
                />
                <button className={btn} disabled={busy || !last.files.length}>
                  Submit for review
                </button>
              </form>
            )}
            {a.history.map((s) => (
              <div
                key={s.id}
                className="space-y-2 border-t border-slate-700 pt-3"
              >
                <strong>
                  Attempt {s.attempt} ·{" "}
                  {s.status === "draft" &&
                  (closed || (s.deadline && Date.parse(s.deadline) <= now))
                    ? "expired"
                    : s.status === "revision"
                      ? "Revision requested"
                      : s.status}
                </strong>
                <p>{s.note}</p>
                {s.files.map((f, i) => (
                  <button
                    key={f.id}
                    className={btn}
                    onClick={() => view(path + "/files/" + f.id)}
                  >
                    Artwork {i + 1}
                  </button>
                ))}
                {s.result && (
                  <div className="rounded-xl bg-slate-900 p-4">
                    <h4 className="font-bold text-cyan-300">
                      {s.result.score} / {a.marks} marks
                    </h4>
                    {a.criteria.map((k) => (
                      <p key={k.id}>
                        {k.label} · {s.result?.scores[k.id]} / {k.marks}
                      </p>
                    ))}
                    <p className="my-3 whitespace-pre-line">
                      {s.result.feedback}
                    </p>
                    {s.result.corrected && (
                      <button
                        className={btn}
                        onClick={() => view(path + "/" + s.id + "/correction")}
                      >
                        Teacher correction
                      </button>
                    )}
                  </div>
                )}
              </div>
            ))}
          </article>
        );
      })}
    </section>
  );
}
