# ui-components

The Frank component library, for Angular and React. One design, two native implementations, identical
styling. How and why: [docs/adr/0001-multi-framework-architecture.md](docs/adr/0001-multi-framework-architecture.md).

| Package                                           | Contents                                                                           |
| ------------------------------------------------- | ---------------------------------------------------------------------------------- |
| `packages/styles` (`@frankframework/ui-styles`)   | Tokens, Tailwind theme and a style recipe per component, shared by both frameworks |
| `packages/angular` (`@frankframework/ui-angular`) | Angular components                                                                 |
| `packages/react` (`@frankframework/ui-react`)     | React components                                                                   |

Design reference: [design-system/README.md](design-system/README.md).

## Using it in an app

**1. Install** the package for your framework. It brings the shared styles along.

```sh
npm install @frankframework/ui-angular    # Angular
npm install @frankframework/ui-react      # React
```

**2. Styles.** With Tailwind 4 (recommended), in the app's global stylesheet:

```css
@import '@frankframework/ui-styles/fonts.css'; /* Inter, JetBrains Mono, Poppins */
@import 'tailwindcss';
@import '@frankframework/ui-styles/tailwind.css'; /* tokens, theme and the components' classes */
```

The app can then use the same theme names as the components (`bg-surface`, `text-muted`, `px-inset-md` …).
Without Tailwind, import `@frankframework/ui-styles/ui.css` (precompiled) and `fonts.css` instead.

**3. Theme and density** on `<html>`. Both have defaults, so this is optional:

```html
<html data-theme="light" data-density="compact"></html>
```

`data-theme`: `light` or `dark`. `data-density`: `compact` for apps used all day, `comfortable` for docs and
landing pages (larger controls, Poppins headings).

**4. Toasts**, if the app shows any: once, at the root.

- Angular: `<ff-toaster />` in the root template; show one with `inject(FfToasts).show({ title: 'Saved' })`.
- React: wrap the app in `<ToastProvider>`; show one with `useToast().show({ title: 'Saved' })`.

**5. Use components.** Every component has the same name and options in both frameworks: `FfButton` /
`<button ff-button>` in Angular is `Button` in React. Each file starts with a usage example.

## Components

| Group             | Components                                                                                                      |
| ----------------- | --------------------------------------------------------------------------------------------------------------- |
| Actions           | Button (icons, loading), Icon button                                                                            |
| Form controls     | Form field, Text input, Textarea, Select, Combobox, Search, Checkbox, Radio group, Toggle, Segmented control    |
| Files             | File drop area, File row                                                                                        |
| Feedback & status | Status badge, Tag, File type tag, Page banner, Grouped page banner, Toast, Progress meter, Empty state, Spinner |
| Menus & dialogs   | Dropdown menu, Modal, Popover, Tooltip                                                                          |
| Data display      | Card, Key-value list, Table (sorting, row details, yes/no mark), Filter toolbar, Tabs, Pagination               |
| Environments      | Env chip, Env stripe, Env switcher, Env summary                                                                 |
| App shell         | App layout, App rail, Sidebar, Nav item, Breadcrumb, Page header, App logo                                      |

All of them are on the playground page (see below), in every variant and state. How they behave, and why the
two frameworks behave the same: [ADR 0003](docs/adr/0003-interaction-behaviour.md).

## Working on it

Requires Node 24 and pnpm 10.

```sh
pnpm install
pnpm dev:react      # playground on http://localhost:5174, reloads on every change
pnpm dev:angular    # playground on http://localhost:4300, reloads on every change
pnpm test           # unit tests of the styles package
pnpm test:parity    # compares Angular and React screenshots and keyboard behaviour
pnpm build          # builds all packages
```

In the playgrounds, `?theme=dark` and `?density=comfortable` switch the theme (combine with `&`).

Changing how a component looks: edit its recipe in `packages/styles/src/components/`. Both frameworks pick it up.
Changing compact or comfortable sizes: edit `packages/styles/src/density.css`.

Adding or changing a component: see [CONTRIBUTING.md](CONTRIBUTING.md).

## Licence

[Apache License 2.0](LICENSE)
