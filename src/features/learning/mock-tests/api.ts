import { apiRequest } from "@/src/lib/api/client";
import { liveTestApi } from "../live-tests/api";

export type Attempt = {
  id: string;
  courseId: string;
  attemptType?: "free" | "course";
  freeMockTestId?: string;
  liveTestId?: string;
  liveTestTitle?: string;
  resultAvailable?: boolean;
  status: "in_progress" | "submitted" | "expired";
  totalQuestions: number;
  durationMinutes: number;
  // PYQ attempts additionally snapshot the paper metadata and maximum marks.
  paperId?: string | null;
  paperTitle?: string;
  paperYear?: number;
  examDay?: number | null;
  totalMarks?: number;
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
  marks?: number;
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

export type PracticeTestKind = "mock" | "pyq" | "free";
export type TestKind = PracticeTestKind | "live";
export type PyqPaper = {
  id: string;
  title: string;
  year: number;
  examDay: number | null;
  totalQuestions: number;
  durationMinutes: number;
  totalMarks: number;
  displayOrder: number;
};
export type PyqAvailability = { papers: PyqPaper[]; activeAttempt: Attempt | null };

export const testBase = (courseId: string, kind: PracticeTestKind) =>
  kind === "free" ? "/me/free-mock-tests/" + encodeURIComponent(courseId) : `/me/courses/${encodeURIComponent(courseId)}/${kind === "pyq" ? "pyq-tests" : "mock-tests"}`;

// Both exams use the same attempt protocol. Only paper selection/start differs.
function createAttemptApi(kind: PracticeTestKind) {
  const base = (courseId: string) => testBase(courseId, kind);
  const attempt = (courseId: string, id: string) => `${base(courseId)}/attempts/${encodeURIComponent(id)}`;
  const question = (courseId: string, id: string, questionId: string) => `${attempt(courseId, id)}/questions/${encodeURIComponent(questionId)}`;
  return {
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
}

const mockAttempts = createAttemptApi("mock");
const pyqAttempts = createAttemptApi("pyq");
const freeAttempts = createAttemptApi("free");
export function getTestApi(kind: PracticeTestKind): typeof mockAttempts;
export function getTestApi(kind: TestKind): typeof mockAttempts | typeof liveTestApi;
export function getTestApi(kind: TestKind) {
  return kind === "live" ? liveTestApi : kind === "pyq" ? pyqAttempts : kind === "free" ? freeAttempts : mockAttempts;
}

export const mockTestApi = {
  ...mockAttempts,
  availability(courseId: string, signal?: AbortSignal) {
    return apiRequest<Availability>({ method: "GET", url: testBase(courseId, "mock"), requiresAuth: true, signal });
  },
  start(courseId: string, signal?: AbortSignal) {
    return apiRequest<TestData & { created: boolean }>({ method: "POST", url: `${testBase(courseId, "mock")}/attempts`, data: {}, requiresAuth: true, signal });
  },
};

export const pyqTestApi = {
  ...pyqAttempts,
  availability(courseId: string, signal?: AbortSignal) {
    return apiRequest<PyqAvailability>({ method: "GET", url: testBase(courseId, "pyq"), requiresAuth: true, signal });
  },
  start(courseId: string, paperId: string, signal?: AbortSignal) {
    return apiRequest<TestData & { created: boolean }>({ method: "POST", url: `${testBase(courseId, "pyq")}/attempts`, data: { paperId }, requiresAuth: true, signal });
  },
};


export type FreeAvailability = Availability & { maxAttempts: number; usedAttempts: number; lastAttempt: Attempt | null };
export type FreeMock = {
  id: string; title: string; slug: string; description: string; questionsPerTest: number;
  durationMinutes: number; maxAttempts: number; courseSlug: string | null; isPublished?: boolean;
};
export const freeMockApi = {
  ...freeAttempts,
  list(signedIn: boolean, signal?: AbortSignal) {
    return apiRequest<{ tests: FreeMock[] }>({ method: "GET", url: signedIn ? "/me/free-mock-tests" : "/free-mock-tests", requiresAuth: signedIn, signal });
  },
  availability(testId: string, signal?: AbortSignal) {
    return apiRequest<FreeAvailability>({ method: "GET", url: testBase(testId, "free"), requiresAuth: true, signal });
  },
  start(testId: string, signal?: AbortSignal) {
    return apiRequest<TestData & { created: boolean }>({ method: "POST", url: testBase(testId, "free")+"/attempts", data: {}, requiresAuth: true, signal });
  },
};
