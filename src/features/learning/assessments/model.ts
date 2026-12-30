export type Attachment = { id: string; name: string };
export type Attempt = {
  result?: { score: number; feedback: string; corrected: boolean; scores: Record<string, number> | null } | null;
  id: string;
  attempt: number;
  status: string;
  deadline: string | null;
  submitted_at?: string | null;
  note: string;
  files: Attachment[];
};
export type Assignment = {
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

export const MAX_ARTWORK = 5;
export const MAX_ARTWORK_BYTES = 10 * 1024 * 1024;
export const ACCEPT_ARTWORK = "image/jpeg,image/png,image/webp,application/pdf";
export const dateLabel = (value: string) =>
  new Date(value).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Kolkata" }) + " IST";

export const isImage = (name: string) => /\.(jpe?g|png|webp)$/i.test(name);
export const formatSize = (bytes: number) => bytes >= 1048576 ? (bytes / 1048576).toFixed(1) + " MB" : Math.max(1, Math.ceil(bytes / 1024)) + " KB";
export function uploadName(file: File) {
  const ext: Record<string, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp", "application/pdf": "pdf" };
  return "attachment." + ext[file.type];
}
export function fileKey(file: File) {
  return JSON.stringify([file.name, file.size, file.lastModified, file.type]);
}

export function selectArtwork(incoming: File[], existing: File[], savedCount: number) {
  const files = [...existing];
  const errors: string[] = [];
  const types = ACCEPT_ARTWORK.split(",");
  for (const file of incoming) {
    if (!types.includes(file.type)) errors.push(file.name + ": choose a JPG, PNG, WebP or PDF file.");
    else if (!file.size || file.size > MAX_ARTWORK_BYTES) errors.push(file.name + ": choose a non-empty file up to 10 MB.");
    else if (files.some(f => fileKey(f) === fileKey(file))) errors.push(file.name + ": already selected.");
    else if (savedCount + files.length >= MAX_ARTWORK) errors.push(file.name + ": only 5 files are allowed per attempt.");
    else files.push(file);
  }
  return { files, errors };
}

export type AssignmentFilter = "all" | "available" | "draft" | "review" | "evaluated" | "closed";
export function assessmentState(task: Assignment, now: number) {
  const last = task.history[0];
  const closed = !!task.due_at && Date.parse(task.due_at) <= now;
  const expired = !!last?.deadline && Date.parse(last.deadline) <= now;
  const draft = last?.status === "draft" && !expired && !closed;
  const canStart = !closed && (!last || last.status === "revision" ||
    ((last.status === "evaluated" || (last.status === "draft" && expired)) &&
      (task.attempts === null || last.attempt < task.attempts)));
  const review = last?.status === "submitted" || last?.status === "reviewing";
  const evaluated = last?.status === "evaluated";
  let filter: AssignmentFilter = "closed";
  let label = "Closed";
  if (draft) { filter = "draft"; label = "In progress"; }
  else if (review) { filter = "review"; label = last.status === "reviewing" ? "Under review" : "Submitted"; }
  else if (evaluated) { filter = "evaluated"; label = "Evaluated"; }
  else if (canStart) { filter = "available"; label = last?.status === "revision" ? "Revision requested" : last ? "Retry available" : "Available"; }
  else if (last?.status === "revision") label = "Revision closed";
  else if (last?.status === "draft" && !closed) label = "Attempt expired";
  const deadlines = [task.due_at, last?.deadline].filter((value): value is string => !!value).map(Date.parse).filter(Number.isFinite);
  return { last, closed, expired, draft, canStart, filter, label, deadline: deadlines.length ? Math.min(...deadlines) : null };
}

export function remainingLabel(deadline: number, now: number) {
  const seconds = Math.max(0, Math.ceil((deadline - now) / 1000));
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor(seconds % 3600 / 60);
  const sec = String(seconds % 60).padStart(2, "0");
  return hours ? hours + ":" + String(minutes).padStart(2, "0") + ":" + sec : minutes + ":" + sec;
}
