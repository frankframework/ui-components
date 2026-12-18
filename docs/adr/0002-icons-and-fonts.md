# ADR 0002: Icons and fonts

- **Status:** proposed
- **Date:** 2026-12-18
- **Issue:** #14

## Icons: Lucide directly, no `Icon` wrapper

Components and apps use Lucide's own components (`@lucide/angular`, `lucide-react`) and size them with a
theme class:

```html
<!-- Angular -->
<svg lucideCircleCheck class="size-icon-md text-success" aria-hidden="true"></svg>
```

```tsx
// React
<CircleCheck className="size-icon-md text-success" aria-hidden />
```

- **Size:** `size-icon-sm` / `size-icon-md` / `size-icon-lg` (14 / 16 / 20).
- **Colour:** inherits the text colour (`currentColor`), so set it with a `text-*` class or leave it to the context.
- **Stroke:** Lucide's default. It renders as exactly the design's 1.33px at 16px; never override it.
- **Decorative icons** get `aria-hidden`. An icon that is the only content of a button needs an `aria-label`
  on the button.

Why no wrapper: a shared `<ff-icon name="check">` needs a lookup table from names to icons. That either
bundles every icon into each app, or makes every app register the icons it uses. Lucide's components are
already tree-shaken per icon and look almost the same in both frameworks; the only thing a wrapper would add
is the size, and a class does that.

**Names:** `design-system/icons.md` lists the icons the design uses, by their current Lucide names. Lucide 1.x
renamed four of them; the table in that file maps Penpot's names to the code names. A test (`pnpm test`)
fails when Lucide renames or removes one of the listed icons.

## Fonts: one import from the styles package

```css
@import '@frankframework/ui-styles/fonts.css';
```

It loads Inter (400, 600, 700), JetBrains Mono (400) and Poppins (600, 700, headings in comfortable density),
self-hosted through `@fontsource`: no requests to Google Fonts, and it works offline. The app's bundler copies
the font files into its build, and browsers only download a file when the page uses it.

It is a separate import, not part of `tailwind.css` or `ui.css`, so an app that already loads these fonts
does not load them twice.

## Not decided here

- **App logo** (#16): the wordmark uses Gilroy, a commercial font. The logo should be delivered as an SVG with
  the text converted to outlines, so apps don't need the font. That needs the designer and a licence check.
  Until then the App logo component draws the wordmark in Inter Bold, so it only changes inside the component.
