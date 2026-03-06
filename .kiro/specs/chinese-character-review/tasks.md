# Implementation Plan: Chinese Character Review

## Overview

Build a vanilla TypeScript single-page web app that implements a hear-draw-recognize-validate loop for Chinese character review. Implementation proceeds bottom-up: data models and pure logic first, then UI components, then wiring everything together via the session controller.

## Tasks

- [x] 1. Set up project structure and core types
  - [x] 1.1 Initialize project with HTML entry point, TypeScript config, and vitest + fast-check dev dependencies
    - Create `index.html`, `tsconfig.json`, `package.json`
    - Install `vitest` and `fast-check` as dev dependencies
    - Create `src/` directory for all TypeScript source files
    - _Requirements: N/A (scaffolding)_

  - [x] 1.2 Define core interfaces and types
    - Create `src/types.ts` with `ReviewEntry`, `ParseResult`, `ParseError`, `ValidationResult`, `SessionProgress`, `RecognitionResult`, `RecognitionFailure`, and `AppPhase` types
    - _Requirements: 1.1, 1.2, 4.1, 5.1, 6.1_

- [x] 2. Implement Parser and Pretty Printer
  - [x] 2.1 Implement `parseReviewList` and `prettyPrintReviewList` functions
    - Create `src/parser.ts`
    - Parse JSON string into `ReviewEntry[]`, validate each entry has `text` and `pinyin` fields
    - Return descriptive errors for missing fields (include entry index and field name) and empty lists
    - Accept single characters, multi-character words, and sentences
    - Implement `prettyPrintReviewList` to format `ReviewEntry[]` back to valid JSON
    - _Requirements: 1.1, 1.2, 1.3, 1.4, 1.5, 1.6_

  - [x] 2.2 Write property test: Parse–PrettyPrint Round Trip
    - **Property 1: Parse–PrettyPrint Round Trip**
    - Generate random arrays of `{text, pinyin}` objects, parse → prettyPrint → parse, assert equivalence
    - **Validates: Requirements 1.1, 1.2, 1.5, 1.6**

  - [ ]* 2.3 Write property test: Parser Rejects Missing Fields
    - **Property 2: Parser Rejects Missing Fields**
    - Generate random review lists, randomly remove a field from one entry, assert parser returns error with correct index and field name
    - **Validates: Requirements 1.3**

  - [ ]* 2.4 Write unit tests for Parser
    - Test parsing valid JSON with mixed entry types (single char, word, sentence)
    - Test error on missing `pinyin` field
    - Test error on missing `text` field
    - Test error on empty array
    - Test error on invalid JSON syntax
    - _Requirements: 1.1, 1.2, 1.3, 1.4_

- [ ] 3. Implement Validator
  - [x] 3.1 Implement `validateText` function
    - Create `src/validator.ts`
    - Compare full recognized text against expected text using strict equality
    - Always populate both `expected` and `recognized` fields in the result
    - _Requirements: 5.1_

  - [ ]* 3.2 Write property test: Validator Correctness
    - **Property 8: Validator Correctness**
    - Generate random pairs of Chinese text strings, assert `isCorrect` equals strict string equality, verify both fields populated
    - **Validates: Requirements 5.1**

  - [ ]* 3.3 Write unit tests for Validator
    - Test matching text returns correct
    - Test mismatched text returns incorrect
    - Test single character match and mismatch
    - _Requirements: 5.1_

- [ ] 4. Implement Progress Tracker
  - [x] 4.1 Implement `ProgressTracker` class
    - Create `src/progress-tracker.ts`
    - Implement `record(entry, isCorrect)`, `getSummary()`, and `reset()` methods
    - Track total, correct, incorrect counts and collect incorrect entries
    - _Requirements: 6.1, 6.2, 6.3_

  - [ ]* 4.2 Write property test: Progress Tracker Accuracy
    - **Property 10: Progress Tracker Accuracy**
    - Generate random sequences of `(ReviewEntry, boolean)` pairs, record them, assert summary counts and incorrect entries list match
    - **Validates: Requirements 6.1, 6.2, 6.3**

  - [ ]* 4.3 Write unit tests for Progress Tracker
    - Record a known sequence of results and verify summary
    - Verify reset clears all counts
    - _Requirements: 6.1, 6.2, 6.3_

- [x] 5. Checkpoint - Core logic verification
  - Ensure all tests pass, ask the user if questions arise.

- [ ] 6. Implement Audio Player
  - [x] 6.1 Implement `AudioPlayer` using Web Speech API
    - Create `src/audio-player.ts`
    - Use `SpeechSynthesis` to play Chinese text pronunciation
    - Implement `play(text)`, `replay()`, and `isAvailable()` methods
    - Handle speech synthesis unavailability and mid-playback failures
    - _Requirements: 2.1, 2.2, 2.3, 2.4_

  - [ ]* 6.2 Write unit tests for Audio Player
    - Mock `SpeechSynthesis` and verify `play()` is called with correct text
    - Verify `isAvailable()` returns false when synthesis is unavailable
    - Verify pinyin fallback behavior
    - _Requirements: 2.1, 2.2, 2.3, 2.4_

- [ ] 7. Implement Drawing Canvas
  - [x] 7.1 Implement `DrawingCanvas` with multi-cell layout
    - Create `src/drawing-canvas.ts`
    - Implement `enable(characterCount)` to create N drawing cells arranged horizontally
    - Support mouse and touch input on each cell independently
    - Implement `clear()` to reset all cells to blank state
    - Implement `toDataURL()` to combine all cells into a single image
    - Implement `onSubmit(callback)` to capture and pass combined image
    - _Requirements: 3.1, 3.2, 3.3, 3.4, 3.5, 3.6_

  - [ ]* 7.2 Write property test: Cell Count Equals Character Count
    - **Property 6: Cell Count Equals Character Count**
    - Generate random Review_Entries with varying text lengths, enable canvas, assert cell count equals `text.length`
    - **Validates: Requirements 3.2, 3.3**

  - [ ]* 7.3 Write unit tests for Drawing Canvas
    - Verify `enable(3)` creates 3 drawing cells
    - Verify `enable(1)` creates 1 cell
    - Verify `clear()` resets all cells
    - Verify `toDataURL()` returns a valid data URL
    - _Requirements: 3.2, 3.3, 3.5, 3.6_

- [ ] 8. Implement Character Recognizer
  - [x] 8.1 Implement `recognizeCharacters` function with external API call
    - Create `src/character-recognizer.ts`
    - Send canvas image data to cloud handwriting recognition API
    - Return `RecognitionResult` on success or `RecognitionFailure` on error/no match
    - Handle network errors gracefully
    - _Requirements: 4.1, 4.2, 4.3_

  - [ ]* 8.2 Write unit tests for Character Recognizer
    - Mock API responses and verify success/failure handling
    - Test network error handling
    - _Requirements: 4.1, 4.2, 4.3_

- [x] 9. Checkpoint - All components implemented
  - Ensure all tests pass, ask the user if questions arise.

- [ ] 10. Implement Review Session Controller
  - [x] 10.1 Implement `ReviewSession` controller
    - Create `src/review-session.ts`
    - Implement `start(entries)`, `getCurrentEntry()`, `getCurrentIndex()`, `advance()`, `isComplete()`, `restart()`, `getProgress()`
    - Orchestrate flow: parse list → play audio → enable canvas → recognize → validate → track progress → advance or show summary
    - Coordinate Audio Player, Drawing Canvas, Character Recognizer, Validator, and Progress Tracker
    - _Requirements: 2.1, 2.2, 5.2, 5.3, 5.4, 7.1, 7.2_

  - [ ]* 10.2 Write property test: Restart Resets to Initial State
    - **Property 11: Restart Resets to Initial State**
    - Generate random session states, restart, assert clean initial state with same entries, zero counts
    - **Validates: Requirements 7.1, 7.2**

  - [ ]* 10.3 Write unit tests for Review Session Controller
    - Start session with mixed entry types, advance through entries, verify index progression
    - Verify restart resets state
    - Verify session completion detection
    - _Requirements: 2.1, 2.2, 5.2, 5.3, 5.4, 7.1, 7.2_

- [ ] 11. Build UI and wire everything together
  - [x] 11.1 Create the main HTML structure and CSS styles
    - Build the single-page layout in `index.html`: review area, canvas container, controls (replay, clear, submit, restart), result display, summary view
    - Style with CSS for a child-friendly, clean interface
    - _Requirements: 2.3, 3.4, 3.5, 3.6, 5.2, 5.3, 7.1_

  - [x] 11.2 Implement main app entry point and UI state management
    - Create `src/app.ts` as the main entry point
    - Manage `AppPhase` transitions: loading → listening → drawing → recognizing → result → summary
    - Wire all components together: Parser → Session Controller → Audio Player → Drawing Canvas → Character Recognizer → Validator → Progress Tracker
    - Handle pinyin fallback display when audio is unavailable
    - Display correct/incorrect indicators after validation
    - Show session summary with total, correct, incorrect counts and incorrect entries list
    - Enable restart button to reset session
    - _Requirements: 2.1, 2.2, 2.3, 2.4, 3.1, 3.6, 4.2, 4.3, 5.2, 5.3, 5.4, 6.1, 6.2, 6.3, 7.1, 7.2_

- [x] 12. Final checkpoint - Full integration verification
  - Ensure all tests pass, ask the user if questions arise.

## Notes

- Tasks marked with `*` are optional and can be skipped for faster MVP
- Each task references specific requirements for traceability
- Checkpoints ensure incremental validation
- Property tests validate universal correctness properties from the design document
- Unit tests validate specific examples and edge cases
- The design uses TypeScript throughout; all implementation follows TypeScript conventions
