# @frankframework/ui-angular

Angular components of the Frank component library. The same components, with the same look and behaviour,
exist for React in `@frankframework/ui-react`.

## Setup

```css
/* the app's global stylesheet, with Tailwind 4 */
@import '@frankframework/ui-styles/fonts.css';
@import 'tailwindcss';
@import '@frankframework/ui-styles/tailwind.css';
```

Without Tailwind: import `@frankframework/ui-styles/ui.css` and `@frankframework/ui-styles/fonts.css` instead.
Theme and density: `<html data-theme="light|dark" data-density="compact|comfortable">`.

Toasts: put `<ff-toaster />` once in the root template, then `inject(FfToasts).show({ title: 'Saved' })`.

## Use

Components are standalone; import what you use.

```ts
import { FfButton, FfFormField, FfTextInput } from '@frankframework/ui-angular';
```

```html
<ff-form-field label="Name" required [error]="nameError()">
  <input ff-input formControlName="name" />
</ff-form-field>
<button ff-button type="submit">Save</button>
```

Form controls work with Angular forms (`formControlName`, `ngModel`) and with two-way binding (`[(value)]`,
`[(checked)]`). Each component's source starts with a usage example.

### Links and the router

The library does not depend on the router. Nav items, rail items and breadcrumb links are plain `<a>` elements,
so `routerLink` works on them. The current page is marked with `aria-current="page"`, which `routerLinkActive`
sets for you:

```html
<a ff-nav-item routerLink="certificates" routerLinkActive="" ariaCurrentWhenActive="page">
  <svg lucideShieldCheck></svg> Certificates
</a>
```

More: https://github.com/frankframework/ui-components
