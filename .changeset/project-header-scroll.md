---
"@arkaes/ui": patch
---

Hide the pinned project header on downward scroll and bring it back on upward scroll. The header now exposes `data-offscreen` so navigation scrims can follow its visibility.

Keep the mobile navigation brand and toggle backgrounds and borders visible until the bar and drawer finish opening.

Reuse observed project header dimensions during scrolling and skip table of contents rebuilds when article edits leave the outline unchanged.

Bring back the navigation pills when the project header finishes sliding into view and keep them visible on subsequent upward scrolls.
