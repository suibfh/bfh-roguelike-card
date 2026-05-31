# v28 Card Layout Readability Pass

## Purpose

Battle cards were too narrow in the 5-card row, causing long titles and metadata to wrap unnaturally.

## Changes

- Changed battle hand from a fixed 5-column grid to a horizontal scroll row.
- Added a stable card width with `clamp(172px, 18vw, 214px)`.
- Changed `cardTitleRow` to a 2-column grid so icons and titles align consistently.
- Limited card titles to 3 lines in battle cards and 2 lines in asset selection cards.
- Changed `cardMeta` into compact pill badges to avoid awkward spacing.
- Improved text wrapping rules to avoid letter-by-letter breaks.
- Kept mobile behavior as horizontal card scroll.
