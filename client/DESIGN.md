# Design

**Length is the material.** Shortly makes long things short, so the interface is a measuring tape: it runs
as far as the link you paste and is pulled in when the link gets shorter. Everything hangs from one left
edge, the zero mark. The tone is plain, exact and a little dry. It is a tool made by one person, and it
says what it does, what it doesn't do, and when something expires.

Tokens, base styles and shared classes are in `src/styles.scss`. Each component has its own styles. There
is no CSS framework.

## Rules

1. **Width means length.** What is long is condensed (`.narrow`, `app-destination`), what is short is
   expanded and heavy (`.wide`, headings, short links). Archivo is the only typeface, and there is no monospace.
2. **Yellow is a place, not a decoration.** Public pages stand on full-bleed yellow (`--tape`) fields. In the
   app it only marks the tape, the current item and the selected value. Never yellow text, never a yellow
   shape on white without an ink outline (1.4:1), never diagonal stripes.
3. **Numbers are real.** The tape shows actual character counts (beside the account forms: pixels). It claims a saving only when there is one.
   No invented users, ratings, quotes or statistics.
4. **Ruled, not boxed.** Square corners, no shadows, no gradients other than ruler ticks. Group with space and
   ink rules; `.sheet` is the only container and is never nested. No card grids.
5. **Left aligned.** Nothing is centred on the page.
6. **The short link is never cut.** The long one is cut in the middle. Copy sits beside the short link and is always visible.
7. **Nothing appears only on hover**, and no feature disappears on small screens.
8. **Motion explains.** The tape moves because a length changed. 150 to 550 ms, `--out`, transform, opacity
   or clip-path only, and everything respects reduced motion (handled in `styles.scss`).
9. **No chain icons**, no icon above a heading, no emoji. Words before icons.

## Writing

Plain English, sentence case, active verbs, no exclamation marks and no dashes as punctuation. A button says
what happens ("Create link", "Delete 3 links"), and the message after it uses the same word ("Link deleted").
Errors say what to do next. Premium can't be bought yet: say "Not on sale yet", don't show a button that buys it.

## Accessibility

Ink on yellow 12.7:1, `--ink-2` on white 7:1, `--blue` and `--danger` at least 6.5:1. Focus is a blue outline.
Targets are at least 44px. Every input has a visible label, errors are linked with `aria-describedby`, and
colour is never the only signal. One `h1` per page.

## Shared pieces

| Piece | Use |
|---|---|
| `.btn` + `--tape`, `--line`, `--danger`, `--plain`, `--sm`, `--block` | One filled button per view. `[attr.aria-busy]` while it works |
| `.field`, `.input`, `.hint`, `app-field-error` | Label, hint, input, error, in that order |
| `app-password-field`, `app-new-password-fields` | Every password: the label, a button that shows what was typed, and the rules with a ruler that has to reach the 8 |
| `form[appFocusInvalid]`, `h1[appFocusHeading]` | Focus on the first error, and on the heading of a state that replaces a form |
| `.sheet` | White surface under an ink rule, on the grey app ground |
| `.skeleton` | Loading placeholder with the final size |
| `app-tape` | `length`, and `from` to pull it in |
| `app-destination`, `app-copy-button`, `li[app-link-row]` | Links, everywhere they are listed |
| `app-clicks-ruler` (with `div[app-stat]`), `app-clicks-chart`, `app-breakdown`, `app-range-select` | Statistics |
| `app-link-creator` | The form, its result and the daily limit, in place |
| `app-modal`, `app-confirm-dialog`, `app-qr-dialog` | Only for QR codes and destructive confirmations |
| `app-upgrade-prompt` | In place of a Premium feature |
| `app-wordmark`, `app-navbar`, `app-footer`, `app-dashboard-nav` | Frames |
