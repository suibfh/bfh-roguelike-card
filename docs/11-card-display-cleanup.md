# v30 Card Display Cleanup

## Changes

- Pick screen now prefers Japanese asset names when metadata contains both English and Japanese names.
- Battle card title now appears at the top of the card.
- Card kind icon, unit type, kind, and cost are grouped into a compact meta row.
- Type suffixes such as `のガーディアン` are removed from the title and shown as metadata instead.
- Status-effect explanatory text is removed from card bodies because the Help screen covers terminology.
- Font sizes are reduced slightly to prevent layout collapse while keeping the fixed 5-card battle grid.

## Rationale

BFH metadata often combines English and Japanese names in one field. The UI should prioritize the Japanese name for readability and move generated classification data into compact badges.
