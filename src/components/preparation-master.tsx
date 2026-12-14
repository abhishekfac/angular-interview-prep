"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import type { CSSProperties, FormEvent, ReactNode } from "react";
import type { Category, CodingExercise, Difficulty, LibraryManifest, Metadata, PdfRecord, Question, StudyProgress } from "@/lib/types";

const QUESTION_COUNT = 1685;
const PAGE_SIZE = 12;
const STORAGE_KEY = "preparation-master-study-progress-v1";
const DIFFICULTIES: Difficulty[] = ["Beginner", "Intermediate", "Advanced"];
const EMPTY_PROGRESS: StudyProgress = {
  completed: [],
  bookmarks: [],
  revision: [],
  completedExercises: [],
  lastViewedId: null,
  activity: [],
};

type ViewId = "dashboard" | "all" | "categories" | "angular" | "javascript" | "typescript" | "html-css" | "coding" | "scenarios" | "system-design" | "project-hr" | "search" | "pdfs" | "progress" | "bookmarks";
type DifficultyFilter = "all" | Difficulty;
type StatusFilter = "all" | "completed" | "remaining";

interface AppData {
  questions: Question[];
  categories: Category[];
  exercises: CodingExercise[];
  library: LibraryManifest;
  metadata: Metadata;
}

const NAV_SECTIONS: { title: string; items: { id: ViewId; label: string; icon: string }[] }[] = [
  { title: "Workspace", items: [{ id: "dashboard", label: "Dashboard", icon: "▦" }] },
  {
    title: "Study library",
    items: [
      { id: "search", label: "Search", icon: "⌕" },
      { id: "all", label: "All questions", icon: "☷" },
      { id: "categories", label: "Categories", icon: "◈" },
      { id: "angular", label: "Angular", icon: "A" },
      { id: "javascript", label: "JavaScript", icon: "JS" },
      { id: "typescript", label: "TypeScript", icon: "TS" },
      { id: "html-css", label: "HTML & CSS", icon: "‹›" },
      { id: "coding", label: "Coding practice", icon: "⌘" },
      { id: "scenarios", label: "Real-world scenarios", icon: "◎" },
      { id: "system-design", label: "System design", icon: "◇" },
      { id: "project-hr", label: "Project & HR", icon: "▤" },
    ],
  },
  {
    title: "Your learning",
    items: [
      { id: "pdfs", label: "PDF library", icon: "▣" },
      { id: "progress", label: "Progress tracker", icon: "◴" },
      { id: "bookmarks", label: "Bookmarks", icon: "☆" },
    ],
  },
];

const VIEW_META: Record<ViewId, { title: string; eyebrow: string; description: string }> = {
  dashboard: { title: "Your preparation, in focus.", eyebrow: "LEARNING DASHBOARD", description: "A clear view of your study progress and what to work on next." },
  all: { title: "All questions", eyebrow: "QUESTION BANK", description: "Search, filter, and study the complete numbered interview collection." },
  categories: { title: "Explore categories", eyebrow: "CONTENT MAP", description: "Browse the subjects, question ranges, and your progress in each area." },
  angular: { title: "Angular learning path", eyebrow: "ANGULAR", description: "Components, routing, forms, RxJS, signals, testing, security, and more." },
  javascript: { title: "JavaScript learning path", eyebrow: "JAVASCRIPT", description: "Language fundamentals, async execution, output puzzles, and practical coding." },
  typescript: { title: "TypeScript learning path", eyebrow: "TYPESCRIPT", description: "Types, narrowing, generics, strictness, and Angular-facing contracts." },
  "html-css": { title: "HTML & CSS learning path", eyebrow: "HTML & CSS", description: "Semantic markup, accessibility, responsive layout, and browser behavior." },
  coding: { title: "Coding practice", eyebrow: "HANDS-ON PRACTICE", description: "Complete problem statements, executable solutions, edge cases, and follow-up answers." },
  scenarios: { title: "Real-world scenarios", eyebrow: "PRACTICAL JUDGMENT", description: "Practice diagnosis, delivery decisions, and workplace problem solving." },
  "system-design": { title: "Frontend system design", eyebrow: "SYSTEM DESIGN", description: "Structure a frontend design from requirements through trade-offs." },
  "project-hr": { title: "Project & HR preparation", eyebrow: "YOUR STORY, CLEARLY", description: "Adaptable answer frameworks—ground personal examples in your own experience." },
  search: { title: "Search the library", eyebrow: "GLOBAL SEARCH", description: "Search question text, explanations, code, follow-ups, exercises, and solutions." },
  pdfs: { title: "PDF library", eyebrow: "STUDY OFFLINE", description: "Open or download question volumes, category guides, and focused study PDFs." },
  progress: { title: "Progress tracker", eyebrow: "YOUR MOMENTUM", description: "Review your locally saved completion, revision queue, and category coverage." },
  bookmarks: { title: "Bookmarked questions", eyebrow: "SAVED FOR LATER", description: "Return to the questions you have saved for another pass." },
};

const asText = (value: unknown): string => {
  if (value === null || value === undefined) return "";
  if (Array.isArray(value)) return value.map(asText).join(" ");
  if (typeof value === "object") return Object.values(value as Record<string, unknown>).map(asText).join(" ");
  return String(value);
};

const questionSearchText = (question: Question): string => [
  question.id, question.title, question.category, question.difficulty,
  question.interviewRelevance, question.shortAnswer, question.detailedAnswer,
  question.practicalExample, question.codeExample, question.codeExplanation,
  question.expectedOutput, question.executionExplanation, question.conceptTested,
  question.commonMistakes, question.followUps, question.realWorldScenario, question.quickRevisionPoints,
].map(asText).join(" ").toLocaleLowerCase();

const exerciseSearchText = (exercise: CodingExercise): string => [
  exercise.id, exercise.category, exercise.title, exercise.difficulty, exercise.problem,
  exercise.inputExample, exercise.expectedOutput, exercise.assumptions, exercise.approach,
  exercise.solution, exercise.explanation, exercise.alternative, exercise.complexity,
  exercise.edgeCases, exercise.followUps,
].map(asText).join(" ").toLocaleLowerCase();

const displayDate = (value: string): string => {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Recently viewed";
  return new Intl.DateTimeFormat("en", { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" }).format(date);
};

const fileSize = (bytes: number): string => {
  if (!bytes) return "PDF";
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
};

function PreparationMaster() {
  const [data, setData] = useState<AppData | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [progress, setProgress] = useState<StudyProgress>(EMPTY_PROGRESS);
  const [progressLoaded, setProgressLoaded] = useState(false);
  const [activeView, setActiveView] = useState<ViewId>("dashboard");
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [globalSearch, setGlobalSearch] = useState("");
  const [searchOpen, setSearchOpen] = useState(false);
  const [questionSearch, setQuestionSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [difficultyFilter, setDifficultyFilter] = useState<DifficultyFilter>("all");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [questionNumberFilter, setQuestionNumberFilter] = useState("");
  const [sortOrder, setSortOrder] = useState<"ascending" | "descending">("ascending");
  const [pageIndex, setPageIndex] = useState(0);
  const [openQuestionId, setOpenQuestionId] = useState<string | null>(null);
  const [openExerciseId, setOpenExerciseId] = useState<string | null>(null);
  const [selectedPdf, setSelectedPdf] = useState<PdfRecord | null>(null);
  const [pdfKind, setPdfKind] = useState<"all" | "volume" | "category" | "supplement">("all");
  const [pdfSearch, setPdfSearch] = useState("");
  const [exerciseSearch, setExerciseSearch] = useState("");
  const [exerciseCategory, setExerciseCategory] = useState("all");
  const [exerciseDifficulty, setExerciseDifficulty] = useState<DifficultyFilter>("all");
  const [notice, setNotice] = useState("");
  const [theme, setTheme] = useState<"dark" | "light">("dark");

  useEffect(() => {
    const saved = typeof window !== "undefined" ? window.localStorage.getItem("pm-theme") : null;
    if (saved === "light" || saved === "dark") setTheme(saved);
  }, []);

  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);
    window.localStorage.setItem("pm-theme", theme);
  }, [theme]);

  useEffect(() => {
    if (!("serviceWorker" in navigator)) return;
    if (process.env.NODE_ENV === "production") {
      navigator.serviceWorker.register("/sw.js").catch(() => undefined);
    } else {
      navigator.serviceWorker.getRegistrations().then((regs) => {
        regs.forEach((reg) => void reg.unregister());
      });
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      try {
        const files = ["questions.json", "categories.json", "exercises.json", "library.json", "metadata.json"];
        const responses = await Promise.all(files.map((file) => fetch(`/data/${file}`)));
        const failedResponse = responses.find((response) => !response.ok);
        if (failedResponse) throw new Error(`The content library could not be loaded (${failedResponse.status}).`);
        const [questions, categories, exercises, library, metadata] = await Promise.all(responses.map((response) => response.json()));
        if (cancelled) return;
        setData({
          questions: questions as Question[],
          categories: categories as Category[],
          exercises: exercises as CodingExercise[],
          library: library as LibraryManifest,
          metadata: metadata as Metadata,
        });
        setLoadError(null);
      } catch (error) {
        if (!cancelled) setLoadError(error instanceof Error ? error.message : "The content library could not be loaded.");
      }
    };
    void load();
    return () => { cancelled = true; };
  }, []);

  useEffect(() => {
    try {
      const stored = window.localStorage.getItem(STORAGE_KEY);
      if (stored) {
        const parsed = JSON.parse(stored) as Partial<StudyProgress>;
        setProgress({
          ...EMPTY_PROGRESS,
          ...parsed,
          completed: Array.isArray(parsed.completed) ? parsed.completed : [],
          bookmarks: Array.isArray(parsed.bookmarks) ? parsed.bookmarks : [],
          revision: Array.isArray(parsed.revision) ? parsed.revision : [],
          completedExercises: Array.isArray(parsed.completedExercises) ? parsed.completedExercises : [],
          activity: Array.isArray(parsed.activity) ? parsed.activity : [],
        });
      }
    } catch {
      setProgress(EMPTY_PROGRESS);
    } finally {
      setProgressLoaded(true);
    }
    const initialView = window.location.hash.slice(1) as ViewId;
    if (initialView in VIEW_META) setActiveView(initialView);
    const onHistory = () => {
      const requested = window.location.hash.slice(1) as ViewId;
      setActiveView(requested in VIEW_META ? requested : "dashboard");
    };
    window.addEventListener("popstate", onHistory);
    window.addEventListener("hashchange", onHistory);
    return () => {
      window.removeEventListener("popstate", onHistory);
      window.removeEventListener("hashchange", onHistory);
    };
  }, []);

  useEffect(() => {
    if (!progressLoaded) return;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
    } catch {
      setNotice("Progress could not be saved in this browser.");
    }
  }, [progress, progressLoaded]);

  useEffect(() => {
    if (!notice) return;
    const timer = window.setTimeout(() => setNotice(""), 3200);
    return () => window.clearTimeout(timer);
  }, [notice]);

  const showNotice = useCallback((message: string) => setNotice(message), []);
  const navigate = useCallback((view: ViewId) => {
    setActiveView(view);
    setPageIndex(0);
    setMobileNavOpen(false);
    setSearchOpen(false);
    window.history.pushState({ view }, "", `#${view}`);
  }, []);

  const questionIndex = useMemo(() => data?.questions.map((question) => ({ question, text: questionSearchText(question) })) ?? [], [data]);
  const exerciseIndex = useMemo(() => data?.exercises.map((exercise) => ({ exercise, text: exerciseSearchText(exercise) })) ?? [], [data]);
  const normalizedGlobalSearch = globalSearch.trim().toLocaleLowerCase();
  const globalQuestionResults = useMemo(() => {
    if (!normalizedGlobalSearch) return [];
    return questionIndex.filter((item) => item.text.includes(normalizedGlobalSearch)).map((item) => item.question);
  }, [normalizedGlobalSearch, questionIndex]);
  const globalQuestionIds = useMemo(() => new Set(globalQuestionResults.map((question) => question.id)), [globalQuestionResults]);
  const questionTextById = useMemo(() => {
    const index = new Map<string, string>();
    questionIndex.forEach(({ question, text }) => index.set(question.id, text));
    return index;
  }, [questionIndex]);
  const globalExerciseResults = useMemo(() => {
    if (!normalizedGlobalSearch) return [];
    return exerciseIndex.filter((item) => item.text.includes(normalizedGlobalSearch)).map((item) => item.exercise);
  }, [exerciseIndex, normalizedGlobalSearch]);
  const searchSuggestions = useMemo(() => [
    ...globalQuestionResults.slice(0, 5).map((question) => ({ kind: "question" as const, question, exercise: null })),
    ...globalExerciseResults.slice(0, 3).map((exercise) => ({ kind: "exercise" as const, question: null, exercise })),
  ].slice(0, 6), [globalExerciseResults, globalQuestionResults]);

  const completedSet = useMemo(() => new Set(progress.completed), [progress.completed]);
  const bookmarkSet = useMemo(() => new Set(progress.bookmarks), [progress.bookmarks]);
  const revisionSet = useMemo(() => new Set(progress.revision), [progress.revision]);
  const completedExerciseSet = useMemo(() => new Set(progress.completedExercises), [progress.completedExercises]);
  const questionById = useMemo(() => new Map(data?.questions.map((question) => [question.id, question]) ?? []), [data]);
  const totalQuestions = data?.questions.length ?? QUESTION_COUNT;
  const completedCount = data?.questions.filter((question) => completedSet.has(question.id)).length ?? 0;
  const remainingCount = Math.max(0, totalQuestions - completedCount);
  const completionPercent = totalQuestions ? Math.round((completedCount / totalQuestions) * 100) : 0;

  const categoryStats = useMemo(() => data?.categories.map((category) => {
    const completed = data.questions.filter((question) => question.categoryId === category.id && completedSet.has(question.id)).length;
    return { ...category, completedCount: completed, remainingCount: Math.max(0, category.count - completed), progressPercent: category.count ? Math.round((completed / category.count) * 100) : 0 };
  }) ?? [], [completedSet, data]);

  const difficultyStats = useMemo(() => DIFFICULTIES.map((difficulty) => {
    const items = data?.questions.filter((question) => question.difficulty === difficulty) ?? [];
    const done = items.filter((question) => completedSet.has(question.id)).length;
    return { difficulty, total: items.length, completed: done, remaining: items.length - done, percent: items.length ? Math.round((done / items.length) * 100) : 0 };
  }), [completedSet, data]);

  const categoryGroups = useMemo(() => [
    { view: "angular" as const, group: "Angular", title: "Angular", description: "Modern framework APIs, application patterns, and Angular interview scenarios." },
    { view: "javascript" as const, group: "JavaScript", title: "JavaScript", description: "Core language behavior, asynchronous JavaScript, output puzzles, and coding." },
    { view: "typescript" as const, group: "TypeScript", title: "TypeScript", description: "Types, safe boundaries, and TypeScript patterns used in Angular applications." },
    { view: "html-css" as const, group: "HTML & CSS", title: "HTML & CSS", description: "Semantic, accessible, responsive frontend foundations and implementation practice." },
    { view: "scenarios" as const, group: "Real-World Scenarios", title: "Real-world scenarios", description: "Debugging questions and practical product/team situations." },
    { view: "system-design" as const, group: "System Design", title: "System design", description: "Frontend architecture and system-design interview exercises." },
    { view: "project-hr" as const, group: "Project & HR", title: "Project & HR", description: "Adaptable experience and behavioral answer frameworks." },
  ], []);

  const questionMatches = useMemo(() => {
    if (!data) return [];
    const localSearch = questionSearch.trim().toLocaleLowerCase();
    const exactNumber = questionNumberFilter.trim().replace(/^q/i, "");
    const numericQuestion = Number(exactNumber);
    let items = data.questions.filter((question) => {
      if (activeView === "bookmarks" && !bookmarkSet.has(question.id)) return false;
      if (activeView === "search" && !globalQuestionIds.has(question.id)) return false;
      if (activeView === "all" && categoryFilter !== "all" && question.categoryId !== categoryFilter) return false;
      if (activeView === "all" && difficultyFilter !== "all" && question.difficulty !== difficultyFilter) return false;
      if (activeView === "all" && statusFilter === "completed" && !completedSet.has(question.id)) return false;
      if (activeView === "all" && statusFilter === "remaining" && completedSet.has(question.id)) return false;
      if (activeView === "all" && exactNumber) {
        const isExactNumber = Number.isInteger(numericQuestion) && String(numericQuestion) === exactNumber;
        if (isExactNumber ? question.number !== numericQuestion : !question.id.toLowerCase().includes(exactNumber.toLowerCase())) return false;
      }
      if (activeView === "all" && localSearch && !(questionTextById.get(question.id) ?? "").includes(localSearch)) return false;
      return true;
    });
    items = items.sort((left, right) => sortOrder === "ascending" ? left.number - right.number : right.number - left.number);
    return items;
  }, [activeView, bookmarkSet, categoryFilter, completedSet, data, difficultyFilter, globalQuestionIds, questionNumberFilter, questionSearch, questionTextById, sortOrder, statusFilter]);

  const pageCount = Math.max(1, Math.ceil(questionMatches.length / PAGE_SIZE));
  const currentPage = Math.min(pageIndex, pageCount - 1);
  const visibleQuestions = questionMatches.slice(currentPage * PAGE_SIZE, (currentPage + 1) * PAGE_SIZE);

  const exerciseMatches = useMemo(() => {
    const localSearch = exerciseSearch.trim().toLocaleLowerCase();
    return exerciseIndex.filter(({ exercise, text }) => {
      if (exerciseCategory !== "all" && exercise.category !== exerciseCategory) return false;
      if (exerciseDifficulty !== "all" && exercise.difficulty !== exerciseDifficulty) return false;
      if (localSearch && !text.includes(localSearch)) return false;
      return true;
    }).map(({ exercise }) => exercise);
  }, [exerciseCategory, exerciseDifficulty, exerciseIndex, exerciseSearch]);

  const recentQuestions = useMemo(() => progress.activity
    .map((activity) => ({ activity, question: questionById.get(activity.questionId) }))
    .filter((entry): entry is { activity: StudyProgress["activity"][number]; question: Question } => Boolean(entry.question))
    .slice(0, 6), [progress.activity, questionById]);

  const recommendedCategory = categoryStats.find((category) => category.remainingCount > 0) ?? categoryStats[0];
  const continueQuestion = (progress.lastViewedId && questionById.get(progress.lastViewedId))
    ?? data?.questions.find((question) => !completedSet.has(question.id))
    ?? data?.questions[0];

  const updateArray = useCallback((field: "completed" | "bookmarks" | "revision", id: string) => {
    setProgress((current) => {
      const set = new Set(current[field]);
      if (set.has(id)) set.delete(id);
      else set.add(id);
      return { ...current, [field]: [...set] };
    });
  }, []);

  const openQuestion = useCallback((question: Question) => {
    setOpenQuestionId(question.id);
    setProgress((current) => ({
      ...current,
      lastViewedId: question.id,
      activity: [{ questionId: question.id, viewedAt: new Date().toISOString() }, ...current.activity.filter((item) => item.questionId !== question.id)].slice(0, 10),
    }));
  }, []);

  const goToQuestion = useCallback((question: Question) => {
    setQuestionSearch("");
    setCategoryFilter("all");
    setDifficultyFilter("all");
    setStatusFilter("all");
    setQuestionNumberFilter("");
    setSortOrder("ascending");
    setPageIndex(Math.floor((question.number - 1) / PAGE_SIZE));
    setOpenQuestionId(question.id);
    setActiveView("all");
    setSearchOpen(false);
    window.history.pushState({ view: "all", questionId: question.id }, "", "#all");
    openQuestion(question);
  }, [openQuestion]);

  const goToCategory = useCallback((categoryId: string) => {
    setCategoryFilter(categoryId);
    setQuestionSearch("");
    setDifficultyFilter("all");
    setStatusFilter("all");
    setQuestionNumberFilter("");
    navigate("all");
  }, [navigate]);

  const moveQuestion = useCallback((questionId: string, delta: -1 | 1) => {
    const index = questionMatches.findIndex((question) => question.id === questionId);
    const nextIndex = index + delta;
    const next = questionMatches[nextIndex];
    if (index >= 0 && next) {
      setPageIndex(Math.floor(nextIndex / PAGE_SIZE));
      openQuestion(next);
    }
  }, [openQuestion, questionMatches]);

  const toggleExerciseComplete = useCallback((id: string) => {
    setProgress((current) => {
      const set = new Set(current.completedExercises);
      if (set.has(id)) set.delete(id);
      else set.add(id);
      return { ...current, completedExercises: [...set] };
    });
  }, []);

  const copyText = useCallback(async (text: string, label: string) => {
    try {
      if (!navigator.clipboard) throw new Error("Clipboard access is unavailable");
      await navigator.clipboard.writeText(text);
      showNotice(`${label} copied to clipboard.`);
    } catch {
      showNotice("Clipboard access is unavailable in this browser context.");
    }
  }, [showNotice]);

  const handleSearchSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSearchOpen(false);
    setOpenQuestionId(null);
    navigate("search");
  };

  const startSearch = (value: string) => {
    setGlobalSearch(value);
    if (!value.trim()) return;
    setSearchOpen(false);
    setOpenQuestionId(null);
    navigate("search");
  };

  const continueLearning = () => {
    if (continueQuestion) goToQuestion(continueQuestion);
  };

  const resetProgress = () => {
    if (!window.confirm("Clear all locally saved completion, bookmarks, revision flags, and recent activity?")) return;
    setProgress(EMPTY_PROGRESS);
    setOpenQuestionId(null);
    showNotice("Local study progress has been cleared.");
  };

  const globalSearchInput = (
    <form className="global-search" onSubmit={handleSearchSubmit} role="search">
      <span className="global-search-icon" aria-hidden="true">⌕</span>
      <input
        type="search"
        value={globalSearch}
        onChange={(event) => { setPageIndex(0); setGlobalSearch(event.target.value); setSearchOpen(true); }}
        onFocus={() => setSearchOpen(true)}
        onKeyDown={(event) => { if (event.key === "Escape") setSearchOpen(false); }}
        placeholder="Search 1,685 questions, code, answers…"
        aria-label="Search questions, answers, code, follow-ups and exercises"
        autoComplete="off"
      />
      {globalSearch && <button className="search-clear" type="button" onClick={() => { setGlobalSearch(""); setSearchOpen(false); }} aria-label="Clear search">×</button>}
      <kbd>↵</kbd>
      {searchOpen && normalizedGlobalSearch.length >= 2 && (
        <div className="search-popover">
          <div className="search-popover-head"><span>Matches in the full library</span><span>{globalQuestionResults.length + globalExerciseResults.length} results</span></div>
          {searchSuggestions.length ? searchSuggestions.map((item) => item.kind === "question" && item.question ? (
            <button key={item.question.id} type="button" className="search-suggestion" onMouseDown={(event) => event.preventDefault()} onClick={() => { setSearchOpen(false); goToQuestion(item.question!); }}>
              <span className="suggestion-type">{item.question.id}</span>
              <span className="suggestion-copy"><strong>{item.question.title}</strong><small>{item.question.category} · {item.question.difficulty}</small></span>
              <span className="suggestion-arrow">↗</span>
            </button>
          ) : item.exercise ? (
            <button key={item.exercise.id} type="button" className="search-suggestion" onMouseDown={(event) => event.preventDefault()} onClick={() => { setSearchOpen(false); setOpenExerciseId(item.exercise!.id); setExerciseSearch(""); navigate("coding"); }}>
              <span className="suggestion-type suggestion-exercise">EX</span>
              <span className="suggestion-copy"><strong>{item.exercise.title}</strong><small>{item.exercise.category} · Exercise</small></span>
              <span className="suggestion-arrow">↗</span>
            </button>
          ) : null) : <p className="search-empty">No matching questions or exercises. Try a different term.</p>}
          <button className="search-all-button" type="submit">View all results <span>→</span></button>
        </div>
      )}
    </form>
  );

  if (loadError) {
    return (
      <main className="app-loading error-loading">
        <div className="loading-mark">PM</div>
        <h1>Preparation Master</h1>
        <p>{loadError}</p>
        <p className="loading-note">The local question data is served from the project&apos;s public/data folder.</p>
        <button className="primary-button" type="button" onClick={() => window.location.reload()}>Retry loading library</button>
      </main>
    );
  }

  if (!data) {
    return (
      <main className="app-loading">
        <div className="loading-mark">PM</div>
        <h1>Preparation Master</h1>
        <p>Opening your interview preparation library…</p>
        <div className="loading-track"><span /></div>
      </main>
    );
  }

  const viewMeta = VIEW_META[activeView];
  const totalSaved = progress.bookmarks.length;
  const totalRevision = progress.revision.length;
  const groupForView = categoryGroups.find((group) => group.view === activeView);
  const globalSearchCount = globalQuestionResults.length + globalExerciseResults.length;
  const groupCategories = groupForView ? categoryStats.filter((category) => category.group === groupForView.group) : [];

  const renderQuestionList = (items: Question[], emptyTitle: string, emptyBody: string) => (
    <>
      {items.length ? (
        <div className="question-list">
          {items.map((question) => {
            const index = questionMatches.findIndex((item) => item.id === question.id);
            return (
              <QuestionCard
                key={question.id}
                question={question}
                expanded={openQuestionId === question.id}
                completed={completedSet.has(question.id)}
                bookmarked={bookmarkSet.has(question.id)}
                revision={revisionSet.has(question.id)}
                canPrevious={index > 0}
                canNext={index >= 0 && index < questionMatches.length - 1}
                onOpen={() => openQuestion(question)}
                onToggleOpen={() => setOpenQuestionId((current) => current === question.id ? null : question.id)}
                onComplete={() => updateArray("completed", question.id)}
                onBookmark={() => updateArray("bookmarks", question.id)}
                onRevision={() => updateArray("revision", question.id)}
                onPrevious={() => moveQuestion(question.id, -1)}
                onNext={() => moveQuestion(question.id, 1)}
                onCopy={copyText}
              />
            );
          })}
        </div>
      ) : (
        <EmptyState title={emptyTitle} description={emptyBody} action={activeView === "bookmarks" ? undefined : activeView === "search" ? () => setGlobalSearch("") : () => { setQuestionSearch(""); setCategoryFilter("all"); setDifficultyFilter("all"); setStatusFilter("all"); setQuestionNumberFilter(""); }} actionLabel={activeView === "bookmarks" ? undefined : activeView === "search" ? "Clear search" : "Clear filters"} />
      )}
      {questionMatches.length > PAGE_SIZE && (
        <div className="pagination-bar">
          <span>Showing <strong>{currentPage * PAGE_SIZE + 1}–{Math.min((currentPage + 1) * PAGE_SIZE, questionMatches.length)}</strong> of <strong>{questionMatches.length.toLocaleString()}</strong> questions</span>
          <div className="pagination-actions">
            <button type="button" className="secondary-button" disabled={currentPage === 0} onClick={() => setPageIndex((page) => Math.max(0, page - 1))}>← Previous</button>
            <span className="page-number">{currentPage + 1} / {pageCount}</span>
            <button type="button" className="secondary-button" disabled={currentPage >= pageCount - 1} onClick={() => setPageIndex((page) => Math.min(pageCount - 1, page + 1))}>Next →</button>
          </div>
        </div>
      )}
    </>
  );

  const renderCategoryCards = (categories: Category[], emptyCopy = "No categories are available.") => categories.length ? (
    <div className="category-grid">
      {categories.map((category) => (
        <article className="category-card" key={category.id}>
          <div className="category-card-top">
            <span className="category-symbol">{category.name.slice(0, 1)}</span>
            <span className="category-range">{category.questionRange}</span>
          </div>
          <h3>{category.name}</h3>
          <p>{category.description}</p>
          <div className="category-card-count"><strong>{category.count}</strong><span>questions</span><span className="category-count-spacer" /><span>{category.completedCount} done</span></div>
          <div className="mini-progress"><span style={{ width: `${category.progressPercent}%` }} /></div>
          <div className="category-card-bottom"><span>{category.progressPercent}% complete</span><button type="button" className="text-button" onClick={() => goToCategory(category.id)}>Open category <span>→</span></button></div>
        </article>
      ))}
      {!categories.length && <p className="muted-copy">{emptyCopy}</p>}
    </div>
  ) : <EmptyState title="No categories found" description={emptyCopy} />;

  const renderDashboard = () => (
    <>
      <section className="welcome-row">
        <div>
          <p className="eyebrow">YOUR STUDY SPACE</p>
          <h2>Build interview confidence, one question at a time.</h2>
          <p className="welcome-copy">Your progress is saved on this device. The complete library stays ready whenever you are.</p>
        </div>
        <button className="primary-button continue-button" type="button" onClick={continueLearning}>
          <span className="continue-icon">▶</span>
          <span><strong>{progress.lastViewedId ? "Continue learning" : "Start learning"}</strong><small>{continueQuestion ? `${continueQuestion.id} · ${continueQuestion.category}` : "All questions complete"}</small></span>
          <span className="button-arrow">→</span>
        </button>
      </section>

      <section className="stats-grid" aria-label="Question library and study progress">
        <StatCard icon="▦" tone="blue" label="Question library" value={totalQuestions.toLocaleString()} footnote="Published questions" />
        <StatCard icon="✓" tone="green" label="Completed" value={completedCount.toLocaleString()} footnote="Your saved progress" />
        <StatCard icon="◷" tone="amber" label="Remaining" value={remainingCount.toLocaleString()} footnote="Ready for your next session" />
        <StatCard icon="◴" tone="violet" label="Completion" value={`${completionPercent}%`} footnote="Based on questions marked complete" />
      </section>

      <section className="dashboard-main-grid">
        <article className="panel progress-overview-panel">
          <div className="panel-heading"><div><p className="eyebrow">YOUR PROGRESS</p><h3>Learning overview</h3></div><button className="text-button" type="button" onClick={() => navigate("progress")}>Full tracker <span>→</span></button></div>
          <div className="overview-content">
            <div className="progress-ring-wrap">
              <div className="progress-ring" style={{ "--progress": `${completionPercent * 3.6}deg` } as CSSProperties}>
                <div className="progress-ring-inner"><strong>{completionPercent}%</strong><span>complete</span></div>
              </div>
              <p>{completedCount.toLocaleString()} of {totalQuestions.toLocaleString()} questions</p>
            </div>
            <div className="overview-stats">
              <div className="overview-stat"><span className="status-dot complete-dot" /><div><strong>{completedCount.toLocaleString()}</strong><small>Marked complete</small></div></div>
              <div className="overview-stat"><span className="status-dot remaining-dot" /><div><strong>{remainingCount.toLocaleString()}</strong><small>Still to explore</small></div></div>
              <div className="overview-stat"><span className="status-dot revision-dot" /><div><strong>{totalRevision.toLocaleString()}</strong><small>Flagged for revision</small></div></div>
              <div className="overview-stat"><span className="status-dot bookmark-dot" /><div><strong>{totalSaved.toLocaleString()}</strong><small>Bookmarked</small></div></div>
            </div>
          </div>
          <div className="panel-footer-note"><span>i</span>Progress is personal to this browser and is separate from the published question count.</div>
        </article>

        <article className="panel difficulty-panel">
          <div className="panel-heading"><div><p className="eyebrow">BY DIFFICULTY</p><h3>Practice balance</h3></div></div>
          <div className="difficulty-rows">
            {difficultyStats.map((stat) => (
              <div className="difficulty-row" key={stat.difficulty}>
                <div className="difficulty-label-row"><span className={`difficulty-badge ${stat.difficulty.toLowerCase()}`}>{stat.difficulty}</span><span>{stat.completed} / {stat.total.toLocaleString()} complete</span></div>
                <div className="difficulty-track"><span className={stat.difficulty.toLowerCase()} style={{ width: `${stat.percent}%` }} /></div>
              </div>
            ))}
          </div>
          <div className="difficulty-footer"><span>{data.metadata.difficultyDistribution.Beginner} beginner</span><span>{data.metadata.difficultyDistribution.Intermediate} intermediate</span><span>{data.metadata.difficultyDistribution.Advanced} advanced</span></div>
        </article>
      </section>

      <section className="dashboard-lower-grid">
        <article className="panel category-progress-panel">
          <div className="panel-heading"><div><p className="eyebrow">STUDY PATHS</p><h3>Category progress</h3></div><button className="text-button" type="button" onClick={() => navigate("categories")}>All categories <span>→</span></button></div>
          <div className="category-progress-list">
            {categoryStats.slice(0, 7).map((category) => (
              <button type="button" key={category.id} className="category-progress-row" onClick={() => goToCategory(category.id)}>
                <span className="category-progress-mark">{category.name.slice(0, 1)}</span>
                <span className="category-progress-info"><strong>{category.name}</strong><small>{category.completedCount} of {category.count} complete</small></span>
                <span className="category-progress-value">{category.progressPercent}%</span>
                <span className="mini-progress category-progress-track"><span style={{ width: `${category.progressPercent}%` }} /></span>
              </button>
            ))}
          </div>
        </article>

        <article className="panel continue-panel">
          <div className="panel-heading"><div><p className="eyebrow">NEXT UP</p><h3>Recommended category</h3></div><span className="sparkle-mark">✦</span></div>
          {recommendedCategory ? <>
            <div className="recommend-icon">{recommendedCategory.name.slice(0, 1)}</div>
            <h4>{recommendedCategory.name}</h4>
            <p>{recommendedCategory.description}</p>
            <div className="recommend-meta"><span>{recommendedCategory.remainingCount} questions left</span><span>{recommendedCategory.progressPercent}% complete</span></div>
            <button className="secondary-button full-button" type="button" onClick={() => goToCategory(recommendedCategory.id)}>Open learning path <span>→</span></button>
          </> : <EmptyState title="Your library is ready" description="Start with any category when you are ready." />}
        </article>
      </section>

      <section className="dashboard-bottom-grid">
        <article className="panel recent-panel">
          <div className="panel-heading"><div><p className="eyebrow">PICK UP WHERE YOU LEFT OFF</p><h3>Recent activity</h3></div><button className="text-button" type="button" onClick={() => navigate("all")}>Browse questions <span>→</span></button></div>
          {recentQuestions.length ? <div className="recent-list">{recentQuestions.map(({ activity, question }) => (
            <button className="recent-row" key={`${activity.questionId}-${activity.viewedAt}`} type="button" onClick={() => goToQuestion(question)}>
              <span className="recent-qid">{question.id}</span><span className="recent-copy"><strong>{question.title}</strong><small>{question.category}</small></span><span className="recent-time">{displayDate(activity.viewedAt)}</span><span className="recent-arrow">↗</span>
            </button>
          ))}</div> : <EmptyState title="No recent activity yet" description="Open a question and it will appear here for quick access." action={() => navigate("all")} actionLabel="Browse questions" />}
        </article>

        <article className="panel bookmark-panel">
          <div className="panel-heading"><div><p className="eyebrow">SAVED FOR LATER</p><h3>Bookmarks</h3></div><button className="text-button" type="button" onClick={() => navigate("bookmarks")}>View all <span>→</span></button></div>
          {progress.bookmarks.length ? <div className="bookmark-preview-list">{progress.bookmarks.slice(0, 4).map((id) => {
            const question = questionById.get(id);
            if (!question) return null;
            return <button className="bookmark-preview" type="button" key={id} onClick={() => goToQuestion(question)}><span className="bookmark-qid">{id}</span><span>{question.title}</span><span>→</span></button>;
          })}</div> : <EmptyState title="Your saved questions live here" description="Bookmark a question to revisit it before your next interview." />}
        </article>
      </section>
    </>
  );

  const renderAllQuestions = () => (
    <>
      <section className="content-intro-row"><div><p className="result-count">{questionMatches.length.toLocaleString()} questions match your filters</p><p className="small-muted">Question IDs remain continuous from Q1 to Q1685 across every category.</p></div><span className="count-chip">{completedCount.toLocaleString()} completed · {remainingCount.toLocaleString()} remaining</span></section>
      <section className="filter-panel">
        <div className="filter-search-wrap"><span aria-hidden="true">⌕</span><input value={questionSearch} onChange={(event) => { setPageIndex(0); setQuestionSearch(event.target.value); }} placeholder="Search questions, answers, code, or follow-ups" aria-label="Search question data" /></div>
        <label className="filter-field"><span>Category</span><select value={categoryFilter} onChange={(event) => { setPageIndex(0); setCategoryFilter(event.target.value); }}><option value="all">All categories</option>{data.categories.map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}</select></label>
        <label className="filter-field"><span>Difficulty</span><select value={difficultyFilter} onChange={(event) => { setPageIndex(0); setDifficultyFilter(event.target.value as DifficultyFilter); }}><option value="all">All levels</option>{DIFFICULTIES.map((difficulty) => <option key={difficulty}>{difficulty}</option>)}</select></label>
        <label className="filter-field number-filter"><span>Question no.</span><input value={questionNumberFilter} onChange={(event) => { setPageIndex(0); setQuestionNumberFilter(event.target.value); }} placeholder="e.g. Q125" inputMode="numeric" /></label>
        <label className="filter-field"><span>Progress</span><select value={statusFilter} onChange={(event) => { setPageIndex(0); setStatusFilter(event.target.value as StatusFilter); }}><option value="all">All questions</option><option value="completed">Completed</option><option value="remaining">Not completed</option></select></label>
        <label className="filter-field sort-field"><span>Sort</span><select value={sortOrder} onChange={(event) => { setPageIndex(0); setSortOrder(event.target.value as "ascending" | "descending"); }}><option value="ascending">Q number ↑</option><option value="descending">Q number ↓</option></select></label>
      </section>
      {renderQuestionList(visibleQuestions, "No questions match", "Try another search term or clear one of the active filters.")}
    </>
  );

  const renderSearch = () => (
    <>
      <section className="search-page-intro panel">
        <div className="search-page-icon">⌕</div>
        <div className="search-page-copy"><h3>Search the complete study library</h3><p>Results include question titles, full answers, examples, code, follow-up answers, exercise statements, and solutions.</p></div>
        <form className="search-page-form" onSubmit={handleSearchSubmit}><input value={globalSearch} onChange={(event) => { setPageIndex(0); setGlobalSearch(event.target.value); }} placeholder="Try “switchMap”, “hydration”, or “form validation”" aria-label="Search the full study library" /><button className="primary-button" type="submit">Search</button></form>
      </section>
      {normalizedGlobalSearch ? <>
        <div className="content-intro-row search-results-intro"><div><p className="result-count">{globalSearchCount.toLocaleString()} results for <strong>“{globalSearch.trim()}”</strong></p><p className="small-muted">Matching content is searched from the loaded JSON bank and exercise solutions.</p></div><button className="text-button" type="button" onClick={() => setGlobalSearch("")}>Clear search</button></div>
        {globalExerciseResults.length > 0 && <section className="search-exercise-results"><div className="section-heading-inline"><h3>Coding exercises <span>{globalExerciseResults.length}</span></h3><button className="text-button" type="button" onClick={() => navigate("coding")}>Open practice <span>→</span></button></div><div className="search-exercise-grid">{globalExerciseResults.slice(0, 6).map((exercise) => <button type="button" key={exercise.id} className="search-exercise-card" onClick={() => { setOpenExerciseId(exercise.id); setExerciseSearch(""); navigate("coding"); }}><span className="exercise-id">{exercise.id}</span><strong>{exercise.title}</strong><small>{exercise.category} · {exercise.difficulty}</small></button>)}</div></section>}
        <div className="section-heading-inline search-question-heading"><h3>Interview questions <span>{globalQuestionResults.length.toLocaleString()}</span></h3><button className="text-button" type="button" onClick={() => { setQuestionSearch(globalSearch); setCategoryFilter("all"); navigate("all"); }}>Open question filters <span>→</span></button></div>
        {renderQuestionList(visibleQuestions, "No question matches found", "Try a different phrase, operator name, code fragment, or category.")}
      </> : <div className="search-suggestions-grid"><div className="panel"><p className="eyebrow">SEARCH TIPS</p><h3>Look beyond titles</h3><p>Search a code symbol, answer phrase, common mistake, follow-up answer, or exercise solution.</p></div><div className="panel"><p className="eyebrow">POPULAR TOPICS</p><div className="topic-chips">{["switchMap", "OnPush", "signals", "hydration", "debounce", "accessibility"].map((term) => <button type="button" key={term} onClick={() => startSearch(term)}>{term}</button>)}</div></div></div>}
    </>
  );

  const renderCoding = () => (
    <>
      <section className="exercise-summary-bar"><div><strong>{data.exercises.length} complete exercises</strong><span> · {progress.completedExercises.length} marked complete</span></div><span>Solutions include approach, complexity, edge cases, and answered follow-ups.</span></section>
      <section className="filter-panel exercise-filters">
        <div className="filter-search-wrap"><span aria-hidden="true">⌕</span><input value={exerciseSearch} onChange={(event) => setExerciseSearch(event.target.value)} placeholder="Search problem statements and solutions" aria-label="Search coding exercises" /></div>
        <label className="filter-field"><span>Track</span><select value={exerciseCategory} onChange={(event) => setExerciseCategory(event.target.value)}><option value="all">All tracks</option>{[...new Set(data.exercises.map((exercise) => exercise.category))].map((category) => <option key={category}>{category}</option>)}</select></label>
        <label className="filter-field"><span>Difficulty</span><select value={exerciseDifficulty} onChange={(event) => setExerciseDifficulty(event.target.value as DifficultyFilter)}><option value="all">All levels</option>{DIFFICULTIES.map((difficulty) => <option key={difficulty}>{difficulty}</option>)}</select></label>
      </section>
      {exerciseMatches.length ? <div className="exercise-list">{exerciseMatches.map((exercise) => (
        <ExerciseCard key={exercise.id} exercise={exercise} expanded={openExerciseId === exercise.id} completed={completedExerciseSet.has(exercise.id)} onToggle={() => setOpenExerciseId((current) => current === exercise.id ? null : exercise.id)} onComplete={() => toggleExerciseComplete(exercise.id)} onCopy={copyText} />
      ))}</div> : <EmptyState title="No exercises match" description="Try a different term or reset the track and difficulty filters." action={() => { setExerciseSearch(""); setExerciseCategory("all"); setExerciseDifficulty("all"); }} actionLabel="Reset exercise filters" />}
    </>
  );

  const renderPdfLibrary = () => {
    const allPdfs = [...data.library.volumes, ...data.library.categoryPdfs, ...data.library.supplements];
    const normalizedPdfSearch = pdfSearch.trim().toLowerCase();
    const visiblePdfs = allPdfs.filter((pdf) => {
      const typeMatches = pdfKind === "all" || (pdfKind === "supplement" ? !["volume", "category"].includes(pdf.kind) : pdf.kind === pdfKind);
      const text = `${pdf.title} ${pdf.questionRange} ${pdf.categories.join(" ")}`.toLowerCase();
      return typeMatches && (!normalizedPdfSearch || text.includes(normalizedPdfSearch));
    });
    const kindLabel: Record<PdfRecord["kind"], string> = { volume: "Volume", category: "Category guide", exercises: "Exercises", revision: "Quick revision", followups: "Follow-ups", scenarios: "Scenarios" };
    return (
      <>
        <section className="pdf-hero panel">
          <div className="pdf-hero-icon">▣</div><div className="pdf-hero-text"><p className="eyebrow">OFFLINE STUDY COLLECTION</p><h3>One library. Every question.</h3><p>All question PDFs are generated from the same structured data shown on this page. Volume PDFs preserve full answers, code, explanations, follow-ups, and revision points.</p></div>
          <a className="primary-button pdf-bundle-button" href={data.library.completePdfBundleUrl} download="preparation-master-complete-pdf-bundle.zip">Download all PDFs <span>↓</span></a>
        </section>
        <section className="download-strip panel"><div><span className="download-strip-icon">⌘</span><div><strong>Complete source project</strong><small>Website source, JSON data, documentation, and PDFs in one ZIP.</small></div></div><a className="secondary-button" href={data.library.sourceProjectUrl} download="preparation-master-source.zip">Download project ZIP <span>↓</span></a></section>
        <section className="download-data-row" aria-label="Separate data downloads">
          <a href="/downloads/questions.json" download>Questions JSON <span>↓</span></a><a href="/downloads/categories.json" download>Categories JSON <span>↓</span></a><a href="/downloads/exercises.json" download>Exercises JSON <span>↓</span></a><a href="/downloads/question-index.json" download>Question index <span>↓</span></a><a href="/downloads/content-coverage.json" download>Coverage report <span>↓</span></a><a href="/downloads/validation-report.json" download>Validation report <span>↓</span></a><a href="/downloads/README.md" download>README <span>↓</span></a>
        </section>
        <section className="pdf-toolbar"><div className="pdf-tabs" role="tablist" aria-label="PDF collection type">{([["all", "All files"], ["volume", "Volumes"], ["category", "Categories"], ["supplement", "Study guides"]] as const).map(([value, label]) => <button key={value} type="button" className={pdfKind === value ? "active" : ""} onClick={() => setPdfKind(value)}>{label}<span>{value === "all" ? allPdfs.length : value === "volume" ? data.library.volumes.length : value === "category" ? data.library.categoryPdfs.length : data.library.supplements.length}</span></button>)}</div><div className="pdf-filter-search"><span>⌕</span><input value={pdfSearch} onChange={(event) => setPdfSearch(event.target.value)} placeholder="Find a volume or category" aria-label="Filter PDFs" /></div></section>
        <div className="pdf-grid">{visiblePdfs.map((pdf) => (
          <article className={`pdf-card ${selectedPdf?.id === pdf.id ? "pdf-card-selected" : ""}`} key={pdf.id}>
            <div className="pdf-card-top"><span className="pdf-file-icon">PDF</span><span className={`pdf-kind-tag ${pdf.kind}`}>{kindLabel[pdf.kind]}</span></div>
            <h3>{pdf.title.replace("Preparation Master - ", "")}</h3>
            <p className="pdf-coverage">{pdf.kind === "category" ? pdf.categories[0] : pdf.categories.slice(0, 2).join(" · ")}{pdf.categories.length > 2 ? ` +${pdf.categories.length - 2} more` : ""}</p>
            <div className="pdf-meta-grid"><span><small>Range</small><strong>{pdf.questionRange}</strong></span><span><small>Questions</small><strong>{pdf.questionCount ? pdf.questionCount.toLocaleString() : `${pdf.exerciseCount ?? 0} exercises`}</strong></span><span><small>File size</small><strong>{fileSize(pdf.fileSizeBytes)}</strong></span></div>
            <div className="pdf-card-actions"><button className="secondary-button" type="button" onClick={() => { setSelectedPdf(pdf); document.getElementById("pdf-viewer")?.scrollIntoView({ behavior: "smooth", block: "start" }); }}>View PDF</button><a className="download-link" href={pdf.url} download={pdf.filename}>Download <span>↓</span></a></div>
          </article>
        ))}</div>
        {!visiblePdfs.length && <EmptyState title="No PDF files match" description="Try another category or search phrase." action={() => { setPdfKind("all"); setPdfSearch(""); }} actionLabel="Show all files" />}
        {selectedPdf && <section className="pdf-viewer-panel panel" id="pdf-viewer"><div className="pdf-viewer-head"><div><p className="eyebrow">PDF PREVIEW</p><h3>{selectedPdf.title}</h3><p>{selectedPdf.questionRange} · {selectedPdf.questionCount.toLocaleString()} questions · {fileSize(selectedPdf.fileSizeBytes)}</p></div><div className="pdf-viewer-actions"><a className="secondary-button" href={selectedPdf.url} target="_blank" rel="noreferrer">Open in new tab ↗</a><button type="button" className="icon-button" onClick={() => setSelectedPdf(null)} aria-label="Close PDF viewer">×</button></div></div><iframe title={`PDF preview: ${selectedPdf.title}`} src={selectedPdf.url} className="pdf-frame" /></section>}
      </>
    );
  };

  const renderProgress = () => (
    <>
      <section className="progress-summary-grid">
        <div className="panel progress-summary-card"><span className="summary-icon blue-bg">✓</span><div><small>Questions completed</small><strong>{completedCount.toLocaleString()} <em>of {totalQuestions.toLocaleString()}</em></strong><div className="mini-progress"><span style={{ width: `${completionPercent}%` }} /></div></div></div>
        <div className="panel progress-summary-card"><span className="summary-icon amber-bg">↺</span><div><small>Flagged for revision</small><strong>{totalRevision.toLocaleString()} <em>questions</em></strong><p>Use the revision flag on any question card.</p></div></div>
        <div className="panel progress-summary-card"><span className="summary-icon violet-bg">☆</span><div><small>Bookmarked</small><strong>{totalSaved.toLocaleString()} <em>questions</em></strong><p>Saved on this device for quick review.</p></div></div>
      </section>
      <section className="panel tracker-panel"><div className="panel-heading"><div><p className="eyebrow">BY CATEGORY</p><h3>Progress across the library</h3></div><span className="small-muted">{categoryStats.length} categories · {totalQuestions.toLocaleString()} questions</span></div><div className="tracker-category-list">{categoryStats.map((category) => <div className="tracker-category-row" key={category.id}><div className="tracker-category-title"><span className="category-progress-mark">{category.name.slice(0, 1)}</span><div><strong>{category.name}</strong><small>{category.questionRange} · {category.completedCount} complete · {category.remainingCount} remaining</small></div></div><div className="tracker-bar"><span style={{ width: `${category.progressPercent}%` }} /></div><strong className="tracker-percent">{category.progressPercent}%</strong><button type="button" className="text-button" onClick={() => goToCategory(category.id)}>Open</button></div>)}</div></section>
      <section className="progress-lower-grid"><article className="panel"><div className="panel-heading"><div><p className="eyebrow">BY DIFFICULTY</p><h3>Confidence by level</h3></div></div><div className="difficulty-rows">{difficultyStats.map((stat) => <div className="difficulty-row" key={stat.difficulty}><div className="difficulty-label-row"><span className={`difficulty-badge ${stat.difficulty.toLowerCase()}`}>{stat.difficulty}</span><span>{stat.completed} / {stat.total} complete · {stat.remaining} left</span></div><div className="difficulty-track"><span className={stat.difficulty.toLowerCase()} style={{ width: `${stat.percent}%` }} /></div></div>)}</div></article><article className="panel revision-panel"><div className="panel-heading"><div><p className="eyebrow">REVISIT</p><h3>Revision queue</h3></div><span className="count-chip">{totalRevision}</span></div>{progress.revision.length ? <div className="bookmark-preview-list">{progress.revision.slice(0, 8).map((id) => { const question = questionById.get(id); return question ? <button className="bookmark-preview" type="button" key={id} onClick={() => goToQuestion(question)}><span className="bookmark-qid">{id}</span><span>{question.title}</span><span>→</span></button> : null; })}</div> : <EmptyState title="No revision flags yet" description="Flag difficult questions for a focused review session." action={() => navigate("all")} actionLabel="Find a question" />}</article></section>
      <section className="danger-zone panel"><div><h3>Reset local progress</h3><p>This removes your completed questions, bookmarks, revision flags, exercise status, and recent activity from this browser. The published content is not changed.</p></div><button type="button" className="danger-button" onClick={resetProgress}>Clear my progress</button></section>
    </>
  );

  const renderBookmarks = () => {
    const bookmarkedQuestions = data.questions.filter((question) => bookmarkSet.has(question.id));
    return <><section className="content-intro-row"><div><p className="result-count">{bookmarkedQuestions.length.toLocaleString()} saved questions</p><p className="small-muted">Bookmarks are stored locally in this browser.</p></div><button className="text-button" type="button" onClick={() => navigate("all")}>Browse all questions <span>→</span></button></section>{renderQuestionList(bookmarkedQuestions, "No bookmarked questions yet", "Use the bookmark control on any question to save it for another study session.")}</>;
  };

  const renderGroupView = () => (
    <>
      <section className="group-banner panel"><div className="group-banner-mark">{groupForView?.title.slice(0, 1)}</div><div><p className="eyebrow">LEARNING PATH</p><h3>{groupForView?.title}</h3><p>{groupForView?.description}</p></div><div className="group-total"><strong>{groupCategories.reduce((sum, category) => sum + category.count, 0).toLocaleString()}</strong><span>questions</span></div></section>
      {renderCategoryCards(groupCategories, "No category is assigned to this path yet.")}
      {groupCategories.length > 0 && <section className="panel group-question-preview"><div className="panel-heading"><div><p className="eyebrow">START HERE</p><h3>First questions in this path</h3></div></div><div className="recent-list">{data.questions.filter((question) => groupCategories.some((category) => category.id === question.categoryId)).slice(0, 5).map((question) => <button className="recent-row" type="button" key={question.id} onClick={() => goToQuestion(question)}><span className="recent-qid">{question.id}</span><span className="recent-copy"><strong>{question.title}</strong><small>{question.category} · {question.difficulty}</small></span><span className="recent-arrow">↗</span></button>)}</div></section>}
    </>
  );

  let body: ReactNode;
  if (activeView === "dashboard") body = renderDashboard();
  else if (activeView === "all") body = renderAllQuestions();
  else if (activeView === "categories") body = <>{renderCategoryCards(categoryStats)}<section className="coverage-note panel"><span className="coverage-icon">i</span><p>Category allocations are fixed by the content index. The category and difficulty totals add up to the same continuous Q1–Q1685 collection.</p><a href="/downloads/content-coverage.json" download>Download coverage map <span>↓</span></a></section></>;
  else if (activeView === "coding") body = renderCoding();
  else if (activeView === "pdfs") body = renderPdfLibrary();
  else if (activeView === "progress") body = renderProgress();
  else if (activeView === "bookmarks") body = renderBookmarks();
  else if (activeView === "search") body = renderSearch();
  else body = renderGroupView();

  return (
    <div className="app-shell" data-theme={theme}>
      <aside className={`sidebar ${mobileNavOpen ? "sidebar-open" : ""}`} aria-label="Main navigation">
        <div className="brand-lockup"><div className="brand-mark"><span>P</span><i /></div><div><strong>Preparation</strong><b>MASTER</b></div></div>
        <div className="sidebar-caption">FRONTEND INTERVIEW PREP</div>
        <nav className="side-navigation">
          {NAV_SECTIONS.map((section) => <div className="nav-section" key={section.title}><p className="nav-section-title">{section.title}</p>{section.items.map((item) => {
            const count = item.id === "all" ? totalQuestions : item.id === "bookmarks" ? totalSaved : item.id === "progress" ? completionPercent : item.id === "coding" ? data.exercises.length : undefined;
            return <button key={item.id} type="button" className={`nav-item ${activeView === item.id ? "nav-item-active" : ""}`} onClick={() => navigate(item.id)} aria-current={activeView === item.id ? "page" : undefined}><span className={`nav-icon ${item.icon.length > 1 ? "nav-icon-text" : ""}`}>{item.icon}</span><span className="nav-label">{item.label}</span>{count !== undefined && <span className="nav-count">{item.id === "all" ? "1.7k" : count}</span>}</button>;
          })}</div>)}
        </nav>
        <div className="sidebar-bottom"><div className="sidebar-footer"><span className="profile-avatar">PM</span><span><strong>Study workspace</strong><small>Saved on this device</small></span><span className="online-indicator" /></div></div>
      </aside>
      {mobileNavOpen && <button className="sidebar-scrim" type="button" aria-label="Close navigation" onClick={() => setMobileNavOpen(false)} />}

      <div className="main-shell">
        <header className="topbar">
          <button type="button" className="mobile-menu-button" onClick={() => setMobileNavOpen(true)} aria-label="Open navigation">☰</button>
          <div className="breadcrumb"><span>Preparation Master</span><i>/</i><strong>{activeView === "dashboard" ? "Dashboard" : viewMeta.eyebrow.replaceAll("_", " ")}</strong></div>
          <div className="topbar-right">{globalSearchInput}<button type="button" className="theme-toggle-button" onClick={() => setTheme((t) => (t === "dark" ? "light" : "dark"))} aria-label={theme === "dark" ? "Switch to light theme" : "Switch to dark theme"} title={theme === "dark" ? "Switch to light theme" : "Switch to dark theme"}>{theme === "dark" ? "☀ Light" : "🌙 Dark"}</button><button type="button" className="topbar-help" onClick={() => showNotice("Tip: search across answers, code, follow-ups, and exercise solutions.")} aria-label="Search help">?</button></div>
        </header>

        <main className="page-content">
          <div className="page-heading"><div><p className="eyebrow">{viewMeta.eyebrow}</p><h1>{viewMeta.title}</h1><p>{viewMeta.description}</p></div><div className="heading-actions"><span className="content-count-pill"><span className="live-dot" />{totalQuestions.toLocaleString()} questions</span>{activeView !== "dashboard" && activeView !== "pdfs" && <button type="button" className="outline-button" onClick={continueLearning}>Continue <span>→</span></button>}</div></div>
          {body}
          <footer className="app-footer"><span>Preparation Master</span><span>Complete Frontend & Angular Interview Preparation Platform</span><a href="/downloads/README.md" download>Setup guide <span>↗</span></a></footer>
        </main>
      </div>
      {notice && <div className="toast-message" role="status"><span>✓</span>{notice}</div>}
      <nav className="mobile-bottom-nav" aria-label="Mobile navigation">
        <button type="button" className={activeView === "dashboard" ? "active" : ""} onClick={() => navigate("dashboard")}><span>⌂</span><small>Home</small></button>
        <button type="button" className={activeView === "all" ? "active" : ""} onClick={() => navigate("all")}><span>≡</span><small>Study</small></button>
        <button type="button" className={activeView === "coding" ? "active" : ""} onClick={() => navigate("coding")}><span>⌘</span><small>Code</small></button>
        <button type="button" className={activeView === "bookmarks" ? "active" : ""} onClick={() => navigate("bookmarks")}><span>★</span><small>Saved</small></button>
        <button type="button" className={mobileNavOpen ? "active" : ""} onClick={() => setMobileNavOpen(true)}><span>☰</span><small>Topics</small></button>
      </nav>
    </div>
  );
}

interface StatCardProps { icon: string; tone: string; label: string; value: string; footnote: string }
function StatCard({ icon, tone, label, value, footnote }: StatCardProps) {
  return <article className="stat-card"><span className={`stat-icon ${tone}`}>{icon}</span><div className="stat-content"><span>{label}</span><strong>{value}</strong><small>{footnote}</small></div><span className="stat-spark">↗</span></article>;
}

interface EmptyStateProps { title: string; description: string; action?: () => void; actionLabel?: string }
function EmptyState({ title, description, action, actionLabel }: EmptyStateProps) {
  return <div className="empty-state"><span className="empty-state-icon">⌕</span><strong>{title}</strong><p>{description}</p>{action && actionLabel && <button type="button" className="text-button" onClick={action}>{actionLabel} <span>→</span></button>}</div>;
}

interface QuestionCardProps {
  question: Question;
  expanded: boolean;
  completed: boolean;
  bookmarked: boolean;
  revision: boolean;
  canPrevious: boolean;
  canNext: boolean;
  onOpen: () => void;
  onToggleOpen: () => void;
  onComplete: () => void;
  onBookmark: () => void;
  onRevision: () => void;
  onPrevious: () => void;
  onNext: () => void;
  onCopy: (text: string, label: string) => void;
}
function QuestionCard({ question, expanded, completed, bookmarked, revision, canPrevious, canNext, onOpen, onToggleOpen, onComplete, onBookmark, onRevision, onPrevious, onNext, onCopy }: QuestionCardProps) {
  const [detailTab, setDetailTab] = useState<"example" | "traps" | "followups">("example");
  const cleanStory = question.detailedAnswer.replace(/^Story to remember it:\s*\n?/i, "");
  return (
    <article className={`question-card ${expanded ? "question-card-expanded" : ""} ${completed ? "question-card-completed" : ""}`}>
      <div className="question-card-head">
        <div className="question-main-copy"><div className="question-meta-line"><span className="question-id">{question.id}</span><span className="question-category-label">{question.category}</span><span className={`difficulty-badge ${question.difficulty.toLowerCase()}`}>{question.difficulty}</span>{completed && <span className="completed-tag"><span>✓</span> Completed</span>}</div><h3>{question.title}</h3>{!expanded && <p className="question-answer-preview">{question.shortAnswer}</p>}</div>
        <div className="question-actions"><button className={`question-action ${bookmarked ? "action-selected" : ""}`} type="button" onClick={onBookmark} aria-label={bookmarked ? "Remove bookmark" : "Bookmark question"} aria-pressed={bookmarked}><span>{bookmarked ? "★" : "☆"}</span><small>{bookmarked ? "Saved" : "Save"}</small></button><button className={`question-action ${revision ? "action-revision" : ""}`} type="button" onClick={onRevision} aria-label={revision ? "Remove revision flag" : "Flag for revision"} aria-pressed={revision}><span>↺</span><small>{revision ? "Review" : "Revise"}</small></button><button className="question-open-button" type="button" onClick={() => { if (expanded) onToggleOpen(); else onOpen(); }} aria-expanded={expanded}>{expanded ? "Close" : "Study"}<span>{expanded ? "−" : "→"}</span></button></div>
      </div>
      {expanded && <div className="answer-detail">
        <div className="study-hero-grid">
          <div className="study-def-card">
            <span className="study-card-eyebrow def">SAY THIS IN THE INTERVIEW</span>
            <p>{question.shortAnswer}</p>
          </div>
          <div className="study-story-card">
            <span className="study-card-eyebrow story">STORY &amp; HOW TO REMEMBER IT</span>
            <p className="preline-copy">{cleanStory}</p>
          </div>
        </div>

        <div className="study-tabs" role="tablist" aria-label="Question details">
          <button type="button" role="tab" aria-selected={detailTab === "example"} className={`study-tab ${detailTab === "example" ? "active" : ""}`} onClick={() => setDetailTab("example")}>Example &amp; Code</button>
          <button type="button" role="tab" aria-selected={detailTab === "traps"} className={`study-tab ${detailTab === "traps" ? "active" : ""}`} onClick={() => setDetailTab("traps")}>Traps &amp; Mistakes ({question.commonMistakes.length})</button>
          <button type="button" role="tab" aria-selected={detailTab === "followups"} className={`study-tab ${detailTab === "followups" ? "active" : ""}`} onClick={() => setDetailTab("followups")}>Follow-ups ({question.followUps.length})</button>
        </div>

        {detailTab === "example" && (
          <div className="study-tab-panel">
            <div className="answer-callout"><h4>Practical &amp; real-world example</h4><p>{question.practicalExample}</p></div>
            {question.codeExample && <div className="code-section"><div className="code-heading"><div><span className="code-dot" /><span>Example code</span></div><button type="button" onClick={() => onCopy(question.codeExample ?? "", "Code example")}>Copy code</button></div><pre><code>{question.codeExample}</code></pre><div className="code-explanation"><strong>{question.expectedOutput ? "Correct output and execution" : "Code explanation"}</strong><p>{question.expectedOutput ? <><code className="inline-code">{question.expectedOutput}</code><br />{question.executionExplanation}</> : question.codeExplanation}</p>{question.expectedOutput && <span className="concept-tested">Concept tested: {question.conceptTested}</span>}</div></div>}
          </div>
        )}

        {detailTab === "traps" && (
          <div className="study-tab-panel">
            <div className="answer-section mistake-section"><span className="answer-section-icon">!</span><div><h4>Common mistakes to avoid</h4><ul>{question.commonMistakes.map((mistake, index) => <li key={`${question.id}-mistake-${index}`}>{mistake}</li>)}</ul></div></div>
          </div>
        )}

        {detailTab === "followups" && (
          <div className="study-tab-panel">
            <div className="followup-list">{question.followUps.map((followUp, index) => <details key={`${question.id}-followup-${index}`} className="followup-item" open={index === 0}><summary><span>0{index + 1}</span>{followUp.question}</summary><p>{followUp.answer}</p></details>)}</div>
          </div>
        )}

        <div className="revision-points"><strong>Memory chips</strong>{question.quickRevisionPoints.map((point, index) => <span key={`${question.id}-revision-${index}`}>{point}</span>)}</div>
        <div className="answer-footer"><div className="answer-navigation"><button type="button" className="secondary-button" onClick={onPrevious} disabled={!canPrevious}>← Previous</button><button type="button" className="secondary-button" onClick={onNext} disabled={!canNext}>Next →</button></div><div className="answer-actions"><button type="button" className={`revision-toggle ${revision ? "revision-toggle-on" : ""}`} onClick={onRevision}>{revision ? "↺ In review" : "＋ Revise"}</button><button type="button" className={`complete-toggle ${completed ? "complete-toggle-on" : ""}`} onClick={onComplete}>{completed ? "✓ Completed" : "Mark done"}</button></div></div>
      </div>}
    </article>
  );
}

interface ExerciseCardProps { exercise: CodingExercise; expanded: boolean; completed: boolean; onToggle: () => void; onComplete: () => void; onCopy: (text: string, label: string) => void }
function ExerciseCard({ exercise, expanded, completed, onToggle, onComplete, onCopy }: ExerciseCardProps) {
  return <article className={`exercise-card ${expanded ? "exercise-card-expanded" : ""}`}><div className="exercise-card-summary"><div className="exercise-id-block">{exercise.id}</div><div className="exercise-summary-copy"><div className="question-meta-line"><span className="question-category-label">{exercise.category}</span><span className={`difficulty-badge ${exercise.difficulty.toLowerCase()}`}>{exercise.difficulty}</span>{completed && <span className="completed-tag"><span>✓</span> Complete</span>}</div><h3>{exercise.title}</h3><p>{exercise.problem}</p></div><div className="exercise-summary-actions"><button type="button" className="question-open-button" onClick={onToggle} aria-expanded={expanded}>{expanded ? "Close solution" : "View solution"}<span>{expanded ? "−" : "↗"}</span></button></div></div>
    {expanded && <div className="exercise-detail"><div className="exercise-input-grid"><div><small>Input example</small><code>{exercise.inputExample}</code></div><div><small>Expected output</small><code>{exercise.expectedOutput}</code></div></div><div className="answer-callout"><h4>Constraints & assumptions</h4><p>{exercise.assumptions}</p></div><div className="exercise-approach"><h4>Step-by-step approach</h4><ol>{exercise.approach.map((step, index) => <li key={`${exercise.id}-step-${index}`}>{step}</li>)}</ol></div><div className="code-section exercise-solution"><div className="code-heading"><div><span className="code-dot" /><span>Complete solution</span></div><button type="button" onClick={() => onCopy(exercise.solution, "Solution")}>Copy solution</button></div><pre><code>{exercise.solution}</code></pre><div className="code-explanation"><strong>Explanation</strong><p>{exercise.explanation}</p></div></div><div className="exercise-detail-grid"><div className="answer-callout"><h4>Alternative</h4><p>{exercise.alternative}</p></div><div className="answer-callout"><h4>Complexity</h4><p>{exercise.complexity}</p></div></div><div className="answer-section"><span className="answer-section-icon">!</span><div><h4>Edge cases</h4><ul>{exercise.edgeCases.map((edge, index) => <li key={`${exercise.id}-edge-${index}`}>{edge}</li>)}</ul></div></div><div className="followup-section"><div className="followup-heading"><span className="answer-section-icon">↳</span><div><h4>Interviewer follow-ups & answers</h4></div></div><div className="followup-list">{exercise.followUps.map((followUp, index) => <details className="followup-item" key={`${exercise.id}-follow-${index}`}><summary><span>0{index + 1}</span>{followUp.question}</summary><p>{followUp.answer}</p></details>)}</div></div><div className="answer-footer exercise-footer"><span className="small-muted">{exercise.id} · {exercise.difficulty}</span><button type="button" className={`complete-toggle ${completed ? "complete-toggle-on" : ""}`} onClick={onComplete}>{completed ? "✓ Exercise complete" : "Mark exercise complete"}</button></div></div>}
  </article>;
}

export default PreparationMaster;
