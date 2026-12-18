import { tv } from '../tv.js';
import { select } from './select.js';

/**
 * Combobox: type to filter a list of options, then pick one. The field looks like a text input with
 * the select's chevron; the list is the select's. No separate design: it combines the two (#17).
 *
 * The chevron is a button outside the tab order (the input is the control); it opens the full list.
 */
export const combobox = tv({
  extend: select,
  slots: {
    field: [
      'flex h-control-md w-full items-center gap-1 pr-1 pl-inset-sm',
      'rounded-md border border-strong bg-surface text-body text-primary',
      'focus-within:border-action',
    ],
    input: 'h-full min-w-0 flex-1 bg-transparent outline-none placeholder:text-muted disabled:cursor-not-allowed',
    button: [
      'flex size-7 shrink-0 cursor-pointer items-center justify-center rounded-sm text-secondary hover:text-primary',
      'disabled:cursor-not-allowed',
    ],
  },
  variants: {
    open: { true: { field: 'border-action' } },
    // Focus beats error, as in the text input.
    invalid: { true: { field: 'border-error-solid focus-within:border-action' } },
    disabled: { true: { field: 'cursor-not-allowed border-default bg-subtle text-muted' } },
  },
});

function normalize(text: string): string {
  return text
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase();
}

/** Whether `label` contains `query`, ignoring case and accents. An empty query matches everything. */
export function matchesQuery(label: string, query: string): boolean {
  return normalize(label).includes(normalize(query.trim()));
}

/** The options whose label contains `query`. */
export function filterOptions<T extends { label: string }>(options: readonly T[], query: string): T[] {
  return options.filter((option) => matchesQuery(option.label, query));
}
