export type TestType = "mock" | "pyq" | "live";
export type TypeFilter = "all" | TestType;

export interface PerformanceStats {
  completed: number;
  averagePercentage: number | null;
  bestPercentage: number | null;
  accuracy: number | null;
}
export interface TestResult {
  id: string;
  type: TestType;
  title: string;
  paperYear: number | null;
  examDay: number | null;
  completedAt: string;
  score: number;
  maxScore: number;
  totalQuestions: number;
  correctCount: number;
  incorrectCount: number;
  unansweredCount: number;
  scorePercentage: number;
  accuracy: number | null;
}
export interface DifficultyResult {
  difficulty: "easy" | "medium" | "hard";
  total: number;
  correct: number;
  correctRate: number;
}
export interface PerformanceOverview {
  summary: PerformanceStats;
  byType: (PerformanceStats & { type: TestType })[];
  trend: TestResult[];
  difficulty: DifficultyResult[];
  courses: { id: string; title: string }[];
  liveResultsPending: number;
}
export interface FinishedTestPage {
  tests: (TestResult & { course: { id: string; title: string; slug: string }; canOpen: boolean })[];
  pagination: { page: number; limit: number; total: number; totalPages: number };
}
