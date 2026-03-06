import { ReviewEntry, SessionProgress } from './types';

export class ProgressTracker {
  private total = 0;
  private correct = 0;
  private incorrect = 0;
  private incorrectEntries: ReviewEntry[] = [];

  record(entry: ReviewEntry, isCorrect: boolean): void {
    this.total++;
    if (isCorrect) {
      this.correct++;
    } else {
      this.incorrect++;
      this.incorrectEntries.push(entry);
    }
  }

  getSummary(): SessionProgress {
    return {
      total: this.total,
      correct: this.correct,
      incorrect: this.incorrect,
      incorrectEntries: [...this.incorrectEntries],
    };
  }

  reset(): void {
    this.total = 0;
    this.correct = 0;
    this.incorrect = 0;
    this.incorrectEntries = [];
  }
}
