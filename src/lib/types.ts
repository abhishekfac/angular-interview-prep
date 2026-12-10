export type Difficulty = "Beginner" | "Intermediate" | "Advanced";

export interface FollowUp {
  question: string;
  answer: string;
}

export interface Question {
  id: string;
  number: number;
  title: string;
  categoryId: string;
  category: string;
  group: string;
  difficulty: Difficulty;
  interviewRelevance: string;
  shortAnswer: string;
  detailedAnswer: string;
  practicalExample: string;
  codeExample: string | null;
  codeExplanation: string;
  expectedOutput: string | null;
  executionExplanation: string | null;
  conceptTested: string;
  commonMistakes: string[];
  followUps: FollowUp[];
  realWorldScenario: string;
  quickRevisionPoints: string[];
}

export interface Category {
  id: string;
  name: string;
  group: string;
  description: string;
  count: number;
  completedCount: number;
  remainingCount: number;
  progressPercent: number;
  startNumber: number;
  endNumber: number;
  questionRange: string;
  difficultyCounts: Record<Difficulty, number>;
  topics: string[];
  coverage: string;
}

export interface CodingExercise {
  number: number;
  id: string;
  category: string;
  title: string;
  difficulty: Difficulty;
  problem: string;
  inputExample: string;
  expectedOutput: string;
  assumptions: string;
  approach: string[];
  solution: string;
  explanation: string;
  alternative: string;
  complexity: string;
  edgeCases: string[];
  followUps: FollowUp[];
}

export interface PdfRecord {
  id: string;
  title: string;
  filename: string;
  url: string;
  kind: "volume" | "category" | "exercises" | "revision" | "followups" | "scenarios";
  questionCount: number;
  exerciseCount?: number;
  followUpCount?: number;
  questionRange: string;
  startNumber?: number | null;
  endNumber?: number | null;
  categories: string[];
  fileSizeBytes: number;
  volumeNumber?: number;
  categoryId?: string;
}

export interface LibraryManifest {
  volumes: PdfRecord[];
  categoryPdfs: PdfRecord[];
  supplements: PdfRecord[];
  completePdfBundleUrl: string;
  sourceProjectUrl: string;
}

export interface ActivityEntry {
  questionId: string;
  viewedAt: string;
}

export interface StudyProgress {
  completed: string[];
  bookmarks: string[];
  revision: string[];
  completedExercises: string[];
  lastViewedId: string | null;
  activity: ActivityEntry[];
}

export interface Metadata {
  name: string;
  tagline: string;
  questionCount: number;
  categoryCount: number;
  difficultyDistribution: Record<Difficulty, number>;
  codingExerciseCount: number;
  followUpCount: number;
  pdfCount: number;
  generatedAt: string;
}
