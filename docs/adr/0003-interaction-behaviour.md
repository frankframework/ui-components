# ADR 0003: Interaction behaviour across frameworks

- **Status:** accepted
- **Date:** 2026-12-18
- **Context:** #17 form controls, #18 feedback & status, #19 overlays, #20 data display, #21 environments

## Context

ADR 0001 gives each framework its own accessibility library: React Aria in React, Angular Aria and the
Angular CDK in Angular. They agree on most things, but not on everything: which item gets focus, what happens
to disabled items, when a tooltip opens. An app should not behave differently because it is written in
another framework, so where they differ we pick one behaviour and make both do it. The parity tests
(`tests/parity`) check every point below in both frameworks.

This ADR lists those choices, so nobody undoes one by accident.

## Decisions

### Form controls

- **Native elements where possible.** Text input and textarea style the native element. Checkbox, radio,
  toggle and segmented control are a `<label>` around a visually hidden native `<input>`. The browser then
  handles the keyboard (Space, arrow keys between radios), form submission and screen readers. The styles
  follow the input's state through CSS (`group-has-[:checked]` …), so there is no state code to keep in sync.
- **A toggle is a checkbox with `role="switch"`.** Use it for settings that apply at once; use a checkbox
  for choices that are saved with a form.
- **Focus beats error.** A focused field shows the indigo border, also when it is invalid, so keyboard users
  always see where they are. The error text and icon still show the error.
- **Form field wires everything.** The control inside gets its id, `aria-describedby` (help or error text),
  `aria-invalid` and `aria-required` from the field. Clicking the label focuses the control; for a select it
  focuses without opening it. A disabled control greys out its label, also when an Angular form disables it.
- **Search:** Escape clears the text; with no text it is left to the page (to close a dialog). The clear
  button is not in the tab order, because Escape does the same.
- **Combobox:** a text input that filters a list of options; the value is always one of the options.
  Matching ignores case and accents and finds the text anywhere in the label. While the list is open one
  option is highlighted (the chosen one, else the first that is not disabled); Enter or Tab picks it. The
  arrow keys and the chevron open the whole list. The list closes when nothing matches. Escape and leaving
  the field put back the chosen label; emptying the field clears the choice. React Aria and Angular Aria
  differ by default (React Aria highlights nothing and picks nothing with Tab; Angular Aria keeps an empty
  list open), so both are adjusted to this.
- **Loading button:** shows a spinner, ignores clicks (also Enter, Space and submit), but keeps its colours
  and stays focusable (`aria-disabled`, `aria-busy`) so focus is not lost.

### Menus and overlays

- **Opening a menu focuses its first item**, also after a click (the CDK always does; React Aria is set to).
  Only keyboard focus is highlighted. Both frameworks mark it with `data-focus-visible`, because the native
  `:focus-visible` cannot tell the two cases apart after React Aria's focus handling.
- **Arrow keys skip disabled items**, in menus and selects. The CDK menu stops on them by default and has no
  option for it; `FfMenu` sets its key manager (a protected member). If a CDK update breaks this, the keyboard
  parity test fails.
- **Choosing an item returns focus to the trigger.** Escape does the same.
- **Modals and popovers focus the dialog itself** when they open; Tab then goes to the first control. Focus
  stays inside a modal; Escape and the backdrop close both; focus returns to where it was.
- **Tooltips** open after 500 ms of hover, or at once on keyboard focus (not on a click). They describe the
  element (`aria-describedby`) and never replace its name, so an icon button still needs its `label`. They
  follow the element when the page scrolls. The React tooltip keeps its own open state and only uses React
  Aria to position it, so the timing is the same code path as the Angular directive.
- **Positions:** menus and popovers open below their trigger, left-aligned, 4 px apart, or above when there
  is no room. Tooltips open 6 px above, or below.

### Tables and tabs

- **Tables are building blocks on a native `<table>`**, not a data grid: header row, header cell, row, cell
  and a yes/no mark. The app owns the data, the sorting and the filtering. A headless library such as TanStack
  Table can drive them when an app needs more, so the library does not depend on one.
- **Row details** open with a button in the first column (`aria-expanded`, `aria-controls`), not by clicking the
  row, so the row can hold its own buttons. The details are a row of their own below it, with any content.
- **Sorting:** a sortable header is a button; it goes ascending first, then back and forth. The header cell
  says the order (`aria-sort`).
- **Yes / no / not set** in a cell is a check, a cross or a dash; screen readers hear the word.
- **Tabs:** the arrow keys move between tabs and select them at once, skipping disabled tabs, and wrap; Home
  and End go to the first and last; Tab goes to the panel. React Aria does this; Angular Aria's tabs always
  focus disabled tabs and cannot be told not to, so the Angular tabs are our own (about 100 lines). They
  render right after a key press, as React does, so a quick Tab lands on the new panel.
- **Pagination buttons** stay focusable at the first and last page (`aria-disabled`), like the loading button.

### Environments

- **The label tells environments apart, colour is a hint** (design decisions §12). An env chip reads as the full
  name ("Acceptance"); "ACC" and the dot are hidden from screen readers. The env stripe is decoration only, so
  the environment must also be named elsewhere on the page.
- **The env switcher is a radio group**, like the segmented control: native radios, arrow keys move the
  selection. Its options are named by their visible labels (DEV, TEST, ACC, PROD), so voice control can use them.
- **The environments are one list** in the styles package (`environments`, `environmentOrder`), re-exported by
  both frameworks.

### App shell

- **Landmarks:** the rail and the sidebar each hold a `<nav>` with a name ("Main", and for example
  "Application"), the breadcrumb is a `<nav>` named "Breadcrumb", the page is the `<main>`, and the page
  header's title is the `<h1>`.
- **The current page is `aria-current="page"`**, which also styles it. That is what Angular's
  `routerLinkActive` sets (`ariaCurrentWhenActive="page"`), so the components need no router. In React,
  `current` sets it, and React Aria's `RouterProvider` lets the links navigate.
- **Rail items have only an icon.** Their label is their name and shows as a tooltip on the right. A tooltip
  that repeats the name is not also added as a description, so screen readers say it once (this holds for any
  tooltip).
- **The sidebar collapses.** The toggle in the rail hides and shows it. Below 1024px it starts closed and opens
  over the page. Escape, a click on the page or a click on a link in it closes it again, and Escape gives focus
  back to the toggle.

### Feedback

- **Status is never colour only.** A status badge always has its glyph and label. The statuses
  (`statuses` in the styles package) are shared, so both frameworks use the same names, glyphs and labels.
- **Errors interrupt, the rest waits.** Error and warning banners and error toasts use `role="alert"`;
  info and success use `role="status"` or the toaster's polite live region.
- **Toasts close by themselves, except errors:** 5 s, warnings 8 s; error toasts stay until closed, so there
  is time to read them.
- **Progress meter level follows the value:** busy from 70%, near limit from 85%, at limit at 100%.
  Screen readers hear the value and the level ("45% of 500m, Comfortable").

## Consequences

- A difference between the libraries is fixed in our components, not left to the app.
- A few fixes lean on library details (the CDK key manager, React Aria's controlled Tooltip). They are
  commented where they are made, and the parity tests fail if an update changes them.
- Values marked as extrapolated in the code (thresholds, durations, tooltip and popover styles) are open for
  WUIDS; changing them is a one-line change in the styles package.
