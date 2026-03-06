# Design Document: Chinese Character Review

## Overview

A web-based application that helps children review Chinese characters, words, and sentences through an interactive hear-draw-recognize-validate loop. The user hears a review entry's pronunciation, draws the corresponding characters on a canvas (one cell per character), and the app uses handwriting recognition to check if the drawn text matches the expected entry. The app tracks progress across a review session and displays a summary at the end.

The application is built as a single-page web app using vanilla HTML, CSS, and JavaScript (no framework). It uses the Web Speech API (`SpeechSynthesis`) for pronunciation, an HTML5 `<canvas>` for drawing, and a cloud-based handwriting recognition API (Google Cloud Vision or similar) for character recognition.

### Key Design Decisions

- **No framework**: The app is simple enough that vanilla JS keeps the bundle size zero and avoids build tooling complexity.
- **Web Speech API for audio**: Provides Chinese pronunciation without hosting audio files. Pinyin text is the fallback when speech synthesis is unavailable.
- **Canvas API for drawing**: Native browser support for mouse and touch input with no dependencies.
- **Multi-cell canvas layout**: For multi-character words and sentences, the Drawing_Canvas renders one drawing cell per character. This guides the child to draw each character individually and simplifies recognition.
- **External handwriting recognition**: Character recognition from raw pixel data is a hard ML problem. Delegating to a cloud API (e.g., Google Cloud Vision API's `DOCUMENT_TEXT_DETECTION`) is the pragmatic choice. The recognizer returns a multi-character text string.
- **JSON for review list**: Simple, widely understood format for the input data.
- **Full-text validation**: The Validator compares the complete recognized text string against the full expected Chinese text of the Review_Entry, rather than character-by-character comparison.

## Architecture

```mermaid
graph TD
    A[Review List JSON] -->|parse| B[Parser]
    B --> C[Review Session Controller]
    C -->|current entry| D[Audio Player]
    C -->|enable canvas with char count| E[Drawing Canvas]
    E -->|submit combined image| F[Character Recognizer]
    F -->|recognized text| G[Validator]
    G -->|result| C
    C -->|track| H[Progress Tracker]
    H -->|session end| I[Summary View]
    C -->|restart| C
```

The architecture follows a simple controller pattern:

1. **Parser** reads and validates the Review_List JSON. It accepts entries containing single characters, multi-character words, or sentences.
2. **Review Session Controller** orchestrates the flow: advancing through entries, coordinating audio playback, canvas state, recognition, and validation.
3. **Audio Player** uses `SpeechSynthesis` to pronounce the current Review_Entry's Chinese text.
4. **Drawing Canvas** renders one drawing cell per character in the current entry and captures user strokes via mouse/touch events on HTML5 canvas elements.
5. **Character Recognizer** sends the combined canvas image to an external API and returns the best-matching text as a string of one or more characters.
6. **Validator** compares the full recognized text against the expected Chinese text of the current Review_Entry.
7. **Progress Tracker** accumulates correct/incorrect results and produces the session summary.

## Components and Interfaces

### Parser

```typescript
interface ReviewEntry {
  text: string;   // Chinese text: a single character (e.g. "你"), word (e.g. "你好"), or sentence (e.g. "你好吗")
  pinyin: string;  // Pinyin romanization, e.g. "nǐ", "nǐ hǎo", "nǐ hǎo ma"
}

interface ParseResult {
  success: true;
  entries: ReviewEntry[];
}

interface ParseError {
  success: false;
  error: string;
}

function parseReviewList(input: string): ParseResult | ParseError;
function prettyPrintReviewList(entries: ReviewEntry[]): string;
```

The parser accepts all three forms of Chinese text: single characters, multi-character words, and sentences. Validation ensures each entry has both `text` and `pinyin` fields, and that the list is non-empty.

### Audio Player

```typescript
interface AudioPlayer {
  play(text: string): Promise<void>;
  replay(): Promise<void>;
  isAvailable(): boolean;
}
```

When `isAvailable()` returns `false`, the UI falls back to displaying pinyin text. The `play()` method accepts the full Chinese text of a Review_Entry (character, word, or sentence).

### Drawing Canvas

```typescript
interface DrawingCanvas {
  enable(characterCount: number): void;  // Sets up N drawing cells, one per character
  disable(): void;
  clear(): void;                          // Clears all drawing cells
  getCellCount(): number;
  getImageData(): ImageData;              // Combined image from all cells
  toDataURL(): string;                    // Combined image as data URL
  onSubmit(callback: (imageData: string) => void): void;
}
```

When `enable(characterCount)` is called, the canvas creates `characterCount` drawing cells arranged horizontally. For a single character, one cell is shown. For a word like "你好", two cells appear. For a sentence like "你好吗", three cells appear. Each cell accepts independent drawing input. On submit, all cells are combined into a single image for recognition.

### Character Recognizer

```typescript
interface RecognitionResult {
  success: true;
  text: string;  // Recognized text, one or more characters
}

interface RecognitionFailure {
  success: false;
  error: string;
}

function recognizeCharacters(imageData: string): Promise<RecognitionResult | RecognitionFailure>;
```

The recognizer returns a multi-character text string. For a single-character entry, the result is a single character. For words or sentences, the result is the full recognized text.

### Validator

```typescript
interface ValidationResult {
  isCorrect: boolean;
  expected: string;   // Full expected Chinese text
  recognized: string; // Full recognized text
}

function validateText(recognized: string, expected: string): ValidationResult;
```

The Validator compares the full recognized text against the full expected text of the Review_Entry. A match requires exact string equality.

### Progress Tracker

```typescript
interface SessionProgress {
  total: number;
  correct: number;
  incorrect: number;
  incorrectEntries: ReviewEntry[];
}

interface ProgressTracker {
  record(entry: ReviewEntry, isCorrect: boolean): void;
  getSummary(): SessionProgress;
  reset(): void;
}
```

### Review Session Controller

```typescript
interface ReviewSession {
  start(entries: ReviewEntry[]): void;
  getCurrentEntry(): ReviewEntry;
  getCurrentIndex(): number;
  advance(): void;
  isComplete(): boolean;
  restart(): void;
  getProgress(): SessionProgress;
}
```

## Data Models

### Review List Input Format (JSON)

```json
[
  { "text": "你", "pinyin": "nǐ" },
  { "text": "你好", "pinyin": "nǐ hǎo" },
  { "text": "你好吗", "pinyin": "nǐ hǎo ma" }
]
```

Each entry is an object with two required fields:
- `text` (string): Chinese text — a single character, a multi-character word, or a sentence
- `pinyin` (string): The pinyin romanization of the text

### Session State

```typescript
interface SessionState {
  entries: ReviewEntry[];
  currentIndex: number;
  results: Array<{ entry: ReviewEntry; isCorrect: boolean }>;
}
```

The session state is held in memory only (no persistence across page reloads). The `currentIndex` advances after each validation. When `currentIndex === entries.length`, the session is complete.

### UI State

```typescript
type AppPhase =
  | "loading"       // Parsing review list
  | "listening"     // Audio playing, canvas disabled
  | "drawing"       // Canvas enabled with cells, waiting for user input
  | "recognizing"   // Submitted, waiting for recognition API
  | "result"        // Showing correct/incorrect feedback
  | "summary";      // Session complete, showing results
```


## Correctness Properties

*A property is a characteristic or behavior that should hold true across all valid executions of a system — essentially, a formal statement about what the system should do. Properties serve as the bridge between human-readable specifications and machine-verifiable correctness guarantees.*

### Property 1: Parse–PrettyPrint Round Trip

*For any* valid Review_List JSON string (containing entries with single characters, multi-character words, or sentences), parsing it into `ReviewEntry[]`, then pretty-printing back to a string, then parsing again, SHALL produce a list of `ReviewEntry` objects equivalent to the first parse result.

**Validates: Requirements 1.1, 1.2, 1.5, 1.6**

### Property 2: Parser Rejects Missing Fields

*For any* Review_List where at least one entry has a required field (`text` or `pinyin`) removed, the parser SHALL return an error whose message contains the index of the invalid entry and the name of the missing field.

**Validates: Requirements 1.3**

### Property 3: Advancing Triggers Audio for Current Entry

*For any* Review_Session with multiple Review_Entries, when the session advances to a new entry, the Audio_Player SHALL be called with the Chinese text of that new current entry.

**Validates: Requirements 2.2, 2.3**

### Property 4: Pinyin Fallback When Audio Unavailable

*For any* Review_Entry, when the Audio_Player reports unavailability, the UI state SHALL contain the pinyin of the current Review_Entry as the displayed prompt.

**Validates: Requirements 2.4**

### Property 5: Canvas Enabled After Audio

*For any* Review_Entry in a Review_Session, after the Audio_Player completes playback, the Drawing_Canvas SHALL transition to the enabled state.

**Validates: Requirements 3.1**

### Property 6: Cell Count Equals Character Count

*For any* Review_Entry with Chinese text of length N, when the Drawing_Canvas is enabled for that entry, it SHALL display exactly N drawing cells.

**Validates: Requirements 3.2, 3.3**

### Property 7: Clear Canvas Produces Blank State

*For any* Drawing_Canvas state (regardless of strokes drawn across any number of cells), invoking `clear()` SHALL result in a canvas whose pixel data is identical to a freshly initialized blank canvas with the same cell count.

**Validates: Requirements 3.5**

### Property 8: Validator Correctness

*For any* two Chinese text strings `recognized` and `expected`, the Validator SHALL return `isCorrect: true` if and only if `recognized === expected`, and SHALL always populate both `expected` and `recognized` fields in the result.

**Validates: Requirements 5.1**

### Property 9: Session State Advances on Validation Result

*For any* Review_Session at index `i` with a validation result, `currentIndex` SHALL become `i + 1` (the session always advances regardless of correct/incorrect). The result SHALL be recorded in the progress tracker. When `currentIndex` equals the total number of entries, the session SHALL be marked complete.

**Validates: Requirements 5.2, 5.3, 5.4**

### Property 10: Progress Tracker Accuracy

*For any* sequence of `record(entry, isCorrect)` calls, `getSummary()` SHALL return `total` equal to the number of calls, `correct` equal to the number of `true` calls, `incorrect` equal to `total - correct`, and `incorrectEntries` SHALL contain exactly the entries recorded with `isCorrect: false`.

**Validates: Requirements 6.1, 6.2, 6.3**

### Property 11: Restart Resets to Initial State

*For any* Review_Session in any state (partially or fully completed), invoking `restart()` SHALL reset `currentIndex` to `0`, reset progress counts to zero, clear the results array, and retain the same `ReviewEntry[]` list.

**Validates: Requirements 7.1, 7.2**

## Error Handling

| Scenario | Handling |
|---|---|
| Invalid JSON input | Parser returns `ParseError` with a descriptive message about the JSON syntax issue |
| Missing required field in entry | Parser returns `ParseError` identifying the entry index and missing field name (`text` or `pinyin`) |
| Empty review list | Parser returns `ParseError` stating at least one Review_Entry is required |
| Speech synthesis unavailable | `AudioPlayer.isAvailable()` returns `false`; UI displays pinyin text instead |
| Speech synthesis fails mid-playback | `AudioPlayer.play()` rejects; UI catches the error and falls back to pinyin display |
| Recognition API network error | `recognizeCharacters()` returns `RecognitionFailure`; UI shows "try again" message |
| Recognition API returns no match | `recognizeCharacters()` returns `RecognitionFailure`; UI shows "try again" message |
| Canvas submitted with no strokes | The recognizer will likely fail; handled by the recognition failure path above |
| Multi-character entry partially drawn | The recognizer returns whatever it can identify; validator compares full text and reports mismatch |

All errors are non-fatal. The user can always retry (replay audio, clear canvas, redraw, resubmit). No error should crash the app or require a page reload.

## Testing Strategy

### Unit Tests

Unit tests cover specific examples, edge cases, and integration points:

- **Parser**: Parse a known valid JSON string with mixed entry types (single character, word, sentence) and verify the output. Parse JSON with a missing `pinyin` field and verify the error message. Parse an empty array and verify the error.
- **Validator**: Validate matching text ("你好" vs "你好") returns correct. Validate mismatched text ("你好" vs "你们") returns incorrect. Validate single character match and mismatch.
- **Progress Tracker**: Record a sequence of known results (mix of single characters, words, sentences) and verify the summary.
- **Review Session Controller**: Start a session with mixed entry types, advance through entries, verify index progression. Restart and verify reset state.
- **Audio Player**: Mock `SpeechSynthesis` and verify `play()` is called with the correct text (including multi-character text). Verify pinyin fallback when synthesis is unavailable.
- **Drawing Canvas**: Verify `enable(3)` creates 3 drawing cells. Verify `enable(1)` creates 1 cell. Verify `clear()` resets all cells. Verify `toDataURL()` returns a data URL combining all cells.

### Property-Based Tests

Property-based tests use **fast-check** to verify universal properties across randomly generated inputs. Each test runs a minimum of 100 iterations.

Each property test references its design document property:

- **Feature: chinese-character-review, Property 1: Parse–PrettyPrint Round Trip** — Generate random arrays of `{text, pinyin}` objects (with text being single characters, words, or sentences), parse → prettyPrint → parse, assert equivalence.
- **Feature: chinese-character-review, Property 2: Parser Rejects Missing Fields** — Generate random review lists, randomly remove a field from one entry, assert parser returns error with correct index and field name.
- **Feature: chinese-character-review, Property 6: Cell Count Equals Character Count** — Generate random Review_Entries with varying text lengths, enable canvas, assert cell count equals `text.length`.
- **Feature: chinese-character-review, Property 8: Validator Correctness** — Generate random pairs of Chinese text strings (single chars, words, sentences), assert `isCorrect` equals strict string equality.
- **Feature: chinese-character-review, Property 10: Progress Tracker Accuracy** — Generate random sequences of `(ReviewEntry, boolean)` pairs, record them, assert summary counts and incorrect entries list match.
- **Feature: chinese-character-review, Property 11: Restart Resets to Initial State** — Generate random session states (random entries of all types, random progress), restart, assert clean initial state with same entries.

Properties 3, 4, 5, 7, and 9 involve UI/DOM interactions and are better covered by unit tests with mocks rather than pure property-based tests, though the properties still define the expected behavior.

### Testing Library

- **fast-check** for property-based testing (JavaScript/TypeScript)
- **vitest** as the test runner
- Each property-based test MUST be implemented as a single `fc.assert(fc.property(...))` call
- Each test MUST include a comment tag: `// Feature: chinese-character-review, Property N: <title>`
