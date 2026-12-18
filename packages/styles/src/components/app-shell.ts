import type { VariantProps } from 'tailwind-variants';
import { tv } from '../tv.js';

const focusRing = 'focus-visible:outline-2 focus-visible:outline-focus';
/** Marked as the current page with `aria-current="page"` (Angular's `routerLinkActive` can set it). */
const current = 'aria-[current=page]:bg-nav-selected aria-[current=page]:text-nav-selected';

/**
 * The frame of an app: env stripe on top, then app rail, sidebar and the page.
 * Below `lg` (1024px) the sidebar starts closed and opens over the page.
 */
export const appLayout = tv({
  slots: {
    root: 'flex h-full min-h-0 flex-col bg-canvas text-primary',
    frame: 'flex min-h-0 flex-1',
    body: 'relative flex min-w-0 flex-1',
    main: 'min-w-0 flex-1 overflow-y-auto',
  },
});

/** The narrow bar on the left with the apps or main sections. Spec: design-system/components/app-rail.md */
export const appRail = tv({
  slots: {
    // pl-px: the border on the right then leaves 62px, and the items sit 12px from the left as drawn.
    root: 'flex w-16 shrink-0 flex-col items-center justify-between gap-6 border-r border-default bg-surface py-4 pl-px',
    top: 'flex flex-col items-center gap-6',
    // Around the brand, usually a link home with the app logo.
    brand: 'flex [&_a]:flex [&_a]:rounded-md [&_a:focus-visible]:outline-2 [&_a:focus-visible]:outline-focus',
    items: 'flex flex-col items-center gap-2',
    bottom: 'flex flex-col items-center gap-2',
  },
});

/** An icon in the app rail; its label shows as a tooltip. Spec: design-system/components/rail-item.md */
export const railItem = tv({
  base: [
    'flex size-control-lg shrink-0 cursor-pointer items-center justify-center rounded-md text-muted transition-colors',
    'hover:bg-hover hover:text-primary [&_svg]:size-icon-lg',
    focusRing,
    current,
  ],
});

/** The navigation of the current app or environment. Spec: design-system/components/sidebar.md */
export const sidebar = tv({
  slots: {
    root: 'flex w-62 shrink-0 flex-col gap-4 overflow-y-auto border-r border-default bg-surface px-4 py-6',
    back: [
      'flex w-fit items-center gap-1 rounded-sm text-body-small-strong text-link hover:underline [&_svg]:size-icon-sm',
      focusRing,
    ],
    app: 'flex items-center gap-2',
    appText: 'flex min-w-0 flex-col gap-0.5',
    appName: 'truncate text-title-card text-primary',
    appType: 'truncate text-body-small text-muted',
    divider: 'm-0 w-full shrink-0 border-0 border-t border-default',
    nav: 'flex flex-col gap-1',
  },
  variants: {
    /** Closed: hidden. */
    open: { false: { root: 'hidden' } },
    /** On a narrow screen it opens over the page. */
    overlay: { true: { root: 'absolute inset-y-0 left-0 z-20 shadow-overlay' } },
  },
});

/** A link in the sidebar. Spec: design-system/components/nav-item.md */
export const navItem = tv({
  base: [
    'flex h-control-md items-center gap-3 rounded-md px-3 text-body text-secondary transition-colors',
    'hover:bg-hover hover:text-primary [&_svg]:size-icon-md [&_svg]:shrink-0',
    'aria-[current=page]:text-body-strong',
    focusRing,
    current,
  ],
});

/** The path to the current page. Spec: design-system/components/breadcrumb.md */
export const breadcrumb = tv({
  slots: {
    list: 'm-0 flex list-none flex-wrap items-center gap-1.5 p-0 text-body-small',
    // No separator before the first item.
    item: 'flex items-center gap-1.5 first:[&>svg]:hidden',
    separator: 'size-3 shrink-0 text-muted',
    link: `rounded-sm text-secondary hover:text-primary hover:underline ${focusRing}`,
    current: 'text-body-small-strong text-primary',
  },
});

/** Title of a page, with breadcrumb, description and actions. Spec: design-system/components/page-header.md */
export const pageHeader = tv({
  slots: {
    root: 'flex flex-col gap-2',
    row: 'flex flex-wrap items-center justify-between gap-4',
    titles: 'flex min-w-0 flex-col gap-1',
    titleLine: 'flex flex-wrap items-center gap-4',
    title: 'm-0 font-heading text-title-page text-primary',
    description: 'm-0 text-body text-secondary',
    actions: 'flex flex-wrap items-center gap-3 empty:hidden',
  },
});

/**
 * Logo of a Frank! product: its wordmark on a yellow square. Spec: design-system/components/app-logo.md
 * The design draws the wordmark in Gilroy; until it is delivered as an SVG (ADR 0002), Inter stands in.
 */
export const appLogo = tv({
  base: 'flex shrink-0 items-center justify-center bg-brand leading-none font-bold tracking-tight text-on-brand select-none',
  variants: {
    size: {
      28: 'size-7 rounded-[6px] text-[18px]',
      40: 'size-10 rounded-[8px] text-[26px]',
    },
    /** The plain "!" mark is smaller: it fills the square less than a wordmark. */
    mark: { true: '' },
  },
  compoundVariants: [
    { size: 40, mark: true, class: 'text-[18px]' },
    { size: 28, mark: true, class: 'text-[14px]' },
  ],
  defaultVariants: { size: 40 },
});

export type AppLogoSize = NonNullable<VariantProps<typeof appLogo>['size']>;
export type AppLogoProduct = 'frank' | 'framework' | 'gateway';

/** The text on the logo of each product. */
export const appLogoMarks: Record<AppLogoProduct, { mark: string; name: string }> = {
  frank: { mark: '!', name: 'Frank!' },
  framework: { mark: 'ff!', name: 'Frank!Framework' },
  gateway: { mark: 'fg!', name: 'Frank!Gateway' },
};

/** Below this width (px) the sidebar starts closed and opens over the page. Tailwind's `lg`. */
export const sidebarOverlayBelow = 1024;
