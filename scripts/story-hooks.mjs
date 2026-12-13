// Memorable everyday stories and 1-line memory hooks for interview concepts.
// Each entry pairs a vivid real-world mental picture with a short chip label.

const EXACT_STORIES = new Map([
  // HTML5 & Browser
  ["semantic landmarks and sectioning", {
    chip: "Story: Printed signs on library rooms",
    story: "Imagine a huge library where every shelf and door has blank white tape (<div>). You can look around and guess where things are, but a blind visitor asking a guide where the main reading room is gets stuck. Tags like <main>, <nav>, <header>, and <footer> are the printed signs on the doors.",
  }],
  ["form semantics and native validation", {
    chip: "Story: Airport check-in kiosk vs security gate",
    story: "Native HTML validation (required, type='email') is the airport check-in kiosk that politely catches a missing passport field right away. Server validation is the actual security gate—you never skip the gate just because the kiosk checked your ticket.",
  }],
  ["HTML input types and autocomplete", {
    chip: "Story: Smart waiter handing the right keypad",
    story: "Setting type='email', type='tel', or autocomplete='email' is like a waiter handing a phone user the exact calculator or keyboard they need before they even type. Using type='number' for a postal code is like using a calculator for a house number—it strips leading zeros like 07030!",
  }],
  ["accessible names and relationships", {
    chip: "Story: Name tag + allergy note",
    story: "An accessible name (<label> or aria-labelledby) is a person's name tag ('Email'). aria-describedby is the extra sticky note underneath ('Must be at least 8 characters'). Without a name tag, a screen reader just hears 'text box' and has no clue what to type.",
  }],
  ["document metadata and search visibility", {
    chip: "Story: Book cover and chapter title",
    story: "Search engines are busy librarians scanning thousands of books a second. A clear <title>, meta description, and <h1> are the book cover and chapter title—if every page says 'Home' or renders an empty shell before JS loads, the librarian puts your book in the wrong pile.",
  }],
  ["DOM parsing and rendering pipeline", {
    chip: "Story: Blueprint -> Paint -> Glass",
    story: "The browser builds the DOM (walls) and CSSOM (paint colors), measures every room (Layout), paints the walls (Paint), and slides glass layers on screen (Composite). Changing layout width inside a loop forces the crew to re-measure the whole house over and over (layout thrashing).",
  }],
  ["browser storage and persistence", {
    chip: "Story: Sticky note vs Locker vs Filing cabinet",
    story: "sessionStorage is a sticky note for one browser tab that disappears when you close it. localStorage is a small desk drawer that stays across reloads. IndexedDB is a big filing cabinet for structured offline data. Never put house keys (secrets/tokens) in an unlocked drawer anyone with JS can open.",
  }],
  ["history, fetch, and observer APIs", {
    chip: "Story: Security camera only waking when someone enters",
    story: "Polling scroll position every pixel is like staring out the window non-stop. IntersectionObserver is a motion-sensor camera that only taps your shoulder when an element actually enters the screen—and Fetch is a courier who still hands you a sealed envelope even if the server wrote '404' inside (so always check response.ok!).",
  }],

  // CSS
  ["cascade, specificity, and layers", {
    chip: "Story: Boss vs Manager vs Sticky Note",
    story: "CSS rules settle ties like an office chain of command: !important shouts loudest, inline styles sit closest to the desk, IDs outrank classes, and later rules break ties. Adding extra IDs just to win one style battle is like bringing the CEO into every small argument.",
  }],
  ["box sizing and containing blocks", {
    chip: "Story: Frame measured from outside vs inside",
    story: "With content-box, adding padding makes a 200px box swell to 240px and break your row. With border-box, 200px means the outer picture frame stays 200px and padding grows inward—no math surprises.",
  }],
  ["Flexbox alignment and sizing", {
    chip: "Story: Train cars on a single track",
    story: "Flexbox arranges items along one single track (either a row or a column) and decides how extra seat space is shared. When you need both rows AND columns lined up like a chessboard, switch to CSS Grid.",
  }],
  ["CSS Grid track sizing", {
    chip: "Story: Bookshelf with adjustable dividers",
    story: "CSS Grid builds a two-dimensional bookshelf first, then places cards into the slots. Using minmax(0, 1fr) keeps a long unbroken URL from pushing the wooden divider out of place.",
  }],
  ["responsive breakpoints and fluid units", {
    chip: "Story: Tailor fitting clothes to the person, not a phone model",
    story: "Hardcoding breakpoints for 'iPhone' or 'iPad' is like tailoring suits only for 3 exact heights. Instead, stretch the browser until the layout actually starts looking cramped—and put your breakpoint right there.",
  }],
  ["positioning, stacking, and overflow", {
    chip: "Story: Transparent plastic folders in a binder",
    story: "A stacking context is a sealed plastic folder. Even if a tooltip inside Folder A has z-index: 9999, if Folder A sits behind Folder B (z-index: 2), that tooltip can never jump above Folder B.",
  }],
  ["pseudo-classes, pseudo-elements, and motion", {
    chip: "Story: Highlighter vs Margin doodle",
    story: "Pseudo-classes (:hover, :focus-visible) highlight an element when its state changes. Pseudo-elements (::before, ::after) draw tiny decorative icons in the margin without cluttering HTML—and animating transform/opacity glides smoothly on the GPU.",
  }],
  ["custom properties, BEM, and style boundaries", {
    chip: "Story: Paint swatch book for the whole house",
    story: "CSS custom properties (--brand-blue) are one shared paint swatch book: change the swatch once and every room updates live at runtime, without hunting through 50 files.",
  }],

  // JavaScript Fundamentals
  ["lexical scope and the temporal dead zone", {
    chip: "Story: Locked gift box before midnight",
    story: "With let and const, JavaScript reserves the gift box at the start of the block, but keeps it locked in the Temporal Dead Zone until the line where you declare it. Trying to peek inside early throws a ReferenceError.",
  }],
  ["hoisting and declaration behavior", {
    chip: "Story: Seating chart prepared before the party",
    story: "Before running code line by line, JS scans the room: function declarations get their full seat and meal ready immediately, var gets an empty chair labeled 'undefined', and let/const wait behind a velvet rope until their line runs.",
  }],
  ["closures and lexical environments", {
    chip: "Story: Function carrying a private backpack",
    story: "Think of an outer function packing a school backpack for its inner function. Even after the outer function finishes and leaves, the inner function still carries that backpack everywhere and can read or update the variables inside it.",
  }],
  ["this binding and arrow functions", {
    chip: "Story: Caller ID vs Permanent tattoo",
    story: "For a regular function, 'this' is like Caller ID—it depends on whoever called it (obj.fn() vs detached fn()). An arrow function has no dynamic 'this'; it permanently tattoos the 'this' from the room where it was born.",
  }],
  ["prototype chains and inheritance", {
    chip: "Story: Asking Dad if you don't know",
    story: "When you ask an object for a property it doesn't own, JavaScript walks up the prototype chain—like asking your parent, then grandparent—until it finds the answer or hits null.",
  }],
  ["array/object identity and copying", {
    chip: "Story: Photocopying only the cover page",
    story: "Assigning `b = a` just gives two people keys to the same house. Spread `{ ...a }` copies the top floor, but any nested object inside is still a shared doorway to the old room—use structuredClone or copy nested levels explicitly.",
  }],
  ["coercion, equality, and truthiness", {
    chip: "Story: Strict bouncer vs Friendly translator",
    story: "Strict equality (===) is a strict bouncer: '5' and 5 have different IDs, so no entry. Loose equality (==) tries to translate strings into numbers behind your back, leading to weird surprises like [] == false.",
  }],
  ["map, filter, reduce, and destructuring", {
    chip: "Story: Assembly line: Pick -> Transform -> Pack",
    story: "Think of an assembly line: filter() picks which boxes stay on the belt, map() repaints every box one-for-one (same length), and reduce() packs all boxes into one final summary value.",
  }],

  // Advanced JS
  ["execution contexts and the call stack", {
    chip: "Story: Stack of dinner plates",
    story: "The call stack is a stack of plates: each function call puts a new plate on top, and only the top plate finishes and leaves before the one underneath can continue. Infinite recursion keeps piling plates until the stack tips over.",
  }],
  ["event loop and task queues", {
    chip: "Story: VIP line (Microtasks) vs Regular line (Timers)",
    story: "After finishing the current script, the event loop ALWAYS clears the entire VIP line (Promise microtasks) before letting even one person from the regular line (setTimeout) step up to the counter.",
  }],
  ["promises and async/await", {
    chip: "Story: Restaurant pager buzzer",
    story: "A Promise is a restaurant pager: you don't freeze at the counter blocking the whole line—you take the pager and sit down. `await` simply pauses *that one async function* until the pager buzzes.",
  }],
  ["error propagation and cancellation", {
    chip: "Story: Hanging up the phone with AbortController",
    story: "Leaving a page without aborting an HTTP call is like walking away from a phone call while the other person is still talking. Passing an AbortSignal lets you hang up cleanly when the user moves on.",
  }],
  ["call, apply, bind, and currying", {
    chip: "Story: Call now, Apply array, Bind for later",
    story: "`call` and `apply` lend an object as `this` and run the function right now (Comma args for Call, Array for Apply). `bind` creates a saved copy with `this` locked in so you can hand it to a button click later.",
  }],
  ["debouncing and throttling", {
    chip: "Story: Elevator door vs Metronome",
    story: "Debounce is an elevator door: every time someone walks up (keystroke), the timer resets; it only closes after nobody shows up for 300ms. Throttle is a metronome: no matter how fast you tap, it fires at most once every 300ms.",
  }],
  ["event propagation and delegation", {
    chip: "Story: One receptionist for 100 office doors",
    story: "Instead of hiring 100 security guards for 100 list items, event delegation puts ONE guard at the main lobby (parent `<ul>`). Because clicks bubble up, the lobby guard checks `event.target` to see which room was clicked.",
  }],
  ["modules, iterators, generators, and workers", {
    chip: "Story: Main chef vs Prep cook in another kitchen",
    story: "Heavy CPU math on the main thread freezes the UI like a chef chopping 10,000 onions at the cash register. A Web Worker moves that chopping to a separate back kitchen so the front counter stays silky smooth.",
  }],

  // TypeScript
  ["inference, strict mode, and nullability", {
    chip: "Story: Seatbelt alarm before you drive",
    story: "Strict null checks force you to handle `null` and `undefined` at compile time—like a seatbelt alarm that beeps in your driveway instead of letting you discover a missing brake on the highway.",
  }],
  ["interfaces, aliases, and structural typing", {
    chip: "Story: Duck test — shape matters, not label",
    story: "TypeScript uses structural typing (the duck test): if two objects have the exact same properties and types, TypeScript treats them as compatible even if their interface names are different.",
  }],
  ["generics and constraints", {
    chip: "Story: Clear label-maker for reusable boxes",
    story: "A generic `<T>` is a clear storage box that remembers what you put inside. Unlike `any` (a black box where TypeScript forgets everything), `<T>` keeps full autocomplete from input to output.",
  }],
  ["union narrowing and type guards", {
    chip: "Story: Sorting mail before opening it",
    story: "A union (`string | number`) is a sealed envelope that could hold either. Checking `typeof x === 'string'` or checking a `kind` tag is how you prove to TypeScript which type is inside before using string methods.",
  }],
  ["utility and mapped types", {
    chip: "Story: Cookie cutters on an existing type",
    story: "`Partial<User>`, `Pick<User, 'id'>`, and `Omit<User, 'password'>` are cookie cutters that reshape your existing `User` type for edit forms or API payloads without copying fields by hand.",
  }],
  ["unknown, any, never, and void", {
    chip: "Story: Locked parcel (unknown) vs No-rules pass (any)",
    story: "`any` turns off TypeScript's safety guard completely. `unknown` says 'we don't know what's in this box yet, so check it first before opening.' `never` marks branches that can't possibly happen.",
  }],

  // Angular Core
  ["workspace, CLI, and project structure", {
    chip: "Story: Factory blueprint for every developer",
    story: "angular.json and the Angular CLI keep every developer building, testing, and bundling with the exact same factory settings instead of custom fragile scripts.",
  }],
  ["standalone bootstrapping and imports", {
    chip: "Story: Self-contained food truck vs Big mall",
    story: "Old NgModule apps were like a big shopping mall where everything had to register at the mall office. Standalone components are self-contained food trucks—each component brings only the pipes and directives it actually uses.",
  }],
  ["component metadata and template compilation", {
    chip: "Story: Recipe card turned into fast instructions",
    story: "The `@Component` decorator is the recipe card telling Angular the HTML selector, template, and dependencies so the compiler turns it into fast, type-checked DOM instructions at build time.",
  }],
  ["interpolation, property, event, and two-way binding", {
    chip: "Story: Display screen, wire in, doorbell out",
    story: "`{{ value }}` and `[prop]` send data **to** the screen; `(click)` listens for user actions coming **back**; `[(ngModel)]` is a two-way walkie-talkie for simple editable inputs.",
  }],
  ["lifecycle hooks and render timing", {
    chip: "Story: Born -> Inputs ready -> Painted -> Cleaned up",
    story: "Think of a component's life like a stage play: constructor sets up injections, `ngOnInit` runs once inputs are ready, `afterNextRender` touches the painted DOM safely, and `DestroyRef` cleans up when leaving the stage.",
  }],
  ["inputs, outputs, and component communication", {
    chip: "Story: Kitchen toaster (input in, ding out)",
    story: "A child component is like a kitchen toaster: you put bread in from the top (`input()`), and when it's ready it pops up with a *ding!* (`output()`). It never reaches into your fridge to mutate your groceries directly.",
  }],
  ["ViewChild, ContentChild, and host APIs", {
    chip: "Story: Own furniture vs Guest's suitcase",
    story: "`viewChild` looks inside the component's own template (its own furniture). `contentChild` looks at projected `<ng-content>` passed in by the parent (a guest's suitcase).",
  }],

  // Angular Directives & Pipes
  ["structural directives and view containers", {
    chip: "Story: Stage crew adding or removing props",
    story: "Structural directives don't just hide elements with CSS—they ask Angular's `ViewContainerRef` stage crew to actually add or remove DOM blocks when conditions change.",
  }],
  ["modern @if, @for, and @switch", {
    chip: "Story: Barcode tracking on every list item",
    story: "Built-in `@if` and `@for (...; track item.id)` replace clunky `*ngIf`/`*ngFor`. Requiring `track` is like putting a barcode on every row so Angular updates only the changed item instead of rebuilding the whole list.",
  }],
  ["pure and impure pipes", {
    chip: "Story: Cached stamp vs Recalculate every blink",
    story: "A **pure pipe** remembers its last input and skips recalculating unless the input reference changes. An **impure pipe** re-runs on every single change detection cycle—even mouse moves—making big lists lag.",
  }],
  ["AsyncPipe and subscription ownership", {
    chip: "Story: Auto-unsubscribe butler",
    story: "Subscribing manually in TypeScript and forgetting `unsubscribe()` leaks memory like leaving a tap running. `async` pipe (or `takeUntilDestroyed()`) turns the tap off automatically when the component is destroyed.",
  }],

  // Angular DI
  ["providedIn and provider scopes", {
    chip: "Story: City library vs Classroom shelf",
    story: "`providedIn: 'root'` puts one shared service in the city library—every component gets the same singleton. Providing a service on a component puts a fresh copy on that classroom's own shelf, destroyed when the component dies.",
  }],
  ["hierarchical injectors and resolution", {
    chip: "Story: Looking in your pocket, then backpack, then house",
    story: "When a component asks for a service via `inject()`, Angular checks the component's own injector first, then walks up parent components, and finally checks the root injector—stopping at the first match.",
  }],
  ["InjectionToken and runtime values", {
    chip: "Story: Labeled key hook for plain values",
    story: "Classes can be looked up by their class name, but a plain string like an API URL or config object has no runtime class—`InjectionToken` creates a unique, typed key hook for Angular DI to look it up.",
  }],
  ["constructor injection and inject()", {
    chip: "Story: Asking DI directly inside the setup phase",
    story: "`inject()` lets components, functions, guards, and interceptors grab dependencies cleanly without giant constructor parameter lists—as long as it runs inside an injection context.",
  }],

  // Angular Routing
  ["route configuration and RouterOutlet", {
    chip: "Story: Picture frame swapping paintings by URL",
    story: "`<router-outlet>` is an empty picture frame on the page: as the URL changes, Angular's router swaps the matching component painting into that frame without reloading the browser.",
  }],
  ["lazy loading and preloading", {
    chip: "Story: Downloading only Chapter 1 first",
    story: "Instead of forcing every visitor to download a 500-page manual on the login screen, `loadComponent` / `loadChildren` downloads heavy admin or settings pages only when the user actually clicks them.",
  }],
  ["guards, authentication, and authorization", {
    chip: "Story: Velvet rope at the door, NOT the bank vault",
    story: "A route guard is a polite velvet rope guiding logged-out users to `/login`. It improves UX, but real security lives on the backend—never rely on a frontend guard alone to protect sensitive data.",
  }],

  // Angular Forms
  ["template-driven versus reactive forms", {
    chip: "Story: Quick notepad vs Structured ledger",
    story: "Template-driven forms (`ngModel`) are great for a simple 2-field login box. Reactive forms (`FormGroup`, `FormControl`) shine when you need dynamic fields, cross-field rules, and easy unit testing.",
  }],
  ["ControlValueAccessor and reusable controls", {
    chip: "Story: Universal power adapter for custom inputs",
    story: "`ControlValueAccessor` is a power adapter: it lets your custom star-rating or date-picker component plug straight into Angular's `formControlName` and `ngModel` just like a native `<input>`.",
  }],

  // RxJS
  ["observable execution and subscriptions", {
    chip: "Story: Unread recipe vs Cooking on demand",
    story: "An Observable is lazy like a recipe on paper—nothing happens until someone calls `.subscribe()` (starts cooking). Each subscriber gets its own independent stream unless shared.",
  }],
  ["Subject, BehaviorSubject, ReplaySubject, AsyncSubject", {
    chip: "Story: Live radio vs Sticky last message vs DVR",
    story: "`Subject` is live radio (miss what aired before you tuned in). `BehaviorSubject` holds the latest value on a whiteboard so new joiners get it immediately. `ReplaySubject(n)` is a DVR replaying the last `n` values.",
  }],
  ["switchMap, mergeMap, concatMap, exhaustMap", {
    chip: "Story: Waiter, Multi-chef, Single-file line, Ignore-while-busy",
    story: "- `switchMap`: Waiter tears up old order when a new one arrives (best for search).\n- `mergeMap`: All orders cook in parallel (fast, order not guaranteed).\n- `concatMap`: Orders line up one-by-one in strict order.\n- `exhaustMap`: Ignores extra clicks until the current request finishes (best for Save/Login buttons!).",
  }],
  ["debounceTime and distinctUntilChanged", {
    chip: "Story: Wait for pause + Skip duplicate question",
    story: "`debounceTime(300)` waits until the user stops typing for 300ms. `distinctUntilChanged()` checks if the word actually changed (so pressing Shift or arrow keys doesn't fire the exact same search twice).",
  }],
  ["error handling, retry, and recovery", {
    chip: "Story: Catching the drop inside switchMap, not outside",
    story: "If an RxJS stream errors out, it dies permanently. Put `catchError` *inside* `switchMap` around the HTTP call so one failed search recovers gracefully and keeps the search box alive.",
  }],
  ["multicasting and shareReplay", {
    chip: "Story: One TV broadcast instead of 3 phone calls",
    story: "If 3 template `async` pipes subscribe to the same `http.get()`, Angular makes 3 duplicate API calls. Adding `shareReplay({ bufferSize: 1, refCount: true })` makes one call and shares the result.",
  }],
  ["teardown, takeUntil, and Angular integration", {
    chip: "Story: Turning off the faucet when leaving the room",
    story: "Use `takeUntilDestroyed()` or the `async` pipe so open interval/WebSocket subscriptions automatically close when the component leaves the screen—preventing silent memory leaks.",
  }],

  // HTTP & API
  ["functional interceptors and request policy", {
    chip: "Story: Airport customs checkpoint for every HTTP call",
    story: "An HTTP interceptor is a central checkpoint that every outgoing request and incoming response passes through—ideal for adding auth headers to your API URL or catching 401 errors in one place.",
  }],
  ["authentication tokens and origin boundaries", {
    chip: "Story: Only show your badge inside your own building",
    story: "Never blindly attach a Bearer token to every `http.get(url)`—an interceptor should check that the URL belongs to your trusted API origin first so a third-party URL never receives your token.",
  }],

  // Change Detection & Signals
  ["default change detection and tree traversal", {
    chip: "Story: Knocking on every door in the building",
    story: "With Default change detection, clicking one button makes Angular walk down the entire component tree checking every binding—like knocking on every apartment door to see who ordered pizza.",
  }],
  ["OnPush inputs and events", {
    chip: "Story: Do Not Disturb sign until mail arrives",
    story: "`ChangeDetectionStrategy.OnPush` puts a 'Do Not Disturb' sign on a component. Angular only checks it when an `@Input` reference changes, an event fires inside it, an `async` pipe emits, or a Signal read in its template updates.",
  }],
  ["Zone.js and NgZone", {
    chip: "Story: Motion sensor wired to every browser event",
    story: "Zone.js wraps `setTimeout`, clicks, and Promises so Angular automatically knows something happened. Running high-frequency mousemove/scroll code via `runOutsideAngular()` avoids waking Angular 60 times a second.",
  }],
  ["signal and WritableSignal updates", {
    chip: "Story: Smart spreadsheet cell that knows who reads it",
    story: "A Signal is a reactive box holding a value—just like a spreadsheet cell (`A1`). Any template or `computed()` reading `A1` automatically knows when `A1` changes without walking the whole tree.",
  }],
  ["computed derivation and memoization", {
    chip: "Story: Auto-updating total cell (=SUM)",
    story: "`computed(() => price() * qty())` is a read-only formula cell: it caches its answer, never recomputes until `price` or `qty` changes, and stays 100% pure with no side effects.",
  }],
  ["effect timing, cleanup, and side effects", {
    chip: "Story: Alarm bell that rings outside the spreadsheet",
    story: "Use `computed()` to calculate values and `effect()` ONLY when you need to cross into the outside world—like saving to `localStorage`, logging analytics, or syncing a chart library.",
  }],
  ["signals versus RxJS", {
    chip: "Story: Current state (Signals) vs Events over time (RxJS)",
    story: "Signals are best for **synchronous current state** (is the modal open? filtered list). RxJS is best for **async timing & cancellation** (debounced search, WebSockets, racing HTTP calls)—and `toSignal()` connects them cleanly.",
  }],

  // Performance, Security, Testing, SSR
  ["XSS, sanitization, and unsafe innerHTML", {
    chip: "Story: Checking packages before letting them inside",
    story: "Angular escapes template bindings automatically so `<script>` tags render as harmless text. Calling `bypassSecurityTrustHtml` on untrusted user text disables the guard and opens an XSS hole.",
  }],
  ["CSRF, cookies, and same-site policy", {
    chip: "Story: Forged check mailed using your logged-in browser",
    story: "Browsers automatically attach cookies to requests. CSRF happens when an evil site tricks your browser into sending a request to your bank using your active cookie—stopped with `SameSite` cookies and CSRF tokens.",
  }],
  ["CSR, SSR, and prerendering", {
    chip: "Story: Empty DIY kit (CSR) vs Ready-plated meal (SSR)",
    story: "In CSR, the server sends an empty `<app-root>` and the browser builds the page after JS loads. In SSR, the server sends ready-made HTML immediately (fast First Paint + SEO), then Angular hydrates it with event listeners.",
  }],
  ["hydration and DOM reuse", {
    chip: "Story: Plugging wiring into an already-built house",
    story: "Hydration lets Angular attach click handlers and state onto the HTML the server already sent—instead of tearing down the whole screen and rebuilding it from scratch.",
  }],
  ["hydration mismatch diagnosis", {
    chip: "Story: Two blueprints that don't match",
    story: "If the server renders `Date.now()` or skips an `if (window)` block and the browser renders something different, Angular spots a mismatch and has to repair or re-render the DOM.",
  }],
]);

const OUTPUT_STORIES = [
  {
    chip: "Story: Empty chair labeled 'undefined' for var",
    story: "JavaScript creates `var` variables at the start of the function with an empty placeholder (`undefined`), before the `=` assignment line actually runs—so logging above the assignment prints `undefined`.",
  },
  {
    chip: "Story: Velvet rope (TDZ) before const/let line",
    story: "`const` and `let` belong to the block from the top, but JavaScript keeps them behind a velvet rope (Temporal Dead Zone) until their line runs. Reading early throws `ReferenceError`.",
  },
  {
    chip: "Story: One shared var backpack for the whole loop",
    story: "With `var`, all callbacks created inside the `for` loop share the **exact same** variable after the loop finishes, so they all print the final limit. Changing `var` to `let` gives each iteration its own fresh backpack.",
  },
  {
    chip: "Story: Detached remote pointed with .call(obj)",
    story: "When you copy `obj.read` into a standalone variable, it forgets its owner (`this`). Using `.call(obj)` hands the object back as `this` for that single call.",
  },
  {
    chip: "Story: Plus loves strings, Minus loves numbers",
    story: "`-` always converts both sides to numbers (`'8' - 2 = 6`). `+` prefers string gluing if either side is a string (`'8' + 2 = '82'`). `===` refuses to guess and checks both type and value.",
  },
  {
    chip: "Story: Sync first -> VIP Promises -> Regular Timers",
    story: "Synchronous `console.log` runs immediately, then ALL Promise `.then()` microtasks (VIP line) drain completely, and only then does `setTimeout(..., 0)` (regular timer line) run.",
  },
  {
    chip: "Story: Empty parking spot vs Parked 'undefined' car",
    story: "A sparse array hole `[1, , 3]` is an empty lot with no property at index 1, so `.map()` skips right over it while `.length` still counts all 3 spots.",
  },
  {
    chip: "Story: Two keys to one house vs Building a neighbor",
    story: "`alias = source` copies the key to the same object, so changing `alias` changes `source`. `{ ...source }` builds a separate shallow copy, so changing `copy.count` leaves `source.count` untouched.",
  },
  {
    chip: "Story: Careless OR (||) vs Careful Nullish (??) clerk",
    story: "Think of a hotel clerk seeing `0` extra pillows: `||` treats `0` as 'empty/falsy' and replaces it with the fallback `4`; `??` only replaces `null` or `undefined`, so it respects `0`.",
  },
  {
    chip: "Story: Deleting your sticky note reveals the original rule",
    story: "Setting `user.role` puts an own sticky note on `user` covering the prototype's value. Calling `delete user.role` peels off the sticky note, so reading `user.role` falls back to the prototype again.",
  },
];

export function getStoryHook(topic, category) {
  const exact = EXACT_STORIES.get(topic.term);
  if (exact) return exact;

  // Smart fallback story tailored to the topic & category so none feel generic
  const cleanTerm = topic.term.replace(/^[a-z]/, (c) => c.toUpperCase());
  return {
    chip: `Memory hook: ${cleanTerm}`,
    story: `Picture ${topic.term} as a clear contract in ${category.name}: ${topic.fact.charAt(0).toLowerCase() + topic.fact.slice(1).replace(/[.!?]+$/, "")}. When you forget the details in an interview, just remember its main job: ${topic.use.charAt(0).toLowerCase() + topic.use.slice(1).replace(/[.!?]+$/, "")}.`,
  };
}

export function getOutputStoryHook(caseIndex) {
  return OUTPUT_STORIES[caseIndex % OUTPUT_STORIES.length];
}
