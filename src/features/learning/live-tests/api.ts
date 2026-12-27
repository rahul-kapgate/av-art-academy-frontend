import { apiRequest } from "@/src/lib/api/client";
import type { AnswerPatch, Attempt, Question, ResultQuestion, TestData, TestResult } from "../mock-tests/api";

export type LiveAttempt = Omit<Attempt, "durationMinutes" | "liveTestTitle" | "liveTestId" | "resultAvailable"> & {
  liveTestId: string;
  resultAvailable: boolean;
};

export type LiveTest = {
  id: string;
  title: string;
  description: string | null;
  state: "upcoming" | "live" | "ended" | "cancelled";
  startsAt: string;
  endsAt: string;
  durationMinutes: number;
  totalQuestions: number;
  marksPerCorrect: number;
  negativeMarking: number;
  analysisAt: string | null;
  analysisAvailable: boolean;
  serverNow: string;
};

export type LiveTestItem = LiveTest & { attempt: LiveAttempt | null };
export type LiveTestList = {
  tests: LiveTestItem[];
  pagination: { page: number; limit: number; total: number; totalPages: number };
  serverNow: string;
};

export type LiveLeaderboardData = {
  test: { id: string; title: string; totalQuestions: number };
  own: { rank: number; score: number };
  entries: { rank: number; position: number; score: number; isYou: boolean }[];
  pagination: { page: number; limit: number; total: number; totalPages: number };
};

type Paper<Q> = { test: LiveTest; attempt: LiveAttempt; questions: Q[] };
type AttemptResponse = { test: LiveTest; attempt: LiveAttempt };

export const liveTestBase = (courseId: string) => `/me/courses/${encodeURIComponent(courseId)}/live-tests`;
const testPath = (courseId: string, testId: string) => `${liveTestBase(courseId)}/${encodeURIComponent(testId)}`;
const attemptPath = (courseId: string, testId: string) => `${testPath(courseId, testId)}/attempt`;
const questionPath = (courseId: string, testId: string, questionId: string) =>
  `${attemptPath(courseId, testId)}/questions/${encodeURIComponent(questionId)}`;

// Shared examination UI uses a normalized attempt. The live API is addressed
// by test ID, not attempt ID, and returns duration on the schedule object.
export function normalizeLiveAttempt(attempt: LiveAttempt, test?: LiveTest): Attempt {
  return {
    ...attempt,
    durationMinutes: test?.durationMinutes ?? Math.max(1, Math.ceil((Date.parse(attempt.deadlineAt) - Date.parse(attempt.startedAt)) / 60000)),
    ...(test ? { liveTestTitle: test.title, totalMarks: test.totalQuestions * test.marksPerCorrect } : {}),
  };
}

function normalizePaper<Q extends Question>(data: Paper<Q>) {
  return { attempt: normalizeLiveAttempt(data.attempt, data.test), questions: data.questions };
}

export const liveTestApi = {
  list(courseId: string, page: number, signal?: AbortSignal) {
    return apiRequest<LiveTestList>({ method: "GET", url: liveTestBase(courseId), params: { page, limit: 12 }, requiresAuth: true, signal });
  },
  async start(courseId: string, testId: string, signal?: AbortSignal): Promise<TestData> {
    return normalizePaper(await apiRequest<Paper<Question> & { created: boolean }>({
      method: "POST", url: attemptPath(courseId, testId), data: {}, requiresAuth: true, signal,
    }));
  },
  async resume(courseId: string, testId: string, signal?: AbortSignal): Promise<TestData> {
    return normalizePaper(await apiRequest<Paper<Question>>({ method: "GET", url: attemptPath(courseId, testId), requiresAuth: true, signal }));
  },
  async save(courseId: string, testId: string, questionId: string, data: AnswerPatch, signal?: AbortSignal) {
    const saved = await apiRequest<{ attempt: LiveAttempt; question: Question }>({
      method: "PATCH", url: questionPath(courseId, testId, questionId), data, requiresAuth: true, signal,
    });
    return { attempt: normalizeLiveAttempt(saved.attempt), question: saved.question };
  },
  async submit(courseId: string, testId: string, signal?: AbortSignal) {
    const data = await apiRequest<AttemptResponse>({ method: "POST", url: `${attemptPath(courseId, testId)}/submit`, data: {}, requiresAuth: true, signal });
    return { attempt: normalizeLiveAttempt(data.attempt, data.test) };
  },
  async result(courseId: string, testId: string, signal?: AbortSignal): Promise<TestResult> {
    return normalizePaper(await apiRequest<Paper<ResultQuestion>>({ method: "GET", url: `${attemptPath(courseId, testId)}/result`, requiresAuth: true, signal }));
  },
  image(courseId: string, testId: string, questionId: string, signal?: AbortSignal) {
    return apiRequest<{ url: string; expiresIn: number }>({ method: "GET", url: `${questionPath(courseId, testId, questionId)}/image`, requiresAuth: true, signal });
  },
  leaderboard(courseId: string, testId: string, page: number, signal?: AbortSignal) {
    return apiRequest<LiveLeaderboardData>({
      method: "GET", url: `${testPath(courseId, testId)}/leaderboard`,
      params: { page, limit: 10 }, requiresAuth: true, signal,
    });
  },
  analysis(courseId: string, testId: string, signal?: AbortSignal) {
    return apiRequest<{ analysisAt: string; url: string }>({ method: "GET", url: `${testPath(courseId, testId)}/analysis`, requiresAuth: true, signal });
  },
};
