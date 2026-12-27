import type { Attempt, ResultQuestion } from "./api";

export type ReviewFilter = "all" | "correct" | "incorrect" | "unanswered" | "marked";

export function questionOutcome(question: ResultQuestion): "correct" | "incorrect" | "unanswered" {
  if (question.selectedOptionId === null) return "unanswered";
  return question.isCorrect === true ? "correct" : "incorrect";
}

export function filterQuestions(questions: ResultQuestion[], filter: ReviewFilter) {
  return questions.filter(question => filter === "all" || (filter === "marked" ? question.markedForReview : questionOutcome(question) === filter));
}

export function accuracy(correct: number, incorrect: number): number | null {
  const answered = correct + incorrect;
  return answered > 0 ? Math.round(correct / answered * 100) : null;
}

export function difficultyBreakdown(questions: ResultQuestion[]) {
  return (["easy", "medium", "hard"] as const).map(difficulty => {
    const items = questions.filter(q => q.difficulty === difficulty);
    const correct = items.filter(q => questionOutcome(q) === "correct").length;
    const incorrect = items.filter(q => questionOutcome(q) === "incorrect").length;
    return { difficulty, total: items.length, correct, incorrect, unanswered: items.length - correct - incorrect };
  });
}

export function elapsedLabel(attempt: Attempt): string {
  if (!attempt.completedAt) return "—";
  const elapsed = Date.parse(attempt.completedAt) - Date.parse(attempt.startedAt);
  if (!Number.isFinite(elapsed)) return "—";
  const seconds = Math.floor(Math.max(0, Math.min(elapsed, attempt.durationMinutes * 60000)) / 1000);
  return `${Math.floor(seconds / 60)}m ${String(seconds % 60).padStart(2, "0")}s`;
}

export function attemptDate(value: string) {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "—" : new Intl.DateTimeFormat("en-IN", {
    timeZone: "Asia/Kolkata", dateStyle: "medium", timeStyle: "short",
  }).format(date);
}

// PYQ marks can differ from its question count; mock tests award one mark each.
export const maxScore = (attempt: Attempt) => attempt.totalMarks ?? attempt.totalQuestions;
