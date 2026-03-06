import { ReviewEntry, SessionProgress } from './types';
import { ProgressTracker } from './progress-tracker';

export class ReviewSession {
  private entries: ReviewEntry[] = [];
  private currentIndex = 0;
  private progressTracker: ProgressTracker;

  constructor(progressTracker: ProgressTracker) {
    this.progressTracker = progressTracker;
  }

  start(entries: ReviewEntry[]): void {
    if (entries.length === 0) {
      throw new Error('Cannot start a session with an empty list of entries');
    }
    this.entries = entries;
    this.currentIndex = 0;
    this.progressTracker.reset();
  }

  getCurrentEntry(): ReviewEntry {
    if (this.entries.length === 0) {
      throw new Error('Session has not been started');
    }
    if (this.isComplete()) {
      throw new Error('Session is complete, no current entry');
    }
    return this.entries[this.currentIndex];
  }

  getCurrentIndex(): number {
    return this.currentIndex;
  }

  advance(isCorrect: boolean): void {
    if (this.entries.length === 0) {
      throw new Error('Session has not been started');
    }
    if (this.isComplete()) {
      throw new Error('Session is already complete');
    }
    this.progressTracker.record(this.entries[this.currentIndex], isCorrect);
    this.currentIndex++;
  }

  isComplete(): boolean {
    return this.entries.length > 0 && this.currentIndex >= this.entries.length;
  }

  restart(): void {
    this.currentIndex = 0;
    this.progressTracker.reset();
  }

  getProgress(): SessionProgress {
    return this.progressTracker.getSummary();
  }
}
