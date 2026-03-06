export interface ReviewEntry {
  text: string;
  pinyin: string;
}

export interface ParseResult {
  success: true;
  entries: ReviewEntry[];
}

export interface ParseError {
  success: false;
  error: string;
}

export interface ValidationResult {
  isCorrect: boolean;
  expected: string;
  recognized: string;
}

export interface SessionProgress {
  total: number;
  correct: number;
  incorrect: number;
  incorrectEntries: ReviewEntry[];
}

export interface RecognitionResult {
  success: true;
  text: string;
}

export interface RecognitionFailure {
  success: false;
  error: string;
}

export type AppPhase =
  | "loading"
  | "listening"
  | "drawing"
  | "recognizing"
  | "result"
  | "summary";
