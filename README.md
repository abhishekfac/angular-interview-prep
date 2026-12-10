# Preparation Master

Complete Frontend & Angular Interview Preparation Platform. The project contains a searchable, filterable question library, answer detail views, persistent bookmarks and progress, practice exercises, PDF volumes, and coverage/validation data.

## Run locally

1. Install Node.js 20 or newer.
2. Run `npm install` in the project root.
3. Run `npm run dev` and open http://localhost:3000.
4. Production validation: `npm run build`.

The interview library is available as static JSON in `public/data`; question browsing does not require a paid API or a database. The starter's health endpoint may use the configured PostgreSQL connection.

## Regenerate the study library

Run `node scripts/generate-library.mjs`. The script builds the question JSON, category and exercise data, index and coverage reports, PDFs, and ZIP archives from `scripts/content-catalog.mjs` and `scripts/exercise-catalog.mjs`. It checks continuous Q1-Q1685 numbering, uniqueness, populated answers, follow-up answers, exercises, volume ranges, and generated PDF signatures before completing.

## Data files

- `public/data/questions.json`: 1,685 full structured question records.
- `public/data/categories.json`: exact category allocation, ranges, and difficulty counts.
- `public/data/exercises.json`: complete exercise statements, solutions, explanations, complexity, edge cases, and answered follow-ups.
- `public/data/question-index.json`: searchable question index.
- `public/data/content-coverage.json` and `validation-report.json`: coverage and automated checks.
- `public/data/library.json`: PDF manifest used by the PDF Library tab.

## PDF library and downloads

PDF volumes split the continuous question range into sets of at most 100 and preserve the full structured question content. Category PDFs and separate exercise, revision, follow-up, and scenario PDFs are generated from the same JSON source. Direct files are under `public/pdfs`; the site exposes them in its PDF Library tab.

Project ZIP and individual JSON downloads are published under `public/downloads`. No API keys or environment secrets are included in the source ZIP.

## User data

Bookmarks, completion, revision flags, and last-viewed question are stored in browser localStorage. This is local device progress and is intentionally separate from the question-bank content count.
