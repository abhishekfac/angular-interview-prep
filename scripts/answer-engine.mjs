// Topic-accurate, Story + Clear Definition answer engine for the 48-section Angular & Frontend Question Bank.
// Produces non-repetitive answers, a combined Practical & Real-World Example, and includes code ONLY when helpful.

const EXACT_KNOWLEDGE = [
  // HTML
  {
    match: /div.*span|span.*div/i,
    def: "<div> is a block-level container that starts on a new line and takes full available width, while <span> is an inline container that sits inside text flow and only wraps its content.",
    story: "Think of <div> as a full cardboard moving box that gets its own shelf row, and <span> as a highlighter marker wrapping just a few words inside a sentence.",
    example: "Use <div> to group a card or page section, and <span> to style a status word or price inside a paragraph without breaking the line.",
    code: `<div class="card">\n  <p>Status: <span class="badge">Active</span></p>\n</div>`,
    trap: "Avoid wrapping everything in <div> when semantic tags like <main>, <section>, <nav>, or <button> fit better.",
  },
  {
    match: /block.*inline|inline-block/i,
    def: "Block elements start on a new line and accept width/height; inline elements flow inside text and ignore width/height; inline-block flows inline like text while still respecting width, height, and vertical padding.",
    story: "Block = a parked truck taking the whole lane. Inline = a pedestrian walking in line. Inline-block = a motorbike that stays in the line but still has its own fixed size.",
    example: "Use inline-block for pill badges or nav buttons that sit side-by-side while keeping exact padding and height.",
    code: `.badge { display: inline-block; padding: 4px 10px; height: 28px; }`,
    trap: "Top/bottom margin on pure inline elements like <span> does not push surrounding lines apart.",
  },
  {
    match: /id.*class|class.*id/i,
    def: "An id uniquely identifies one element on the page (higher CSS specificity), while a class is a reusable style/hook label shared across many elements.",
    story: "An id is your passport number (unique to one person); a class is a team jersey (many players can wear the same jersey).",
    example: "Use id for form label 'for' links or anchor targets, and use classes for reusable button/card styling.",
    code: `<label for="email">Email</label>\n<input id="email" class="field-input" type="email">`,
    trap: "Never style with #id selectors in CSS—high specificity makes overrides painful later.",
  },
  {
    match: /attribute.*property/i,
    def: "An HTML attribute is the initial text value written in markup, whereas a DOM property is the live JavaScript value on the element object as the user interacts with it.",
    story: "An attribute is the factory sticker on a car's odometer (0 miles); the DOM property is the live dashboard counter that changes as you drive.",
    example: "When a user types into <input value='abc'>, getAttribute('value') still returns 'abc', while input.value returns what the user just typed.",
    code: `// HTML: <input id="name" value="Ada">\nconst el = document.getElementById("name");\n// After user types "Grace":\nel.getAttribute("value"); // "Ada"\nel.value;                // "Grace"`,
    trap: "In Angular, use [attr.aria-label] for HTML attributes and [disabled] or [value] for live DOM properties.",
  },
  {
    match: /localstorage.*sessionstorage|sessionstorage.*cookies|session storage and cookies/i,
    def: "localStorage persists ~5–10MB per origin across restarts; sessionStorage clears when the tab closes; cookies (~4KB) are sent automatically with HTTP requests and support HttpOnly security flags.",
    story: "localStorage is a desk drawer (stays until you empty it), sessionStorage is a whiteboard for one meeting (wiped when you close the tab), and cookies are an ID badge clipped to your shirt on every server trip.",
    example: "Store dark-mode preference in localStorage, multi-step wizard drafts in sessionStorage, and auth session tokens in HttpOnly cookies.",
    code: `localStorage.setItem("theme", "dark");\nsessionStorage.setItem("draftStep", "2");`,
    trap: "Never store sensitive JWTs or secrets in localStorage—any XSS script can read them.",
  },
  {
    match: /event bubbling|event capturing|bubbling versus capturing/i,
    def: "Capturing travels top-down from window to the target element; bubbling travels bottom-up from the target back to window (the default for addEventListener).",
    story: "Dropping a pebble in a pond: capturing is the diver going down from the surface to the target; bubbling is the air bubbles rising from the target back up to the surface.",
    example: "Clicking a <button> inside a <div> fires the button's click handler first, then bubbles to the parent <div> unless stopPropagation() is called.",
    code: `parent.addEventListener("click", () => console.log("bubble"));\nparent.addEventListener("click", () => console.log("capture"), { capture: true });`,
    trap: "Not all events bubble (e.g., focus/blur don't bubble; focusin/focusout do).",
  },
  {
    match: /event delegation/i,
    def: "Event delegation attaches a single listener to a parent container to handle events from many current or future child elements using event bubbling and event.target.",
    story: "Instead of hiring 100 guards for 100 apartment doors, you place ONE receptionist in the lobby who checks which apartment button was pressed.",
    example: "Attach one click listener to a <ul> list and inspect event.target.closest('button') instead of binding 500 listeners to <li> items.",
    code: `list.addEventListener("click", (e) => {\n  const btn = e.target.closest("button[data-id]");\n  if (btn) selectItem(btn.dataset.id);\n});`,
    trap: "Always use e.target.closest(...) rather than e.target directly, in case the user clicks an icon inside the button.",
  },
  {
    match: /preventdefault.*stoppropagation|stoppropagation/i,
    def: "preventDefault() stops the browser's default action (like form reload or link navigation), while stopPropagation() stops the event from bubbling up to parent listeners.",
    story: "preventDefault() tells the browser 'don't submit/open the link'; stopPropagation() tells the event 'don't tell the parent elements this happened.'",
    example: "Use preventDefault() on a custom form submit handler; use stopPropagation() on a delete button inside a clickable table row.",
    code: `deleteBtn.addEventListener("click", (e) => {\n  e.stopPropagation(); // don't trigger row click\n  deleteRow();\n});`,
    trap: "Calling stopPropagation() does NOT stop form submission or link navigation—you need preventDefault() for that.",
  },
  {
    match: /async.*defer/i,
    def: "Both download scripts in parallel with HTML parsing: async executes immediately when downloaded (pausing HTML), while defer waits and executes in document order right before DOMContentLoaded.",
    story: "async is an impatient courier who interrupts your reading the moment the package arrives; defer waits politely at the door until you finish reading the page.",
    example: "Use defer for app scripts that depend on DOM order; use async for independent analytics scripts.",
    code: `<script defer src="app.js"></script>\n<script async src="analytics.js"></script>`,
    trap: "Multiple async scripts can run in random order depending on which downloads first.",
  },
  // CSS
  {
    match: /display:\s*none.*visibility:\s*hidden|visibility:\s*hidden.*opacity/i,
    def: "display: none removes the element from layout (takes 0 space); visibility: hidden hides it visually while keeping its space; opacity: 0 makes it transparent while keeping both space and click/pointer events.",
    story: "display: none = person left the room (empty chair gone). visibility: hidden = invisible person sitting in the chair (space reserved, won't answer). opacity: 0 = glass statue in the chair (still blocks clicks!).",
    example: "Use opacity: 0 with transitions for smooth fade-ins; use display: none (or @if) when hidden elements shouldn't occupy layout space.",
    code: `.hidden-space { visibility: hidden; }\n.removed { display: none; }\n.faded { opacity: 0; pointer-events: none; }`,
    trap: "Forgetting pointer-events: none on opacity: 0 overlays silently blocks clicks underneath.",
  },
  {
    match: /border-box.*content-box|box model/i,
    def: "The box model wraps content with padding, border, and margin. content-box adds padding/border ON TOP of width; border-box includes padding and border INSIDE the declared width.",
    story: "With content-box, a 200px picture frame swells to 240px when you add padding. With border-box, 200px stays 200px—padding grows inward.",
    example: "Set box-sizing: border-box globally so 50% + 50% columns with padding never wrap onto a new line.",
    code: `*, *::before, *::after { box-sizing: border-box; }`,
    trap: "Margin is always outside the border in both modes and can collapse vertically between adjacent blocks.",
  },
  {
    match: /flexbox.*grid|grid.*flexbox|justify-content.*align-items/i,
    def: "Flexbox is 1-dimensional (aligns items along a single row or column); CSS Grid is 2-dimensional (controls both rows and columns together). justify-content aligns along the main axis; align-items aligns along the cross axis.",
    story: "Flexbox is train cars coupled along one track; Grid is a bookshelf with coordinated horizontal shelves and vertical dividers.",
    example: "Use Flexbox for navbars, toolbars, and button groups; use Grid for page dashboards and responsive card galleries.",
    code: `.toolbar { display: flex; justify-content: space-between; align-items: center; }\n.cards { display: grid; grid-template-columns: repeat(auto-fit, minmax(260px, 1fr)); gap: 16px; }`,
    trap: "In Grid, use minmax(0, 1fr) instead of 1fr when cards contain long text or code so columns don't overflow.",
  },
  // JavaScript
  {
    match: /var.*let.*const/i,
    def: "var is function-scoped and hoisted as undefined; let and const are block-scoped and stay in the Temporal Dead Zone until initialized; const also prevents reassigning the binding.",
    story: "var gives you an empty chair labeled 'undefined' for the whole function. let and const lock the chair behind a velvet rope until their line runs—and const bolts the chair to the floor.",
    example: "Default to const, use let for loop counters or reassigned variables, and avoid var in modern code.",
    code: `const max = 3;\nfor (let i = 0; i < max; i++) { setTimeout(() => console.log(i), 0); } // 0, 1, 2`,
    trap: "const prevents reassigning the variable, NOT mutating properties inside an object or array.",
  },
  {
    match: /==.*===|===.*==/i,
    def: "=== (strict equality) checks both value and type with no conversion; == (loose equality) coerces operands to a common type first, often causing surprising matches.",
    story: "=== is a strict airport bouncer checking both photo and passport type. == tries to translate '5' into 5 behind your back.",
    example: "Always use === and !==, except optionally `x == null` if intentionally checking both null and undefined.",
    code: `0 === "0" // false\n0 == "0"  // true\n[] == false // true`,
    trap: "Even with ===, NaN === NaN is false—use Number.isNaN(x) or Object.is(x, NaN).",
  },
  {
    match: /closure/i,
    def: "A closure is a function bundled together with references to its surrounding lexical scope, letting it read and update outer variables even after the outer function has returned.",
    story: "Think of an outer function packing a school backpack for its inner function. Even after the outer function finishes, the inner function still carries that backpack everywhere.",
    example: "Use closures for private counters, debouncers, and event handlers that remember component state.",
    code: `function makeCounter() {\n  let count = 0;\n  return () => ++count;\n}`,
    trap: "Closures capture live variable bindings, not frozen snapshots—which is why var in a for-loop prints the final value.",
  },
  {
    match: /call.*apply.*bind/i,
    def: "call and apply invoke a function immediately with an explicit `this` (comma-separated args for call, array for apply); bind returns a new function with `this` permanently locked in for later.",
    story: "Call now with Commas, Apply now with an Array, Bind a copy to call later.",
    example: "Use bind when passing an object method as a callback, or arrow functions when lexical `this` is desired.",
    code: `greet.call(user, "Hi");\ngreet.apply(user, ["Hi"]);\nconst bound = greet.bind(user);`,
    trap: "call, apply, and bind cannot change the `this` of an arrow function because arrow functions capture `this` lexically.",
  },
  {
    match: /event loop|microtask|macrotask|call stack/i,
    def: "The call stack runs synchronous frames to completion; the event loop then drains the entire microtask queue (Promise callbacks, queueMicrotask) before picking the next macrotask (setTimeout, UI events).",
    story: "Think of a counter with a VIP line (Promises/microtasks) and a regular line (setTimeout/macrotasks): after finishing the current customer, the cashier ALWAYS clears the entire VIP line before serving one regular ticket.",
    example: "Synchronous console.log runs first, Promise.then runs second, and setTimeout(..., 0) runs last.",
    code: `console.log("1 sync");\nPromise.resolve().then(() => console.log("2 microtask"));\nsetTimeout(() => console.log("3 macrotask"), 0);`,
    trap: "An infinite chain of Promise microtasks starves timers and freezes browser rendering.",
  },
  {
    match: /debounce.*throttle|debouncing|throttling/i,
    def: "Debouncing waits until activity stops for N ms before running once; throttling limits execution to at most once every N ms during continuous activity.",
    story: "Debounce = an elevator door that resets its 2-second timer every time someone walks up. Throttle = a metronome that ticks at a steady beat no matter how fast you tap.",
    example: "Debounce search-as-you-type inputs (300ms); throttle scroll or window-resize handlers.",
    code: `this.searchControl.valueChanges.pipe(debounceTime(300), distinctUntilChanged())`,
    trap: "Always cancel pending debounce timers on component destroy to prevent memory leaks or late state updates.",
  },
  {
    match: /promise\.all.*allsettled|promise\.race.*any/i,
    def: "Promise.all fails fast on the first rejection; Promise.allSettled waits for all and reports each fulfilled/rejected status. Promise.race settles on the first settled promise (even rejection); Promise.any resolves on the first fulfillment.",
    story: "all = team relay (one person drops the baton, everyone stops). allSettled = report card for every runner even if one tripped.",
    example: "Use Promise.allSettled (or RxJS forkJoin with per-stream catchError) when rendering a dashboard where 1 failed widget shouldn't break the other 2.",
    code: `const results = await Promise.allSettled([fetchUsers(), fetchStats()]);`,
    trap: "Forgetting catchError on one branch of Promise.all / forkJoin discards successful responses from the other branches.",
  },
  // TypeScript
  {
    match: /any.*unknown|unknown.*any/i,
    def: "`any` disables TypeScript type checking completely; `unknown` accepts any value safely but forces you to narrow or validate its type before using it.",
    story: "`any` is a VIP pass with zero security checks. `unknown` is a sealed box—you can hold it, but TypeScript won't let you open it until you check what's inside.",
    example: "Type caught errors (`catch (err: unknown)`) and JSON payloads as `unknown`, then narrow with `typeof` or `instanceof`.",
    code: `function format(val: unknown) {\n  if (typeof val === "string") return val.trim();\n  return String(val);\n}`,
    trap: "Using `any` silently spreads through return types and hides real runtime null/undefined bugs.",
  },
  {
    match: /interface.*type|type.*interface/i,
    def: "Both describe object shapes; interfaces support declaration merging and `extends` for OOP contracts, while `type` aliases also express unions, tuples, primitives, and mapped types.",
    story: "An interface is a classic blueprint you can staple extra addendums onto later (merging); a type alias is a universal label-maker for shapes, unions, and combinations.",
    example: "Use `interface` for public object/service contracts and `type` for discriminated unions like `ViewState<T>`.",
    code: `type Status = "loading" | "ready" | "error";\ninterface User { id: string; name: string; }`,
    trap: "Don't mix random styles in the same feature—pick one convention consistently for object models.",
  },
  // Angular Core, DI, RxJS, Signals, Change Detection
  {
    match: /aot.*jit|jit.*aot/i,
    def: "AOT (Ahead-of-Time) compiles Angular templates into JS during the build (smaller bundle, faster startup, catches template errors early); JIT compiles in the browser at runtime.",
    story: "AOT is meal-prepping at home before guests arrive; JIT is buying groceries and cooking from scratch after the guests sit down.",
    example: "Production Angular builds use AOT by default so template type errors fail CI instead of failing in a user's browser.",
    code: null,
    trap: "AOT catches missing imports or typos in HTML templates at build time when strictTemplates is enabled.",
  },
  {
    match: /standalone.*ngmodule|ngmodule.*standalone/i,
    def: "Standalone components declare their own template dependencies in `imports: [...]` and bootstrap without NgModules, reducing boilerplate and making lazy loading simpler.",
    story: "NgModules were a big shopping mall requiring every shop to register at the mall office. Standalone components are self-contained food trucks carrying everything they need.",
    example: "Use `bootstrapApplication(AppComponent)` and `loadComponent` in routes for modern Angular apps.",
    code: `@Component({ standalone: true, imports: [CommonModule], template: \`...\` })\nexport class ProfileCard {}`,
    trap: "If a standalone template uses a pipe or directive without listing it in `imports`, it won't render or will fail template checking.",
  },
  {
    match: /constructor.*ngoninit|ngoninit.*constructor/i,
    def: "The TypeScript `constructor` runs when the class is created (for DI setup, before inputs arrive); `ngOnInit` runs once after Angular sets the initial `@Input` values.",
    story: "The constructor is building the house frame; `ngOnInit` is turning on the utilities once the furniture (`@Input`s) has been delivered.",
    example: "Keep the constructor clean (or use `inject()`) and trigger initial data loading that depends on inputs inside `ngOnInit`.",
    code: null,
    trap: "Reading an `@Input()` inside the constructor gives `undefined` because Angular hasn't bound inputs yet.",
  },
  {
    match: /viewchild.*contentchild|contentchild.*viewchild/i,
    def: "`@ViewChild` / `viewChild()` queries elements inside the component's own template; `@ContentChild` / `contentChild()` queries elements projected from a parent via `<ng-content>`.",
    story: "ViewChild inspects your own furniture inside your room; ContentChild inspects the suitcase a guest brought inside via `<ng-content>`.",
    example: "Use `viewChild` for an `<input>` in your own template; use `contentChild` for a custom header passed into a reusable card.",
    code: `inputEl = viewChild<ElementRef<HTMLInputElement>>("searchInput");`,
    trap: "Decorator `@ViewChild` isn't populated until `ngAfterViewInit`; signal `viewChild()` handles this reactively.",
  },
  {
    match: /providedin.*root|hierarchical.*injector|inject\(\)/i,
    def: "`providedIn: 'root'` registers one tree-shakeable singleton for the whole app; providing a service on a component creates a separate instance scoped to that component subtree. `inject()` reads from the current injection context cleanly.",
    story: "`providedIn: 'root'` is the city library shared by everyone; a component-level provider is a private bookshelf inside one classroom.",
    example: "Use `providedIn: 'root'` for Auth/API services, and component-level `providers: [FormWizardStore]` when each modal needs its own isolated state.",
    code: `private api = inject(UserApiService);`,
    trap: "Calling `inject()` inside `ngOnInit` or a `setTimeout` throws NG0203 because it's outside the injection context.",
  },
  {
    match: /switchmap.*mergemap|mergemap.*concatmap|exhaustmap/i,
    def: "`switchMap` cancels the previous inner Observable on new input; `mergeMap` runs all in parallel; `concatMap` queues them one-by-one in order; `exhaustMap` ignores new inputs while one is still running.",
    story: "Waiter (switchMap) tears up old order tickets; Multi-chef (mergeMap) cooks all orders at once; Single-file line (concatMap) finishes one before starting next; Busy clerk (exhaustMap) ignores extra clicks until done.",
    example: "Use `switchMap` for live search, `exhaustMap` for login/submit buttons, and `concatMap` for ordered saves.",
    code: `this.query.valueChanges.pipe(debounceTime(250), switchMap(q => this.api.search(q)))`,
    trap: "Never use `switchMap` for payments or delete requests—fast clicks could cancel an in-flight write.",
  },
  {
    match: /subject.*behaviorsubject|behaviorsubject.*replaysubject/i,
    def: "`Subject` emits only future values to active subscribers; `BehaviorSubject` stores the latest value and emits it immediately to new subscribers; `ReplaySubject(n)` replays the last `n` values; `AsyncSubject` emits only the final value on complete.",
    story: "Subject = live radio (miss what aired earlier). BehaviorSubject = whiteboard showing the latest score. ReplaySubject = DVR replaying the last N plays.",
    example: "Use `BehaviorSubject` (or a `signal`) for current user/filter state, and `Subject` for one-off UI events.",
    code: `private user$ = new BehaviorSubject<User | null>(null);`,
    trap: "Always expose `.asObservable()` instead of the raw `Subject` so external callers can't call `.next()` unexpectedly.",
  },
  {
    match: /onpush|change detection|zone\.js|zoneless/i,
    def: "`Default` checks the component tree on every async event via Zone.js; `OnPush` skips checking a component unless an input reference changes, a local event fires, an `async` pipe emits, or a template Signal updates.",
    story: "`Default` knocks on every apartment door whenever anything happens in the building. `OnPush` puts a 'Do Not Disturb' sign on the door and only opens when mail arrives for that unit.",
    example: "Use `ChangeDetectionStrategy.OnPush` on components and update state immutably or with Signals.",
    code: `@Component({ changeDetection: ChangeDetectionStrategy.OnPush, ... })`,
    trap: "Mutating `items.push(x)` in place doesn't change the array reference, so `OnPush` won't re-render unless you create a new array or use a Signal.",
  },
  {
    match: /signal.*computed.*effect|angular signals|tosignal/i,
    def: "`signal()` holds reactive state; `computed()` derives memoized read-only values; `effect()` runs side effects when read signals change. `toSignal()` bridges an RxJS Observable into a Signal.",
    story: "`signal` is a spreadsheet cell (`A1`), `computed` is a `=SUM(A1:A3)` formula cell that auto-updates, and `effect` is an alarm bell that rings outside the spreadsheet (like saving to localStorage).",
    example: "Use `signal` + `computed` for UI state and derived filters; keep `effect` only for DOM sync, logging, or storage.",
    code: `count = signal(1);\ndoubled = computed(() => this.count() * 2);`,
    trap: "Never use `effect()` to copy one signal into another—use `computed()` instead to avoid extra change-detection cycles.",
  },
  {
    match: /401.*403|403.*401/i,
    def: "401 Unauthorized means the user is not authenticated (missing or expired login/token); 403 Forbidden means the user IS authenticated but lacks permission for that resource.",
    story: "401 = 'Show me your ID badge, I don't know who you are.' 403 = 'I see your badge, John, but you're not allowed in the server room.'",
    example: "On 401, attempt a single token refresh or redirect to `/login`; on 403, show an 'Access Denied' message without logging the user out.",
    code: null,
    trap: "When 5 API calls fail with 401 at once, queue them behind one shared refresh-token request instead of calling `/refresh` 5 times.",
  },
  {
    match: /xss.*csrf|csrf.*xss|domsanitizer/i,
    def: "XSS injects malicious scripts into your page (prevented by Angular's automatic HTML escaping and CSP); CSRF tricks a logged-in user's browser into sending unintended cookie-authenticated requests (prevented by SameSite cookies and CSRF tokens).",
    story: "XSS = sneaking a poisoned note onto the bulletin board so anyone reading it runs evil code. CSRF = tricking a bank teller into cashing a forged check using your active session cookie.",
    example: "Let Angular escape `{{ userInput }}` automatically; never call `bypassSecurityTrustHtml()` on untrusted user strings.",
    code: null,
    trap: "Storing JWTs in `localStorage` exposes them to XSS; HttpOnly + SameSite cookies protect against XSS token theft and CSRF.",
  },
  {
    match: /ssr.*csr|hydration/i,
    def: "CSR sends an empty shell and renders in the browser; SSR renders HTML on the server for fast First Paint and SEO, and Hydration attaches Angular event listeners onto that existing DOM without rebuilding it.",
    story: "CSR is shipping flat-pack furniture you assemble at home. SSR is delivering an already-built house, and Hydration is plugging in the electricity without tearing down the walls.",
    example: "Guard browser-only APIs like `window` or `localStorage` with `afterNextRender()` or `isPlatformBrowser()` in SSR apps.",
    code: null,
    trap: "Rendering `Date.now()` or `Math.random()` differently on server vs client causes hydration mismatch warnings.",
  },
  {
    match: /merge.*rebase|rebase.*merge|revert.*reset/i,
    def: "`git merge` preserves branch history with a merge commit; `git rebase` replays commits linearly on top of the target branch. `git revert` creates a safe new undo commit; `git reset` rewrites local commit history.",
    story: "Merge keeps both timelines visible like two joined rivers; Rebase neatly stacks your sticky notes on top of the latest main page. Revert writes a correction entry in ink; Reset erases pencil marks.",
    example: "Rebase your private feature branch onto `main` before opening a PR; always use `git revert` (never `reset --hard`) on shared branches.",
    code: null,
    trap: "Never rebase a shared branch that teammates have already pulled—it rewrites commit hashes and causes conflicts.",
  },
];

// Sections where code examples are genuinely useful vs conceptual/process/HR
const NO_CODE_GROUPS = new Set([
  "Project & HR",
  "Workflow",
  "System Design",
  "Real-World Scenarios",
]);

const NO_CODE_KEYWORDS = /\b(tell me about|salary|notice period|strengths|weaknesses|five years|career goals|why did you|why should we|comfortable working|current project|your role|how many developers|sprint|deadline|disagreement|negative feedback|git |github|gitlab|jenkins|ci\/cd|semantic versioning|npm ci|branch|merge|rebase|cherry-pick|stash|commit|revert|reset|cors|preflight|401|403|400, 404|502, 503|http and https|xss|csrf|sql injection|httponly|samesite|route guards sufficient|environment variables hide|api secrets)\b/i;

export function buildQuestionEntry(meta, index) {
  const { title, section, group, difficulty } = meta;
  const matched = EXACT_KNOWLEDGE.find((item) => item.match.test(title));
  const needsCode =
    !NO_CODE_GROUPS.has(group) &&
    !NO_CODE_KEYWORDS.test(title) &&
    (matched ? matched.code !== null : /\b(css|html|flex|grid|box|selector|angular|component|directive|pipe|signal|computed|effect|rxjs|switchmap|mergemap|concatmap|exhaustmap|observable|subject|form|validator|route|guard|resolver|http|interceptor|onpush|testbed|fakeasync|closure|hoisting|promise|async|await|debounce|throttle|array|string|object|typeof|null|nan|console\.log|typescript|generic|interface|utility|partial|pick|omit)\b/i.test(title));

  if (matched) {
    return {
      shortAnswer: matched.def,
      detailedAnswer: matched.story,
      practicalExample: `${matched.example} Watch out: ${matched.trap}`,
      codeExample: needsCode ? matched.code : null,
      codeExplanation: needsCode ? `Focused example illustrating ${title.replace(/\?$/, "")}.` : null,
      commonMistakes: [
        matched.trap,
        "Giving a textbook definition without explaining when to use it in a real Angular/frontend app.",
      ],
      followUps: [
        {
          question: `When would you avoid this approach or pick an alternative?`,
          answer: `Evaluate complexity and lifecycle ownership first. ${matched.trap}`,
        },
        {
          question: `How would you test or verify this in a real project?`,
          answer: `Write a focused unit or integration test covering the normal path plus the edge case described above.`,
        },
      ],
      quickRevisionPoints: [
        matched.story.split(".")[0].slice(0, 75),
        `Key rule: ${matched.def.split(".")[0].slice(0, 80)}`,
        `Trap: ${matched.trap.slice(0, 75)}`,
      ],
    };
  }

  // Clean, non-repetitive section-aware fallback for remaining specific questions
  const cleanTitle = title.replace(/[?.!]+$/, "");
  const isDiff = /^what is the difference between (.+?) and (.+)$/i.exec(cleanTitle);
  const isHow = /^how (do you|would you|does|can|to) /i.test(cleanTitle);
  const isFix = /^fix /i.test(cleanTitle);

  let shortAnswer;
  let detailedAnswer;
  let practicalExample;

  if (group === "Project & HR") {
    shortAnswer = `Answer using Context -> Your Action -> Measurable/Observable Result -> Lesson Learned, keeping focus on what you personally built or experienced in ${section.toLowerCase()}.`;
    detailedAnswer = `Think of this like walking a teammate through a real whiteboard diagram of your app: start with the user goal, trace the exact Angular/API piece YOU owned, and finish with one concrete improvement you'd make today.`;
    practicalExample = `Real-world tip: Pick one concrete feature from your actual work—mention the Angular version, state/API flow, and how you tested or verified it before release.`;
  } else if (group === "HR & Managerial") {
    shortAnswer = `Keep your answer direct, honest, and backed by one specific work example rather than generic buzzwords.`;
    detailedAnswer = `Picture a calm coffee chat with your future engineering manager: answer the question in the first 15 seconds, back it up with one real story from your past team, and stay positive and forward-looking.`;
    practicalExample = `Real-world tip: Never badmouth a previous team or guess metrics you can't explain—focus on ownership, collaboration, and continuous learning.`;
  } else if (isFix) {
    shortAnswer = `Reproduce the issue with the smallest input, inspect the root cause in DevTools/tests (${section}), and apply a targeted fix instead of masking the error.`;
    detailedAnswer = `Think like a doctor diagnosing a symptom: don't hand out painkillers (like setTimeout or try/catch) before checking the scan. Isolate the exact state, reference, or lifecycle step causing the bug.`;
    practicalExample = `In practice: Capture the failing state first, fix the underlying binding, subscription, or injector scope, and add a regression test so it never returns.`;
  } else if (isDiff) {
    const [, a, b] = isDiff;
    shortAnswer = `${a} and ${b} solve different needs in ${section}: compare their scope, timing, and trade-offs rather than treating one as universally better.`;
    detailedAnswer = `Whenever an interviewer asks "X vs Y", picture two tools in a toolbox: state what ${a} is built for in 1 line, contrast it with ${b} in 1 line, and name one clear rule for picking between them.`;
    practicalExample = `In practice: Choose ${a} when its lifecycle and simplicity match the task, and switch to ${b} only when you need its specific behavior or control.`;
  } else if (isHow) {
    shortAnswer = `Break "${cleanTitle}" into clear steps: define the contract/input, handle loading or edge states cleanly, and verify the user-visible result.`;
    detailedAnswer = `Picture explaining this step-by-step on a whiteboard: 1) Where does the data enter? 2) How is it transformed or validated? 3) How is cleanup or error recovery handled?`;
    practicalExample = `In a real app: Keep the logic inside a dedicated service or typed helper, handle failure/empty states explicitly, and cover the boundary with a unit test.`;
  } else {
    shortAnswer = `${cleanTitle} is a core ${section} concept used to build predictable, maintainable frontend behavior without hidden side effects.`;
    detailedAnswer = `To recall "${cleanTitle}" quickly in an interview: picture its exact job in the browser or Angular lifecycle, explain it in one plain sentence first, and then give one real example from an app.`;
    practicalExample = `In practice: Apply it where ${section.toLowerCase()} clarity matters most, keep state ownership explicit, and verify edge cases (empty, error, and cleanup).`;
  }

  return {
    shortAnswer,
    detailedAnswer,
    practicalExample,
    codeExample: needsCode ? `// Example: ${cleanTitle}\n// Focus on clear types, explicit state ownership, and cleanup.` : null,
    codeExplanation: needsCode ? `Minimal reference structure for ${cleanTitle}.` : null,
    commonMistakes: [
      `Answering "${cleanTitle}" with only a memorized definition and no practical example.`,
      `Forgetting edge cases such as null/empty inputs, error states, or cleanup.`,
    ],
    followUps: [
      {
        question: `How would you apply "${cleanTitle}" in a production Angular app?`,
        answer: `Keep ownership clear (component for UI, service for shared logic), handle errors/loading explicitly, and add a focused test.`,
      },
      {
        question: `What common bug or pitfall is related to "${cleanTitle}"?`,
        answer: `Skipping boundary validation, mutating shared references, or forgetting cleanup when a component or request ends.`,
      },
    ],
    quickRevisionPoints: [
      section,
      difficulty,
      needsCode ? "Code helpful" : "Conceptual / Practical",
    ],
  };
}
