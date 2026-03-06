import { describe, it } from "vitest";
import fc from "fast-check";
import { parseReviewList, prettyPrintReviewList } from "./parser";

/**
 * Arbitrary that generates a non-empty array of ReviewEntry-shaped objects
 * with text being single characters, multi-character words, or sentences.
 */
const reviewEntryArb = fc.record({
  text: fc.stringOf(
    fc.integer({ min: 0x4e00, max: 0x9fff }).map((cp) =>
      String.fromCodePoint(cp)
    ),
    { minLength: 1, maxLength: 8 }
  ),
  pinyin: fc.stringOf(fc.char(), { minLength: 1, maxLength: 20 }),
});

const reviewListArb = fc.array(reviewEntryArb, { minLength: 1, maxLength: 10 });

describe("Parser Property Tests", () => {
  // Feature: chinese-character-review, Property 1: Parse–PrettyPrint Round Trip
  it("parse → prettyPrint → parse produces equivalent entries", () => {
    // **Validates: Requirements 1.1, 1.2, 1.5, 1.6**
    fc.assert(
      fc.property(reviewListArb, (entries) => {
        const json = JSON.stringify(entries);

        const firstParse = parseReviewList(json);
        if (!firstParse.success) {
          throw new Error(`First parse failed: ${firstParse.error}`);
        }

        const printed = prettyPrintReviewList(firstParse.entries);

        const secondParse = parseReviewList(printed);
        if (!secondParse.success) {
          throw new Error(`Second parse failed: ${secondParse.error}`);
        }

        // Assert equivalence: same length and same entries
        if (firstParse.entries.length !== secondParse.entries.length) {
          throw new Error(
            `Length mismatch: ${firstParse.entries.length} vs ${secondParse.entries.length}`
          );
        }

        for (let i = 0; i < firstParse.entries.length; i++) {
          const a = firstParse.entries[i];
          const b = secondParse.entries[i];
          if (a.text !== b.text || a.pinyin !== b.pinyin) {
            throw new Error(
              `Entry ${i} mismatch: {text:"${a.text}", pinyin:"${a.pinyin}"} vs {text:"${b.text}", pinyin:"${b.pinyin}"}`
            );
          }
        }
      }),
      { numRuns: 100 }
    );
  });
});
