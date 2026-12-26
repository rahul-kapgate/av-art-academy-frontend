import { apiRequest } from "@/src/lib/api/client";

export type Attempt = {
  id: string;
  courseId: string;
  status: "in_progress" | "submitted" | "expired";
  totalQuestions: number;
  durationMinutes: number;
  startedAt: string;
  deadlineAt: string;
  completedAt: string | null;
  score: number | null;
  correctCount: number | null;
  incorrectCount: number | null;
  unansweredCount: number | null;
  remainingSeconds: number;
  serverNow: string;
};

export type Question = {
  id: string;
  position: number;
  questionText: string;
  options: { id: number; text: string }[];
  difficulty: "easy" | "medium" | "hard";
  hasImage: boolean;
  selectedOptionId: number | null;
  markedForReview: boolean;
  answeredAt: string | null;
};

export type ResultQuestion = Question & {
  correctOptionId: number;
  explanation: string | null;
  isCorrect: boolean | null;
};

export type TestResult = { attempt: Attempt; questions: ResultQuestion[] };

export type AttemptHistory = {
  attempts: Attempt[];
  pagination: { page: number; limit: number; total: number; totalPages: number };
};

export type TestData = { attempt: Attempt; questions: Question[] };
export type AnswerPatch = Partial<Pick<Question, "selectedOptionId" | "markedForReview">>;
export type Availability = {
  config: {
    questionsPerTest: number;
    durationMinutes: number;
    difficulty: Record<"easy" | "medium" | "hard", number>;
    marksPerCorrect: number;
    negativeMarking: number;
  };
  ready: boolean;
  reason: string | null;
  activeAttempt: Attempt | null;
};

const base = (courseId: string) => `/me/courses/${encodeURIComponent(courseId)}/mock-tests`;
const attempt = (courseId: string, id: string) => `${base(courseId)}/attempts/${encodeURIComponent(id)}`;
const question = (courseId: string, id: string, questionId: string) => `${attempt(courseId, id)}/questions/${encodeURIComponent(questionId)}`;

export const mockTestApi = {
  availability(courseId: string, signal?: AbortSignal) {
    return apiRequest<Availability>({ method: "GET", url: base(courseId), requiresAuth: true, signal });
  },
  start(courseId: string, signal?: AbortSignal) {
    return apiRequest<TestData & { created: boolean }>({ method: "POST", url: `${base(courseId)}/attempts`, data: {}, requiresAuth: true, signal });
  },
  resume(courseId: string, id: string, signal?: AbortSignal) {
    return apiRequest<TestData>({ method: "GET", url: attempt(courseId, id), requiresAuth: true, signal });
  },
  save(courseId: string, id: string, questionId: string, data: AnswerPatch, signal?: AbortSignal) {
    return apiRequest<{ attempt: Attempt; question: Question }>({ method: "PATCH", url: question(courseId, id, questionId), data, requiresAuth: true, signal });
  },
  submit(courseId: string, id: string, signal?: AbortSignal) {
    return apiRequest<{ attempt: Attempt }>({ method: "POST", url: `${attempt(courseId, id)}/submit`, data: {}, requiresAuth: true, signal });
  },
  history(courseId: string, page: number, signal?: AbortSignal) {
    return apiRequest<AttemptHistory>({ method: "GET", url: `${base(courseId)}/attempts`, params: { page, limit: 10 }, requiresAuth: true, signal });
  },
  result(courseId: string, id: string, signal?: AbortSignal) {
    return apiRequest<TestResult>({ method: "GET", url: `${attempt(courseId, id)}/result`, requiresAuth: true, signal });
  },
  image(courseId: string, id: string, questionId: string, signal?: AbortSignal) {
    return apiRequest<{ url: string; expiresIn: number }>({ method: "GET", url: `${question(courseId, id, questionId)}/image`, requiresAuth: true, signal });
  },
};
