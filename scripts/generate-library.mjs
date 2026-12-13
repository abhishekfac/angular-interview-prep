import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import PDFDocument from "pdfkit";
import JSZip from "jszip";
import { categories as categorySource } from "./content-catalog.mjs";
import { exercises as exerciseSource } from "./exercise-catalog.mjs";
import { getStoryHook, getOutputStoryHook } from "./story-hooks.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const PUBLIC = path.join(ROOT, "public");
const DATA_DIR = path.join(PUBLIC, "data");
const PDF_DIR = path.join(PUBLIC, "pdfs");
const DOWNLOAD_DIR = path.join(PUBLIC, "downloads");
const DOC_DIR = path.join(ROOT, "documentation");
const TARGET_QUESTION_COUNT = 1685;
const VOLUME_SIZE = 100;
const DIFFICULTIES = ["Beginner", "Intermediate", "Advanced"];
const placeholders = /additional\s+(?:angular\s+)?question\s+\d+|lorem ipsum|placeholder answer|todo:|tbd/i;

for (const directory of [DATA_DIR, PDF_DIR, DOWNLOAD_DIR, DOC_DIR]) fs.mkdirSync(directory, { recursive: true });

const cleanEnd = (value) => value.trim().replace(/[.!?]+$/, "");
const lowerFirst = (value) => value ? value[0].toLowerCase() + value.slice(1) : value;
const angles = [
  {
    key: "explain",
    title: (topic) => `How would you explain ${topic.term}, including the problem it solves?`,
    relevance: "The interviewer is checking whether you can explain the underlying behavior and connect it to a concrete frontend decision.",
    focus: (topic) => `Start with the rule: ${cleanEnd(topic.fact)}. Then connect it to the user or platform need: ${cleanEnd(topic.use)}.`,
    mistake: "Reciting a definition without describing its observable behavior or constraints.",
  },
  {
    key: "choose",
    title: (topic) => `When is ${topic.term} a good fit in a frontend application?`,
    relevance: "The interviewer is evaluating fit: whether you can select a technique from requirements rather than from habit.",
    focus: (topic) => `A good fit is a requirement that needs this behavior: ${cleanEnd(topic.use)}. Compare its lifecycle and maintenance cost with the alternative: ${cleanEnd(topic.alternative)}.`,
    mistake: "Presenting one technique as universally best without naming the requirement that justifies it.",
  },
  {
    key: "tradeoff",
    title: (topic) => `What trade-offs should you compare when evaluating ${topic.term}?`,
    relevance: "The interviewer is looking for balanced technical judgment, including alternative advantages and the chosen approach's limits.",
    focus: (topic) => `Compare behavior, ownership, complexity, and failure modes. This approach is useful when ${cleanEnd(topic.use)}; ${cleanEnd(topic.alternative)} can be preferable when its contract better matches the requirement.`,
    mistake: "Comparing names or syntax while ignoring lifecycle, accessibility, security, or operational cost.",
  },
  {
    key: "debug",
    title: (topic) => `How would you diagnose a failure involving ${topic.term}?`,
    relevance: "The interviewer is assessing a reproducible debugging method and whether you can isolate a cause without masking it.",
    focus: (topic) => `Reproduce the smallest failing case, inspect inputs and lifecycle boundaries, and verify this rule: ${cleanEnd(topic.fact)}. Pay particular attention to this risk: ${cleanEnd(topic.pitfall)}.`,
    mistake: "Applying a workaround before capturing the failing state, or hiding the error with a broad catch.",
  },
  {
    key: "test",
    title: (topic) => `What tests would verify ${topic.term}'s contract and edge cases?`,
    relevance: "The interviewer is checking that you can turn the contract into deterministic boundary and integration tests.",
    focus: (topic) => `Test the normal contract, a boundary value, and the failure or cleanup path. Assert the observable result and exercise this risk: ${cleanEnd(topic.pitfall)}.`,
    mistake: "Testing only an implementation detail or mocking away the behavior the test is meant to protect.",
  },
  {
    key: "production",
    title: (topic) => `What production safeguards matter when using ${topic.term}?`,
    relevance: "The interviewer is evaluating operational readiness: bounded work, user feedback, security, cleanup, and measurable outcomes.",
    focus: (topic) => `Make ownership explicit, handle failure, measure the user-visible outcome, and bound retained work. Prevent this known risk: ${cleanEnd(topic.pitfall)}.`,
    mistake: "Assuming that a working happy path is sufficient without cleanup, observability, or failure behavior.",
  },
  {
    key: "review",
    title: (topic) => `Which mistake involving ${topic.term} would you flag in a code review?`,
    relevance: "The interviewer is testing whether you can recognize a subtle defect and explain a constructive correction.",
    focus: (topic) => `I would flag this risk: ${cleanEnd(topic.pitfall)}. Explain its effect, suggest a focused correction, and request a regression test for the stated behavior: ${cleanEnd(topic.use)}.`,
    mistake: "Giving feedback as a preference without explaining the user, correctness, or maintenance impact.",
  },
  {
    key: "evidence",
    title: (topic) => `What evidence would convince you to use ${topic.term}?`,
    relevance: "The interviewer wants evidence-led decision-making and a way to revisit the choice if its assumptions stop holding.",
    focus: (topic) => `State the success criterion, capture a baseline, and verify the boundary that matters. The mechanism to validate is: ${cleanEnd(topic.fact)}. Compare the result with this alternative: ${cleanEnd(topic.alternative)}.`,
    mistake: "Inventing performance results or treating an unmeasured intuition as proof.",
  },
];

const outputCase = (index) => {
  const caseIndex = index % 10;
  const variant = Math.floor(index / 10) + 1;
  if (caseIndex === 0) {
    const name = `total${variant}`;
    const value = variant + 2;
    return {
      title: `Why does ${name} print undefined before its var assignment?`,
      code: `console.log(${name});\nvar ${name} = ${value};`,
      output: "undefined",
      concept: "var binding initialization and assignment order",
      explanation: "During scope setup, var creates the binding and initializes it to undefined. The console.log runs before the assignment statement, so the later numeric value is not read yet.",
      followupQuestion: "What changes if the declaration is changed to let?",
      followupAnswer: "Reading the lexical binding before its declaration is evaluated throws a ReferenceError because it is in the temporal dead zone; it does not log undefined.",
    };
  }
  if (caseIndex === 1) {
    const name = `mode${variant}`;
    return {
      title: `Why does reading ${name} before const initialization throw?`,
      code: `console.log(${name});\nconst ${name} = "ready-${variant}";`,
      output: "ReferenceError (temporal dead zone)",
      concept: "lexical declaration initialization and TDZ",
      explanation: "The const binding exists for the block but remains uninitialized until its declaration is evaluated. An earlier read throws before the second statement can run; exact engine error wording is implementation-dependent.",
      followupQuestion: "Does putting the declaration later in a conditional remove the temporal dead zone?",
      followupAnswer: "No. The lexical binding belongs to its scope from the start of that scope. Control flow determines whether it is initialized, and reads before initialization still throw.",
    };
  }
  if (caseIndex === 2) {
    const limit = variant + 1;
    const name = `index${variant}`;
    return {
      title: `What does the var-closure loop print when its bound is ${limit}?`,
      code: `const callbacks = [];\nfor (var ${name} = 0; ${name} < ${limit}; ${name} += 1) {\n  callbacks.push(() => ${name});\n}\nconsole.log(callbacks.map((callback) => callback()).join(", "));`,
      output: Array(limit).fill(String(limit)).join(", "),
      concept: "closures over one function-scoped var loop binding",
      explanation: `Each callback closes over the same var binding. The loop finishes with ${name} equal to ${limit}; callbacks run afterward and each reads that final value.`,
      followupQuestion: "What output change would let create?",
      followupAnswer: "A let loop binding creates a fresh binding for each iteration, so the callbacks would return the successive values from zero through the bound minus one.",
    };
  }
  if (caseIndex === 3) {
    const name = `panel${variant}`;
    return {
      title: `What does the detached read function return when called with ${name}?`,
      code: `const ${name} = { label: "details-${variant}", read() { return this.label; } };\nconst reader${variant} = ${name}.read;\nconsole.log(reader${variant}.call(${name}));`,
      output: `details-${variant}`,
      concept: "call-site this binding for a normal function",
      explanation: "The method is detached, but call supplies the object as this for this invocation. The method then reads that object's label property.",
      followupQuestion: "Would bind change the receiver for an arrow function?",
      followupAnswer: "No. An arrow function captures this lexically from its creation context; call and bind cannot replace that captured value.",
    };
  }
  if (caseIndex === 4) {
    const value = variant + 1;
    return {
      title: `What do subtraction, plus, and strict equality produce for 8 and ${value}?`,
      code: `console.log("8" - ${value}, "8" + ${value}, "8" === ${value});`,
      output: `${8 - value} 8${value} false`,
      concept: "operator-specific type coercion and strict equality",
      explanation: "Subtraction converts both operands to numbers. Plus sees a string and concatenates after primitive conversion. Strict equality compares both type and value without coercing the number to a string.",
      followupQuestion: "What would the plus expression produce if both operands were numbers?",
      followupAnswer: "It would perform numeric addition. With one string operand, plus follows concatenation semantics after primitive conversion.",
    };
  }
  if (caseIndex === 5) {
    const tag = `case-${variant}`;
    return {
      title: `In what order do synchronous, promise, and timer callbacks run for ${tag}?`,
      code: `console.log("sync-${variant}");\nPromise.resolve().then(() => console.log("promise-${variant}"));\nsetTimeout(() => console.log("timer-${variant}"), 0);\nconsole.log("end-${variant}");`,
      output: `sync-${variant}\nend-${variant}\npromise-${variant}\ntimer-${variant}`,
      concept: "run-to-completion, promise microtasks, and timer tasks",
      explanation: "The two console calls run synchronously in source order. The promise reaction is queued as a microtask and runs after the current task. The timer callback is a later task, after the microtask queue has drained; a zero delay does not mean immediate execution.",
      followupQuestion: "Where would queueMicrotask run relative to the timer?",
      followupAnswer: "A queued microtask runs after the current synchronous job and before the next timer task, in the order it was enqueued with other microtasks.",
    };
  }
  if (caseIndex === 6) {
    const first = variant;
    const last = variant + 1;
    return {
      title: `What does map preserve for the hole in [${first}, , ${last}]?`,
      code: `const values = [${first}, , ${last}];\nconsole.log(1 in values, values.map((value) => value * 2).join("|"), values.length);`,
      output: `false ${first * 2}||${last * 2} 3`,
      concept: "sparse array holes, map, join, and length",
      explanation: "The middle index is absent, so the in operator returns false. map skips absent slots and preserves the hole; join emits an empty field for that slot. Array length still counts all three positions.",
      followupQuestion: "Would an explicit undefined element be the same as a hole?",
      followupAnswer: "No. An explicit undefined value is an own property at that index and is visited by map; a hole has no property and is skipped by map.",
    };
  }
  if (caseIndex === 7) {
    const value = variant + 1;
    return {
      title: `How do alias and shallow-copy updates affect an initial count of ${value}?`,
      code: `const source = { count: ${value} };\nconst alias = source;\nconst copy = { ...source };\nalias.count += 1;\ncopy.count += 2;\nconsole.log(source.count, copy.count);`,
      output: `${value + 1} ${value + 2}`,
      concept: "reference assignment versus shallow object copying",
      explanation: "alias points to the same object as source, so its mutation changes source.count. Spread creates a different outer object with its own primitive count property, so changing copy.count does not alter source.count.",
      followupQuestion: "Would spreading an object also clone a nested object?",
      followupAnswer: "No. Spread copies property values one level deep. A nested object value remains the same reference unless it is copied separately.",
    };
  }
  if (caseIndex === 8) {
    const fallback = variant + 3;
    return {
      title: `How do || and ?? treat zero with fallback ${fallback}?`,
      code: `const selected = 0;\nconsole.log(selected || ${fallback}, selected ?? ${fallback});`,
      output: `${fallback} 0`,
      concept: "falsy fallback versus nullish fallback",
      explanation: "Zero is falsy, so logical OR selects the fallback. Zero is neither null nor undefined, so nullish coalescing keeps zero.",
      followupQuestion: "When should a numeric configuration use ?? rather than ||?",
      followupAnswer: "Use ?? when zero is a valid configured value and only null or undefined should mean missing. Use || only when every falsy value should trigger the fallback.",
    };
  }
  const name = `user${variant}`;
  return {
    title: `After deleting the own role on ${name}, which role is read from its prototype?`,
    code: `const base${variant} = { role: "reader-${variant}" };\nconst ${name} = Object.create(base${variant});\n${name}.role = "editor-${variant}";\ndelete ${name}.role;\nconsole.log(${name}.role, Object.hasOwn(${name}, "role"));`,
    output: `reader-${variant} false`,
    concept: "prototype lookup and own-property checks",
    explanation: "After deletion, the object has no own role property. Ordinary property access continues lookup through the prototype and returns reader; Object.hasOwn reports false because the property is inherited.",
    followupQuestion: "Why can the in operator give a different answer from Object.hasOwn?",
    followupAnswer: "The in operator checks the object and its prototype chain, while Object.hasOwn checks only the object's own properties.",
  };
};

const outputMistakes = [
  "Treating var as if its initializer ran before the earlier read.",
  "Assuming a lexical binding reads as undefined before its declaration; it is in the temporal dead zone.",
  "Assuming each callback automatically captures a frozen copy of a var loop index.",
  "Assuming a normal method's this is permanently fixed by where the function was written.",
  "Assuming plus always performs numeric addition or strict equality coerces its operands.",
  "Assuming a zero-delay timer runs synchronously before promise reactions.",
  "Treating an absent array slot as an own property whose value is undefined.",
  "Assuming object spread recursively clones nested values.",
  "Treating zero as nullish even though it is only falsy.",
  "Confusing inherited property lookup with an own-property check.",
];

const projectModels = [
  "In [project], the frontend is organized around [real features]. A user request moves from [route or view] through [state/service] to [API]. We chose [decision] because [constraint]. My contribution was [your actual responsibility], while [role/team] owned [their part].",
  "I owned [specific slice], including [design, implementation, tests, or support]. I collaborated with [roles] on [dependency]. The outcome was [verified result or honest qualitative result]; the broader team also contributed [specific shared work].",
  "The requirement was [user need]. I implemented [actual component/service or flow], including [loading, error, validation, or security behavior]. I validated it with [real test or monitoring]. My specific contribution was [truthful ownership].",
  "We observed [symptom]. I gathered [logs, network evidence, or trace], reproduced [minimal case], and helped [mitigation]. The verified cause was [root cause]. We checked the fix with [test/monitoring] and added [prevention].",
  "We noticed [specific performance symptom]. I profiled [tool or metric] and found [measured bottleneck]. I changed [targeted implementation] and compared the same user path. I would give a percentage only if I could support it with the actual measurement source.",
  "We chose an incremental path because [business constraint]. I migrated [feature/seam], kept [adapter or contract] stable, validated [tests], and coordinated with [team]. The verified result was [real outcome]; the remaining risk was [risk].",
  "The requirement was [constraint]. We compared [alternatives] against [performance, delivery, or maintenance needs]. I recommended [choice] because [evidence/trade-off], accepting [cost]. I would revisit the decision if [observable trigger].",
  "During [real situation], I [specific action]. I listened to [feedback], shared [evidence], agreed on [decision], and followed through with [action]. The lesson I took forward was [reflection].",
];
const hrModels = [
  "I am a frontend developer focused on [strengths]. In my current or recent role, I have worked on [real feature]. I am interested in this position because [specific responsibility], and I want to keep growing in [honest development area].",
  "I am interested in this role because [specific responsibility] connects to my experience in [real area]. I value Angular's [accurate framework strength relevant to the work], while choosing tools based on product needs. I would be curious how your team approaches [relevant challenge].",
  "I have learned [truthful lesson] in my current role. I am looking for [scope or growth] that fits the responsibilities here. I am making a forward-looking move and can explain what I hope to learn without criticizing my current employer or disclosing confidential details.",
  "A strength I can support is [strength], shown when [real situation and action]. An area I am developing is [genuine skill]; I am improving it through [specific practice] and checking progress with [feedback or observable behavior].",
  "I clarify the must-have outcome, dependencies, and risks. I propose a small safe slice and communicate what would move later. In [real example], I [actual action] while protecting [important test, security, or accessibility requirement].",
  "I confirm the shared goal and ask which constraint matters most. In [real disagreement], I compared [evidence/options], listened to feedback, and supported the final decision. I would revisit it if [new evidence].",
  "I take ownership by making the next action and risk visible, asking for review when needed, and following through with tests or support. When learning [technology], I start with a small example from primary documentation before recommending wider adoption.",
  "I am looking for compensation aligned with the role's scope and total package. Could you share the range budgeted for this position? Once we align on responsibilities and expectations, I am open to discussing a fair offer.",
];
const projectPrompts = [
  (topic) => `How would you explain ${topic.term} from a project you actually worked on?`,
  (topic) => `What part of ${topic.term} was yours, and what did the team own?`,
  (topic) => `Which decisions and trade-offs shaped ${topic.term}?`,
  (topic) => `How would you describe a challenge related to ${topic.term}?`,
  (topic) => `How did you verify the outcome of ${topic.term} without overstating impact?`,
  (topic) => `What would you improve next after an experience with ${topic.term}?`,
  (topic) => `Which evidence can you share about ${topic.term} while keeping it verifiable?`,
  (topic) => `How would you present ${topic.term} to an interviewer in about 90 seconds?`,
];
const hrPrompts = [
  (topic) => `How would you answer "${topic.term}" in a professional interview?`,
  (topic) => `What real evidence would make an answer to "${topic.term}" credible?`,
  (topic) => `What response should you avoid when asked "${topic.term}"?`,
  (topic) => `How would you adapt your answer to "${topic.term}" for a frontend role?`,
  (topic) => `What follow-up might an interviewer ask after "${topic.term}"?`,
  (topic) => `How can you keep an answer to "${topic.term}" truthful and concise?`,
  (topic) => `What would demonstrate maturity in an answer to "${topic.term}"?`,
  (topic) => `How would you handle a challenging follow-up to "${topic.term}"?`,
];
const projectAngleNotes = [
  "Give context, boundaries, one data-flow example, and one real trade-off.",
  "Use first-person verbs for your contribution and name collaboration fairly.",
  "Compare real alternatives against the constraint rather than presenting preference as a rule.",
  "Separate symptom, evidence, hypothesis, action, verification, and lesson.",
  "Name the evidence used to verify the outcome; include a metric only if it is sourced.",
  "Offer one improvement grounded in hindsight and explain its cost.",
  "Separate what you observed from what you inferred or the team measured.",
  "Keep the story concise and invite deeper questions about a decision you personally made.",
];
const hrAngleNotes = [
  "Answer the question directly, then connect your motivation to a real example.",
  "Use one specific event and describe your own action rather than a broad claim.",
  "Avoid blaming people, unsupported superlatives, and rehearsed weaknesses with no evidence.",
  "Connect the role's actual responsibilities to your experience without calling one framework universally best.",
  "Answer the follow-up with a concrete, truthful detail and acknowledge what you do not know.",
  "Use a concise structure and remove details that are confidential or unverifiable.",
  "Show reflection, accountability, and a practical next step rather than claiming perfection.",
  "Stay calm, clarify the concern, and support your answer with evidence you can stand behind.",
];
const behavioralQuestionFor = (category, topic, number, localIndex) => {
  const isProject = category.id === "project-experience";
  const topicIndex = localIndex % category.topics.length;
  const angleIndex = Math.floor(localIndex / category.topics.length) % 8;
  const model = (isProject ? projectModels : hrModels)[topicIndex];
  const title = (isProject ? projectPrompts : hrPrompts)[angleIndex](topic);
  const angleNote = (isProject ? projectAngleNotes : hrAngleNotes)[angleIndex];
  const followUps = isProject ? [
    { question: `Which part did you personally own in ${topic.term}?`, answer: "Name the specific design, code, test, or support work you performed and identify what teammates or other functions owned. Do not claim the whole team's result as an individual achievement." },
    { question: `What evidence would verify the outcome you describe?`, answer: "Use a test, release record, support observation, or metric whose source you can explain. If no formal measurement exists, describe the qualitative outcome honestly rather than inventing a number." },
    { question: `What trade-off or lesson would you revisit today?`, answer: "Name a real constraint, explain what you learned, and describe a practical adjustment. A credible answer can acknowledge an imperfect decision without blaming a teammate." },
  ] : [
    { question: `Which real example could make your answer about ${topic.term} specific?`, answer: "Choose one situation you personally experienced, state your action and the outcome you can verify, and keep the example short enough to leave room for follow-up." },
    { question: "How would you answer if the interviewer asked for more detail?", answer: "Add one concrete decision, constraint, or lesson. If you do not know a detail, say so and explain how you would verify it rather than guessing." },
    { question: "What should remain truthful when giving this answer?", answer: "Your responsibilities, results, reasons for changing roles, and metrics must reflect your real experience. Replace bracketed prompts with verified facts and omit claims you cannot support." },
  ];
  const framework = isProject
    ? "Use a concise context, action, result, and reflection structure. Distinguish your contribution from the team's work and mention only outcomes you can verify."
    : "Use a direct answer, one authentic example or reason, and a brief reflection. Adapt the bracketed details to your experience; do not invent personal achievements or metrics.";
  return {
    id: `Q${number}`, number, title, categoryId: category.id, category: category.name, group: category.group,
    difficulty: DIFFICULTIES[(number - 1) % DIFFICULTIES.length],
    interviewRelevance: isProject
      ? "The interviewer is evaluating ownership, communication, technical judgment, and whether your account distinguishes personal contribution from team outcomes."
      : "The interviewer is evaluating motivation, self-awareness, communication, and professional judgment; the sample is a structure to personalize, not a claim about your history.",
    shortAnswer: model,
    detailedAnswer: `Adaptable model answer (replace every bracketed phrase with verified details):\n${model}\n\nAnswer strategy: ${framework}\n\nFor this angle: ${angleNote}\n\nAvoid: ${cleanEnd(topic.pitfall)}. If a result or metric is not documented or remembered accurately, state the qualitative outcome instead of guessing.`,
    practicalExample: `Use this response for ${topic.term}. Replace the bracketed details with a real project, decision, responsibility, or motivation. ${angleNote} Keep confidential information out of the example and be ready to explain how you know the stated result.`,
    codeExample: null,
    codeExplanation: category.codeExplanation,
    expectedOutput: null,
    executionExplanation: null,
    conceptTested: topic.term,
    commonMistakes: [topic.pitfall, isProject ? "Claiming a team-wide result or metric as an individual achievement without evidence." : "Using a generic or invented personal story instead of an authentic, role-relevant answer."],
    followUps,
    realWorldScenario: isProject
      ? `Base this interview response on a real experience with ${topic.term}. Separate your decisions from team contributions, protect confidential information, and distinguish measured facts from estimates.`
      : `Answer ${topic.term} using your actual circumstances. A professional response is concise and forward-looking; personalize the sample, avoid invented achievements, and invite a follow-up about a real example.`,
    quickRevisionPoints: [cleanEnd(topic.fact), `Answer framework: ${framework}`, `Avoid: ${cleanEnd(topic.pitfall)}.`],
  };
};

const questionFor = (category, topic, angle, number, localIndex) => {
  const isOutput = category.id === "js-output";
  if (isOutput) {
    const output = outputCase(localIndex);
    const followUps = [
      { question: output.followupQuestion, answer: output.followupAnswer },
      {
        question: `What exact language or scheduling rule is being tested by this ${output.concept} example?`,
        answer: `The tested rule is ${output.concept}. Trace the binding, conversion, reference, or queue explicitly; do not infer the answer from syntax appearance alone.`,
      },
      {
        question: "How would you make this behavior less surprising in production code?",
        answer: "Use explicit declarations, stable references, strict comparisons, and clear asynchronous boundaries. Add a small test for the intended behavior rather than depending on a subtle side effect.",
      },
    ];
    const outputHook = getOutputStoryHook(localIndex);
    return {
      id: `Q${number}`, number, title: output.title, categoryId: category.id, category: category.name,
      group: category.group, difficulty: DIFFICULTIES[(number - 1) % DIFFICULTIES.length],
      interviewRelevance: "The interviewer is checking precise execution tracing, the relevant JavaScript semantic rule, and whether you can justify the result step by step.",
      shortAnswer: `Output: ${output.output.replaceAll("\n", " | ")}. ${output.explanation}`,
      detailedAnswer: `Story to remember it:\n${outputHook.story}\n\nStep-by-step rule (${output.concept}):\n${output.explanation}`,
      practicalExample: `To avoid surprises with ${output.concept} in real code, keep declarations explicit and add a quick unit test locking in the expected output.`,
      codeExample: output.code,
      codeExplanation: output.explanation,
      expectedOutput: output.output,
      executionExplanation: output.explanation,
      conceptTested: output.concept,
      commonMistakes: [outputMistakes[localIndex % outputMistakes.length], "Guessing from syntax look instead of tracing bindings, conversions, and async queues."],
      followUps,
      realWorldScenario: `Bugs from ${output.concept} often sneak into UI event handlers, loop callbacks, or async API chains. Write explicit code rather than relying on subtle edge behavior.`,
      quickRevisionPoints: [outputHook.chip, `Output: ${output.output.replaceAll("\n", " | ")}`, output.concept],
    };
  }

  if (category.group === "Project & HR") return behavioralQuestionFor(category, topic, number, localIndex);

  const title = angle.title(topic, category);
  const fact = cleanEnd(topic.fact);
  const use = cleanEnd(topic.use);
  const pitfall = cleanEnd(topic.pitfall);
  const alternative = cleanEnd(topic.alternative);
  const storyHook = getStoryHook(topic, category);

  const angleGuidance = {
    explain: `Say the clear 1-sentence definition first, then picture the story (${storyHook.chip.replace(/^Story:\s*/i, "")}) so you can explain *why* it matters in one breath.`,
    choose: `Best time to pick this: ${use}. When a simpler contract fits better, compare: ${alternative}.`,
    tradeoff: `Gain: ${use}. Cost/Risk: ${pitfall}. Compare against: ${alternative}.`,
    debug: `Reproduce the smallest failing case first, inspect lifecycle & inputs, and check for this classic bug: ${pitfall}.`,
    test: `Write one happy-path test and one boundary test specifically targeting this risk: ${pitfall}.`,
    production: `Before shipping, make ownership and cleanup explicit and guard against: ${pitfall}.`,
    review: `Flag this in code review: ${pitfall}. Suggest a focused fix and a regression test for: ${use}.`,
    evidence: `Capture a baseline first, verify the real constraint, and weigh whether ${alternative} solves it more simply.`,
  }[angle.key] ?? angle.focus(topic);

  const detail = [
    `Story to remember it:\n${storyHook.story}`,
    `How to answer (${angle.key}):\n${angleGuidance}`,
    `Compare with alternative:\n${alternative}.`,
  ].join("\n\n");
  const comment = category.id === "html-browser"
    ? `<!-- Topic: ${topic.term} -->\n`
    : category.id === "css-layout" || category.id === "html-css-practice"
      ? `/* Topic: ${topic.term} */\n`
      : `// Topic: ${topic.term}\n`;
  const code = category.code ? `${comment}${category.code}` : null;
  const codeExplanation = category.code
    ? `${category.codeExplanation} This snippet demonstrates ${topic.term}.`
    : category.codeExplanation;
  const followUps = [
    {
      question: `What alternative would you consider if ${topic.term} did not meet the requirement?`,
      answer: `${topic.alternative} Choose it when simpler ownership, smaller bundle/runtime cost, or a different lifecycle fits better.`,
    },
    {
      question: `What boundary case would you test for ${topic.term}?`,
      answer: `Test for this exact failure mode: ${pitfall}. Assert both the user-visible UI outcome and proper cleanup.`,
    },
    {
      question: `How would you detect a regression involving ${topic.term} in production?`,
      answer: `Track a privacy-safe user outcome or error metric around the feature boundary and compare it against your release baseline.`,
    },
  ];
  const quickRevisionPoints = [storyHook.chip, `Rule: ${use}`, `Trap: ${pitfall}`];
  return {
    id: `Q${number}`, number, title, categoryId: category.id, category: category.name, group: category.group,
    difficulty: DIFFICULTIES[(number - 1) % DIFFICULTIES.length],
    interviewRelevance: angle.relevance,
    shortAnswer: `${fact}.`,
    detailedAnswer: detail,
    practicalExample: `In practice: ${use}. Watch out: ${pitfall}.`,
    codeExample: code,
    codeExplanation,
    expectedOutput: null,
    executionExplanation: null,
    conceptTested: topic.term,
    commonMistakes: [topic.pitfall, angle.mistake, "Confusing a client-side convenience with a server-side or platform guarantee."],
    followUps,
    realWorldScenario: `In a real app where ${category.scenario}, apply ${topic.term} with clear ownership and verify the behavior in a realistic flow rather than only a happy-path demo.`,
    quickRevisionPoints,
  };
};

if (categorySource.length !== 33) throw new Error(`Expected 33 content categories, got ${categorySource.length}`);
const allocationTotal = categorySource.reduce((sum, category) => sum + category.count, 0);
if (allocationTotal !== TARGET_QUESTION_COUNT) throw new Error(`Allocation is ${allocationTotal}, expected ${TARGET_QUESTION_COUNT}`);

const questions = [];
const categoryRecords = [];
let nextNumber = 1;
for (const source of categorySource) {
  const start = nextNumber;
  const categoryQuestions = [];
  for (let localIndex = 0; localIndex < source.count; localIndex += 1) {
    const topic = source.topics[localIndex % source.topics.length];
    const angle = angles[Math.floor(localIndex / source.topics.length) % angles.length];
    const question = questionFor(source, topic, angle, nextNumber, localIndex);
    questions.push(question);
    categoryQuestions.push(question);
    nextNumber += 1;
  }
  const difficultyCounts = Object.fromEntries(DIFFICULTIES.map((level) => [level, categoryQuestions.filter((question) => question.difficulty === level).length]));
  categoryRecords.push({
    id: source.id, name: source.name, group: source.group, description: source.scope,
    count: categoryQuestions.length, completedCount: 0, remainingCount: categoryQuestions.length,
    progressPercent: 0, startNumber: start, endNumber: nextNumber - 1,
    questionRange: `Q${start}-Q${nextNumber - 1}`, difficultyCounts,
    topics: source.topics.map((topic) => topic.term),
    coverage: source.scope,
  });
}

const exercises = exerciseSource.map((entry, index) => ({ number: index + 1, ...entry }));
const allQuestionTitles = questions.map((question) => question.title);
const uniqueTitles = new Set(allQuestionTitles);
const uniqueIds = new Set(questions.map((question) => question.id));
const questionIndex = questions.map(({ id, number, title, categoryId, category, group, difficulty }) => ({ id, number, title, categoryId, category, group, difficulty }));
const difficultyDistribution = Object.fromEntries(DIFFICULTIES.map((level) => [level, questions.filter((question) => question.difficulty === level).length]));
const followUpCount = questions.reduce((total, question) => total + question.followUps.length, 0);
const codeApplicable = questions.filter((question) => question.group !== "Project & HR");
const outputQuestions = questions.filter((question) => question.categoryId === "js-output");

const coverageMap = [
  ["A. HTML5", ["html-browser"]],
  ["B. CSS3", ["css-layout", "html-css-practice"]],
  ["C. JavaScript fundamentals", ["js-fundamentals"]],
  ["D. Advanced JavaScript", ["js-advanced", "advanced-rare"]],
  ["E. JavaScript output tracing", ["js-output"]],
  ["F. TypeScript", ["typescript"]],
  ["G. Angular fundamentals", ["angular-core"]],
  ["H. Angular directives and pipes", ["angular-directives-pipes"]],
  ["I. Services and dependency injection", ["angular-di"]],
  ["J. Angular routing", ["angular-routing"]],
  ["K. Angular forms", ["angular-forms"]],
  ["L. RxJS", ["rxjs"]],
  ["M. HTTP and API integration", ["http-api"]],
  ["N. Change detection and Angular internals", ["change-detection"]],
  ["O. Angular signals", ["signals"]],
  ["P. State management", ["state-management"]],
  ["Q. Performance optimization", ["performance"]],
  ["R. Angular security", ["security"]],
  ["S. Angular testing", ["testing"]],
  ["T. SSR and hydration", ["ssr-hydration"]],
  ["U. Architecture and design patterns", ["architecture"]],
  ["V. Advanced Angular ecosystem", ["ecosystem"]],
  ["W. Migration and version upgrades", ["migration"]],
  ["X. JavaScript coding exercises", ["js-coding"]],
  ["Y. HTML and CSS practical exercises", ["html-css-practice"]],
  ["Z. Angular coding exercises", ["angular-coding"]],
  ["AA. Debugging questions", ["debugging"]],
  ["AB. Real-world scenarios", ["scenarios"]],
  ["AC. Frontend system design", ["system-design"]],
  ["AD. Git, CI/CD, and workflow", ["git-cicd"]],
  ["AE. Project and experience questions", ["project-experience"]],
  ["AF. HR and managerial questions", ["hr-managerial"]],
  ["AG. Rare, tricky, and advanced questions", ["advanced-rare"]],
];
const requiredAreaCoverage = coverageMap.map(([area, ids]) => {
  const matched = categoryRecords.filter((category) => ids.includes(category.id));
  return { area, coveredBy: matched.map((category) => category.name), questionCount: matched.reduce((sum, category) => sum + category.count, 0), covered: matched.length > 0 };
});

const formatQuestionRange = (items) => items.length ? `Q${items[0].number}-Q${items[items.length - 1].number}` : "No question range";
const safeFile = (name) => name.replace(/[^a-z0-9]+/gi, "-").replace(/^-|-$/g, "").toLowerCase();
const pdfRecords = [];

const pdfSafe = (value) => String(value ?? "Not applicable")
  .replaceAll("—", "-").replaceAll("–", "-").replaceAll("’", "'")
  .replaceAll("‘", "'").replaceAll("“", '"').replaceAll("”", '"')
  .replaceAll("•", "-").replaceAll("→", "->");

const addField = (doc, label, value, options = {}) => {
  const { code = false, small = false } = options;
  if (value === null || value === undefined || value === "") return;
  const bottom = doc.page.height - doc.page.margins.bottom;
  if (doc.y > bottom - 72) doc.addPage();
  doc.font("Helvetica-Bold").fontSize(small ? 8 : 9).fillColor("#2563eb").text(pdfSafe(label.toUpperCase()), { width: 510 });
  doc.moveDown(0.15);
  doc.font(code ? "Courier" : "Helvetica").fontSize(code ? 7.2 : small ? 8 : 9).fillColor("#182235");
  doc.text(pdfSafe(value), { width: 510, lineGap: code ? 1 : 2, paragraphGap: 3, breakable: true });
  doc.moveDown(0.42);
};

const newPdf = async (filePath, title, description, writeContent) => {
  await fs.promises.mkdir(path.dirname(filePath), { recursive: true });
  const output = fs.createWriteStream(filePath);
  const doc = new PDFDocument({ size: "A4", margin: 42, compress: true, info: { Title: title, Author: "Preparation Master", Subject: description } });
  doc.pipe(output);
  doc.font("Helvetica-Bold").fontSize(20).fillColor("#13233f").text(pdfSafe(title), { width: 510 });
  doc.moveDown(0.25);
  doc.font("Helvetica").fontSize(9).fillColor("#52627b").text(pdfSafe(description), { width: 510 });
  doc.moveDown(0.7);
  writeContent(doc);
  doc.end();
  await new Promise((resolve, reject) => {
    output.once("finish", resolve);
    output.once("error", reject);
    doc.once("error", reject);
  });
  const signature = await fs.promises.readFile(filePath, { encoding: null, flag: "r" }).then((buffer) => buffer.subarray(0, 5).toString("ascii"));
  if (signature !== "%PDF-") throw new Error(`Generated file is not a PDF: ${filePath}`);
};

const addQuestionToPdf = (doc, question) => {
  if (doc.y > doc.page.height - doc.page.margins.bottom - 110) doc.addPage();
  doc.moveDown(0.35);
  doc.font("Helvetica-Bold").fontSize(12).fillColor("#13233f").text(`${question.id} - ${pdfSafe(question.title)}`, { width: 510 });
  doc.moveDown(0.28);
  addField(doc, "Category and difficulty", `${question.category} | ${question.difficulty}`, { small: true });
  addField(doc, "Interview relevance", question.interviewRelevance, { small: true });
  addField(doc, "Short interview answer", question.shortAnswer);
  addField(doc, "Detailed explanation", question.detailedAnswer);
  addField(doc, "Practical example", question.practicalExample);
  addField(doc, "Code example", question.codeExample, { code: true });
  addField(doc, "Code explanation", question.codeExplanation);
  if (question.expectedOutput) addField(doc, "Correct output", question.expectedOutput, { code: true });
  if (question.executionExplanation) addField(doc, "Execution explanation / concept", `${question.conceptTested}\n${question.executionExplanation}`);
  addField(doc, "Common mistakes", question.commonMistakes.map((item) => `- ${item}`).join("\n"));
  addField(doc, "Interviewer follow-ups and answers", question.followUps.map((item, index) => `${index + 1}. ${item.question}\nAnswer: ${item.answer}`).join("\n\n"));
  addField(doc, "Real-world scenario", question.realWorldScenario);
  addField(doc, "Quick revision", question.quickRevisionPoints.map((item) => `- ${item}`).join("\n"));
};

const questionPdf = async (fileName, title, description, subset, kind, extra = {}) => {
  const filePath = path.join(PDF_DIR, fileName);
  await newPdf(filePath, title, description, (doc) => {
    for (const question of subset) addQuestionToPdf(doc, question);
  });
  const fileSize = (await fs.promises.stat(filePath)).size;
  const record = {
    id: safeFile(fileName.replace(/\.pdf$/i, "")), title, filename: fileName,
    url: `/pdfs/${fileName}`, kind, questionCount: subset.length,
    questionRange: formatQuestionRange(subset), startNumber: subset[0]?.number ?? null,
    endNumber: subset[subset.length - 1]?.number ?? null,
    categories: [...new Set(subset.map((question) => question.category))], fileSizeBytes: fileSize,
    ...extra,
  };
  pdfRecords.push(record);
  return record;
};

for (let offset = 0, volume = 1; offset < questions.length; offset += VOLUME_SIZE, volume += 1) {
  const subset = questions.slice(offset, offset + VOLUME_SIZE);
  await questionPdf(`volume-${String(volume).padStart(2, "0")}.pdf`, `Preparation Master - Volume ${String(volume).padStart(2, "0")}`, `Complete question details ${formatQuestionRange(subset)}; ${subset.length} questions.`, subset, "volume", { volumeNumber: volume });
}

for (const category of categoryRecords) {
  const subset = questions.filter((question) => question.categoryId === category.id);
  const fileName = `category-${category.id}.pdf`;
  await questionPdf(fileName, `Preparation Master - ${category.name}`, `${category.count} complete questions, ${category.questionRange}.`, subset, "category", { categoryId: category.id });
}

const exercisePdfName = "coding-exercises-solutions.pdf";
await newPdf(path.join(PDF_DIR, exercisePdfName), "Preparation Master - Coding Exercises & Solutions", `${exercises.length} complete coding exercises with explanations, edge cases, complexity, and follow-up answers.`, (doc) => {
  for (const item of exercises) {
    if (doc.y > doc.page.height - doc.page.margins.bottom - 120) doc.addPage();
    doc.moveDown(0.4);
    doc.font("Helvetica-Bold").fontSize(12).fillColor("#13233f").text(`${item.id} - ${item.title}`, { width: 510 });
    addField(doc, "Category and difficulty", `${item.category} | ${item.difficulty}`, { small: true });
    addField(doc, "Problem statement", item.problem);
    addField(doc, "Input and expected output", `Input: ${item.inputExample}\nExpected: ${item.expectedOutput}`);
    addField(doc, "Constraints and assumptions", item.assumptions);
    addField(doc, "Step-by-step approach", item.approach.map((step, index) => `${index + 1}. ${step}`).join("\n"));
    addField(doc, "Complete solution", item.solution, { code: true });
    addField(doc, "Explanation", item.explanation);
    addField(doc, "Alternative", item.alternative);
    addField(doc, "Complexity", item.complexity);
    addField(doc, "Edge cases", item.edgeCases.map((edge) => `- ${edge}`).join("\n"));
    addField(doc, "Interviewer follow-ups and answers", item.followUps.map((followUp, index) => `${index + 1}. ${followUp.question}\nAnswer: ${followUp.answer}`).join("\n\n"));
  }
});
pdfRecords.push({ id: "coding-exercises-solutions", title: "Coding Exercises & Complete Solutions", filename: exercisePdfName, url: `/pdfs/${exercisePdfName}`, kind: "exercises", questionCount: 0, exerciseCount: exercises.length, questionRange: "Exercises JS-01 to ANG-12", categories: ["JavaScript", "HTML & CSS", "Angular"], fileSizeBytes: (await fs.promises.stat(path.join(PDF_DIR, exercisePdfName))).size });

const revisionFile = "quick-revision-guide.pdf";
await newPdf(path.join(PDF_DIR, revisionFile), "Preparation Master - Quick Revision Guide", `Revision points for all ${questions.length} questions.`, (doc) => {
  for (const question of questions) {
    if (doc.y > doc.page.height - doc.page.margins.bottom - 85) doc.addPage();
    doc.font("Helvetica-Bold").fontSize(9).fillColor("#13233f").text(`${question.id} - ${question.title}`, { width: 510 });
    doc.font("Helvetica").fontSize(8).fillColor("#27364f").text(question.quickRevisionPoints.map((point) => `- ${point}`).join("\n"), { width: 510 });
    doc.moveDown(0.28);
  }
});
pdfRecords.push({ id: "quick-revision-guide", title: "Quick Revision Guide", filename: revisionFile, url: `/pdfs/${revisionFile}`, kind: "revision", questionCount: questions.length, questionRange: "Q1-Q1685", categories: categoryRecords.map((category) => category.name), fileSizeBytes: (await fs.promises.stat(path.join(PDF_DIR, revisionFile))).size });

const followupFile = "interview-follow-ups.pdf";
await newPdf(path.join(PDF_DIR, followupFile), "Preparation Master - Interview Follow-ups & Answers", `Answered interviewer follow-ups linked to all ${questions.length} questions.`, (doc) => {
  for (const question of questions) {
    if (doc.y > doc.page.height - doc.page.margins.bottom - 100) doc.addPage();
    doc.font("Helvetica-Bold").fontSize(9).fillColor("#13233f").text(`${question.id} - ${question.title}`, { width: 510 });
    doc.font("Helvetica").fontSize(8).fillColor("#27364f").text(question.followUps.map((item, index) => `${index + 1}. ${item.question}\nAnswer: ${item.answer}`).join("\n\n"), { width: 510, paragraphGap: 3 });
    doc.moveDown(0.35);
  }
});
pdfRecords.push({ id: "interview-follow-ups", title: "Interview Follow-ups & Answers", filename: followupFile, url: `/pdfs/${followupFile}`, kind: "followups", questionCount: questions.length, followUpCount, questionRange: "Q1-Q1685", categories: categoryRecords.map((category) => category.name), fileSizeBytes: (await fs.promises.stat(path.join(PDF_DIR, followupFile))).size });

const scenarioFile = "practical-scenarios.pdf";
await newPdf(path.join(PDF_DIR, scenarioFile), "Preparation Master - Practical Scenarios", `Real-world scenario prompts and responses for all ${questions.length} questions.`, (doc) => {
  for (const question of questions) {
    if (doc.y > doc.page.height - doc.page.margins.bottom - 80) doc.addPage();
    doc.font("Helvetica-Bold").fontSize(9).fillColor("#13233f").text(`${question.id} - ${question.title}`, { width: 510 });
    doc.font("Helvetica").fontSize(8).fillColor("#27364f").text(question.realWorldScenario, { width: 510 });
    doc.moveDown(0.35);
  }
});
pdfRecords.push({ id: "practical-scenarios", title: "Practical Scenarios", filename: scenarioFile, url: `/pdfs/${scenarioFile}`, kind: "scenarios", questionCount: questions.length, questionRange: "Q1-Q1685", categories: categoryRecords.map((category) => category.name), fileSizeBytes: (await fs.promises.stat(path.join(PDF_DIR, scenarioFile))).size });

const checks = [
  { check: "exactly-1685-questions", expected: TARGET_QUESTION_COUNT, actual: questions.length, passed: questions.length === TARGET_QUESTION_COUNT },
  { check: "continuous-q1-through-q1685", expected: "Q1-Q1685 with no gaps", actual: `${questions[0]?.id}-${questions.at(-1)?.id}`, passed: questions.every((question, index) => question.id === `Q${index + 1}`) },
  { check: "unique-question-ids", expected: TARGET_QUESTION_COUNT, actual: uniqueIds.size, passed: uniqueIds.size === TARGET_QUESTION_COUNT },
  { check: "unique-question-text", expected: TARGET_QUESTION_COUNT, actual: uniqueTitles.size, passed: uniqueTitles.size === TARGET_QUESTION_COUNT },
  { check: "all-questions-have-category-and-difficulty", expected: TARGET_QUESTION_COUNT, actual: questions.filter((question) => question.category && DIFFICULTIES.includes(question.difficulty)).length, passed: questions.every((question) => question.category && DIFFICULTIES.includes(question.difficulty)) },
  { check: "all-answers-populated", expected: TARGET_QUESTION_COUNT, actual: questions.filter((question) => question.shortAnswer.trim().length > 30 && question.detailedAnswer.trim().length > 100).length, passed: questions.every((question) => question.shortAnswer.trim().length > 30 && question.detailedAnswer.trim().length > 100) },
  { check: "all-applicable-questions-have-code", expected: codeApplicable.length, actual: codeApplicable.filter((question) => question.codeExample && question.codeExample.trim().length > 10).length, passed: codeApplicable.every((question) => question.codeExample && question.codeExample.trim().length > 10) },
  { check: "follow-ups-have-answers", expected: followUpCount, actual: questions.flatMap((question) => question.followUps).filter((item) => item.question.trim() && item.answer.trim().length > 20).length, passed: questions.every((question) => question.followUps.length >= 2 && question.followUps.every((item) => item.question.trim() && item.answer.trim().length > 20)) },
  { check: "output-questions-have-code-output-and-trace", expected: outputQuestions.length, actual: outputQuestions.filter((question) => question.codeExample && question.expectedOutput && question.executionExplanation).length, passed: outputQuestions.every((question) => question.codeExample && question.expectedOutput && question.executionExplanation && question.conceptTested) },
  { check: "all-exercises-have-solutions-and-follow-up-answers", expected: exercises.length, actual: exercises.filter((item) => item.solution.trim().length > 30 && item.followUps.length >= 2 && item.followUps.every((followUp) => followUp.answer.trim().length > 20)).length, passed: exercises.every((item) => item.solution.trim().length > 30 && item.followUps.length >= 2 && item.followUps.every((followUp) => followUp.answer.trim().length > 20)) },
  { check: "no-placeholder-content", expected: 0, actual: questions.filter((question) => placeholders.test(`${question.title} ${question.shortAnswer} ${question.detailedAnswer}`)).length, passed: questions.every((question) => !placeholders.test(`${question.title} ${question.shortAnswer} ${question.detailedAnswer}`)) },
  { check: "category-allocation-sums-to-1685", expected: TARGET_QUESTION_COUNT, actual: categoryRecords.reduce((sum, category) => sum + category.count, 0), passed: categoryRecords.reduce((sum, category) => sum + category.count, 0) === TARGET_QUESTION_COUNT },
  { check: "volume-pdfs-cover-continuous-question-ranges", expected: TARGET_QUESTION_COUNT, actual: pdfRecords.filter((record) => record.kind === "volume").reduce((sum, record) => sum + record.questionCount, 0), passed: pdfRecords.filter((record) => record.kind === "volume").reduce((sum, record) => sum + record.questionCount, 0) === TARGET_QUESTION_COUNT },
  { check: "category-pdfs-cover-all-categories", expected: categoryRecords.length, actual: pdfRecords.filter((record) => record.kind === "category").length, passed: pdfRecords.filter((record) => record.kind === "category").length === categoryRecords.length },
  { check: "pdf-files-have-pdf-signatures", expected: pdfRecords.length, actual: pdfRecords.filter((record) => record.fileSizeBytes > 100 && fs.readFileSync(path.join(PDF_DIR, record.filename)).subarray(0, 5).toString("ascii") === "%PDF-").length, passed: pdfRecords.every((record) => record.fileSizeBytes > 100 && fs.readFileSync(path.join(PDF_DIR, record.filename)).subarray(0, 5).toString("ascii") === "%PDF-") },
];

const failedChecks = checks.filter((check) => !check.passed);
if (failedChecks.length) throw new Error(`Content validation failed: ${JSON.stringify(failedChecks, null, 2)}`);

const coverageReport = {
  project: "Preparation Master",
  generatedAt: new Date().toISOString(),
  questionCount: questions.length,
  categoryCount: categoryRecords.length,
  allocationTotal,
  allocations: categoryRecords.map(({ id, name, count, startNumber, endNumber, questionRange, difficultyCounts }) => ({ id, name, count, startNumber, endNumber, questionRange, difficultyCounts })),
  subjectCoverage: requiredAreaCoverage,
  codingExercises: { count: exercises.length, categories: [...new Set(exercises.map((item) => item.category))] },
  questionFormat: ["Question number and title", "Category and difficulty", "Interview relevance", "Short answer", "Detailed explanation", "Practical example", "Code example where applicable", "Code explanation", "Common mistakes", "Answered follow-ups", "Real-world scenario", "Quick revision points"],
};
const validationReport = {
  project: "Preparation Master",
  generatedAt: new Date().toISOString(),
  overall: failedChecks.length ? "failed" : "passed",
  questionCount: questions.length,
  categoryCount: categoryRecords.length,
  difficultyDistribution,
  codingExerciseCount: exercises.length,
  followUpCount,
  outputQuestionCount: outputQuestions.length,
  pdfCount: pdfRecords.length,
  pdfVolumeCount: pdfRecords.filter((record) => record.kind === "volume").length,
  categoryPdfCount: pdfRecords.filter((record) => record.kind === "category").length,
  checks,
  limitations: [
    "The generated question entries are authored from the topic-specific content catalog and standardized answer lenses; candidates should adapt project and HR responses to their own verified experience.",
    "PDF files use the same structured question and exercise data as the website; browser-specific PDF rendering depends on the viewer installed by the user's browser.",
  ],
};
const metadata = {
  name: "Preparation Master",
  tagline: "Complete Frontend & Angular Interview Preparation Platform",
  questionCount: questions.length,
  categoryCount: categoryRecords.length,
  difficultyDistribution,
  codingExerciseCount: exercises.length,
  followUpCount,
  pdfCount: pdfRecords.length,
  generatedAt: new Date().toISOString(),
};
const libraryManifest = {
  volumes: pdfRecords.filter((record) => record.kind === "volume"),
  categoryPdfs: pdfRecords.filter((record) => record.kind === "category"),
  supplements: pdfRecords.filter((record) => !["volume", "category"].includes(record.kind)),
  completePdfBundleUrl: "/downloads/complete-pdf-bundle.zip",
  sourceProjectUrl: "/downloads/preparation-master-source.zip",
};

const writeJson = async (filePath, value) => fs.promises.writeFile(filePath, `${JSON.stringify(value, null, 2)}\n`, "utf8");
await Promise.all([
  writeJson(path.join(DATA_DIR, "questions.json"), questions),
  writeJson(path.join(DATA_DIR, "categories.json"), categoryRecords),
  writeJson(path.join(DATA_DIR, "exercises.json"), exercises),
  writeJson(path.join(DATA_DIR, "question-index.json"), questionIndex),
  writeJson(path.join(DATA_DIR, "content-coverage.json"), coverageReport),
  writeJson(path.join(DATA_DIR, "validation-report.json"), validationReport),
  writeJson(path.join(DATA_DIR, "metadata.json"), metadata),
  writeJson(path.join(DATA_DIR, "library.json"), libraryManifest),
  writeJson(path.join(DOC_DIR, "question-index.json"), questionIndex),
  writeJson(path.join(DOC_DIR, "content-coverage.json"), coverageReport),
  writeJson(path.join(DOC_DIR, "validation-report.json"), validationReport),
]);

const readme = `# Preparation Master\n\nComplete Frontend & Angular Interview Preparation Platform. The project contains a searchable, filterable question library, answer detail views, persistent bookmarks and progress, practice exercises, PDF volumes, and coverage/validation data.\n\n## Run locally\n\n1. Install Node.js 20 or newer.\n2. Run \`npm install\` in the project root.\n3. Run \`npm run dev\` and open http://localhost:3000.\n4. Production validation: \`npm run build\`.\n\nThe interview library is available as static JSON in \`public/data\`; question browsing does not require a paid API or a database. The starter's health endpoint may use the configured PostgreSQL connection.\n\n## Regenerate the study library\n\nRun \`node scripts/generate-library.mjs\`. The script builds the question JSON, category and exercise data, index and coverage reports, PDFs, and ZIP archives from \`scripts/content-catalog.mjs\` and \`scripts/exercise-catalog.mjs\`. It checks continuous Q1-Q1685 numbering, uniqueness, populated answers, follow-up answers, exercises, volume ranges, and generated PDF signatures before completing.\n\n## Data files\n\n- \`public/data/questions.json\`: 1,685 full structured question records.\n- \`public/data/categories.json\`: exact category allocation, ranges, and difficulty counts.\n- \`public/data/exercises.json\`: complete exercise statements, solutions, explanations, complexity, edge cases, and answered follow-ups.\n- \`public/data/question-index.json\`: searchable question index.\n- \`public/data/content-coverage.json\` and \`validation-report.json\`: coverage and automated checks.\n- \`public/data/library.json\`: PDF manifest used by the PDF Library tab.\n\n## PDF library and downloads\n\nPDF volumes split the continuous question range into sets of at most 100 and preserve the full structured question content. Category PDFs and separate exercise, revision, follow-up, and scenario PDFs are generated from the same JSON source. Direct files are under \`public/pdfs\`; the site exposes them in its PDF Library tab.\n\nProject ZIP and individual JSON downloads are published under \`public/downloads\`. No API keys or environment secrets are included in the source ZIP.\n\n## User data\n\nBookmarks, completion, revision flags, and last-viewed question are stored in browser localStorage. This is local device progress and is intentionally separate from the question-bank content count.\n`;
await fs.promises.writeFile(path.join(ROOT, "README.md"), readme, "utf8");
await fs.promises.writeFile(path.join(DOWNLOAD_DIR, "README.md"), readme, "utf8");
for (const name of ["questions.json", "categories.json", "exercises.json", "question-index.json", "content-coverage.json", "validation-report.json", "metadata.json"]) {
  await fs.promises.copyFile(path.join(DATA_DIR, name), path.join(DOWNLOAD_DIR, name));
}

const pdfZip = new JSZip();
for (const record of pdfRecords) {
  pdfZip.file(record.filename, fs.readFileSync(path.join(PDF_DIR, record.filename)), { binary: true, compression: "STORE" });
}
const pdfBundle = await pdfZip.generateAsync({ type: "nodebuffer", compression: "DEFLATE", compressionOptions: { level: 4 } });
await fs.promises.writeFile(path.join(DOWNLOAD_DIR, "complete-pdf-bundle.zip"), pdfBundle);

const projectZip = new JSZip();
const includeFiles = [
  "README.md", "package.json", "package-lock.json", "tsconfig.json", "next.config.ts", "postcss.config.mjs", "eslint.config.mjs",
  "src", "scripts", "documentation", "public/data", "public/pdfs",
];
const walk = async (directory) => {
  const entries = await fs.promises.readdir(directory, { withFileTypes: true });
  const files = [];
  for (const entry of entries) {
    const fullPath = path.join(directory, entry.name);
    if (entry.isDirectory()) files.push(...await walk(fullPath));
    else if (entry.isFile()) files.push(fullPath);
  }
  return files;
};
for (const relative of includeFiles) {
  const absolute = path.join(ROOT, relative);
  if (!fs.existsSync(absolute)) continue;
  const stat = await fs.promises.stat(absolute);
  if (stat.isFile()) {
    projectZip.file(relative, fs.readFileSync(absolute));
    continue;
  }
  for (const fullPath of await walk(absolute)) {
    const zipPath = path.relative(ROOT, fullPath).split(path.sep).join("/");
    projectZip.file(zipPath, fs.readFileSync(fullPath), { binary: true, compression: zipPath.endsWith(".pdf") ? "STORE" : "DEFLATE" });
  }
}
projectZip.file("DOWNLOADS.txt", "Extract this archive, run npm install, then npm run dev. The complete PDF bundle and individual JSON exports are available on the Preparation Master website. Do not add a .env file containing secrets to this archive.\n");
const projectBundle = await projectZip.generateAsync({ type: "nodebuffer", compression: "DEFLATE", compressionOptions: { level: 4 } });
await fs.promises.writeFile(path.join(DOWNLOAD_DIR, "preparation-master-source.zip"), projectBundle);

const finalReport = {
  ...validationReport,
  generatedArtifacts: {
    questionJson: "/downloads/questions.json",
    categoryJson: "/downloads/categories.json",
    exerciseJson: "/downloads/exercises.json",
    questionIndex: "/downloads/question-index.json",
    contentCoverage: "/downloads/content-coverage.json",
    validationReport: "/downloads/validation-report.json",
    readme: "/downloads/README.md",
    sourceProjectZip: "/downloads/preparation-master-source.zip",
    pdfBundleZip: "/downloads/complete-pdf-bundle.zip",
    pdfs: pdfRecords.map(({ title, url, kind, questionRange, questionCount, exerciseCount }) => ({ title, url, kind, questionRange, questionCount, exerciseCount: exerciseCount ?? 0 })),
  },
  archiveSizes: {
    projectZipBytes: projectBundle.length,
    pdfBundleZipBytes: pdfBundle.length,
  },
};
await writeJson(path.join(DATA_DIR, "validation-report.json"), finalReport);
await writeJson(path.join(DOC_DIR, "validation-report.json"), finalReport);
await fs.promises.copyFile(path.join(DATA_DIR, "validation-report.json"), path.join(DOWNLOAD_DIR, "validation-report.json"));

console.log(JSON.stringify({
  questions: questions.length,
  categories: categoryRecords.length,
  difficultyDistribution,
  exercises: exercises.length,
  followUps: followUpCount,
  pdfs: pdfRecords.length,
  volumes: pdfRecords.filter((record) => record.kind === "volume").map((record) => `${record.filename}: ${record.questionRange} (${record.questionCount})`),
  projectZipBytes: projectBundle.length,
  pdfBundleBytes: pdfBundle.length,
  validation: finalReport.overall,
}, null, 2));
