import type { ReviewEntry, ParseResult, ParseError } from "./types";

export function parseReviewList(input: string): ParseResult | ParseError {
  let parsed: unknown;
  try {
    parsed = JSON.parse(input);
  } catch {
    return { success: false, error: "Invalid JSON syntax" };
  }

  if (!Array.isArray(parsed)) {
    return { success: false, error: "Review list must be a JSON array" };
  }

  if (parsed.length === 0) {
    return {
      success: false,
      error: "at least one Review_Entry is required",
    };
  }

  const entries: ReviewEntry[] = [];

  for (let i = 0; i < parsed.length; i++) {
    const entry = parsed[i];

    if (typeof entry !== "object" || entry === null) {
      return {
        success: false,
        error: `Entry at index ${i} is not a valid object`,
      };
    }

    if (!("text" in entry) || typeof entry.text !== "string") {
      return {
        success: false,
        error: `Entry at index ${i} is missing required field "text"`,
      };
    }

    if (!("pinyin" in entry) || typeof entry.pinyin !== "string") {
      return {
        success: false,
        error: `Entry at index ${i} is missing required field "pinyin"`,
      };
    }

    entries.push({ text: entry.text, pinyin: entry.pinyin });
  }

  return { success: true, entries };
}

export function prettyPrintReviewList(entries: ReviewEntry[]): string {
  return JSON.stringify(
    entries.map(({ text, pinyin }) => ({ text, pinyin })),
    null,
    2
  );
}
