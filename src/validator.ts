import { ValidationResult } from './types';

export function validateText(recognized: string, expected: string): ValidationResult {
  return {
    isCorrect: recognized === expected,
    expected,
    recognized,
  };
}
