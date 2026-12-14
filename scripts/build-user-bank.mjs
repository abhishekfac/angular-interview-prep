import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { SECTIONS_PART_1 } from "./user-question-bank-part1.mjs";
import { SECTIONS_PART_2 } from "./user-question-bank-part2.mjs";
import { buildQuestionEntry } from "./answer-engine.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const DATA_DIR = path.join(ROOT, "public", "data");
const DOWNLOAD_DIR = path.join(ROOT, "public", "downloads");

const ALL_SECTIONS = [...SECTIONS_PART_1, ...SECTIONS_PART_2];

const questions = [];
const categories = [];
let nextNumber = 1;

for (const section of ALL_SECTIONS) {
  const startNumber = nextNumber;
  const sectionQuestions = [];
  const difficultyCounts = { Beginner: 0, Intermediate: 0, Advanced: 0 };

  for (const [difficulty, titles] of section.buckets) {
    for (const title of titles) {
      const built = buildQuestionEntry(
        { title, section: section.name, group: section.group, difficulty },
        nextNumber - 1
      );
      const q = {
        id: `Q${nextNumber}`,
        number: nextNumber,
        title,
        categoryId: section.id,
        category: section.name,
        group: section.group,
        difficulty,
        interviewRelevance: "",
        shortAnswer: built.shortAnswer,
        detailedAnswer: built.detailedAnswer,
        practicalExample: built.practicalExample,
        codeExample: built.codeExample,
        codeExplanation: built.codeExplanation ?? "",
        expectedOutput: null,
        executionExplanation: null,
        conceptTested: section.name,
        commonMistakes: built.commonMistakes,
        followUps: built.followUps,
        realWorldScenario: built.practicalExample,
        quickRevisionPoints: built.quickRevisionPoints,
      };
      questions.push(q);
      sectionQuestions.push(q);
      difficultyCounts[difficulty] = (difficultyCounts[difficulty] || 0) + 1;
      nextNumber += 1;
    }
  }

  categories.push({
    id: section.id,
    name: section.name,
    group: section.group,
    description: section.description,
    count: sectionQuestions.length,
    completedCount: 0,
    remainingCount: sectionQuestions.length,
    progressPercent: 0,
    startNumber,
    endNumber: nextNumber - 1,
    questionRange: `Q${startNumber}-Q${nextNumber - 1}`,
    difficultyCounts,
    topics: section.buckets.map(([d, list]) => `${d} (${list.length})`),
    coverage: section.description,
  });
}

const questionIndex = questions.map(({ id, number, title, categoryId, category, group, difficulty }) => ({
  id,
  number,
  title,
  categoryId,
  category,
  group,
  difficulty,
}));

const difficultyDistribution = {
  Beginner: questions.filter((q) => q.difficulty === "Beginner").length,
  Intermediate: questions.filter((q) => q.difficulty === "Intermediate").length,
  Advanced: questions.filter((q) => q.difficulty === "Advanced").length,
};

const metadata = {
  title: "Preparation Master — Ultimate Angular & Frontend Interview Bank",
  totalQuestions: questions.length,
  totalCategories: categories.length,
  difficultyDistribution,
  generatedAt: new Date().toISOString(),
};

const libraryPath = path.join(DATA_DIR, "library.json");
const library = JSON.parse(fs.readFileSync(libraryPath, "utf8"));
library.totalQuestions = questions.length;
library.totalCategories = categories.length;

for (const dir of [DATA_DIR, DOWNLOAD_DIR]) {
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, "questions.json"), JSON.stringify(questions, null, 2));
  fs.writeFileSync(path.join(dir, "categories.json"), JSON.stringify(categories, null, 2));
  fs.writeFileSync(path.join(dir, "question-index.json"), JSON.stringify(questionIndex, null, 2));
  fs.writeFileSync(path.join(dir, "metadata.json"), JSON.stringify(metadata, null, 2));
}
fs.writeFileSync(libraryPath, JSON.stringify(library, null, 2));

console.log(JSON.stringify({
  sections: categories.length,
  totalQuestions: questions.length,
  difficultyDistribution,
  withCode: questions.filter((q) => q.codeExample).length,
  withoutCode: questions.filter((q) => !q.codeExample).length,
}, null, 2));
