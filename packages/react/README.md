# @frankframework/ui-react

React components of the Frank component library. The same components, with the same look and behaviour,
exist for Angular in `@frankframework/ui-angular`.

## Setup

```css
/* the app's global stylesheet, with Tailwind 4 */
@import '@frankframework/ui-styles/fonts.css';
@import 'tailwindcss';
@import '@frankframework/ui-styles/tailwind.css';
```

Without Tailwind: import `@frankframework/ui-styles/ui.css` and `@frankframework/ui-styles/fonts.css` instead.
Theme and density: `<html data-theme="light|dark" data-density="compact|comfortable">`.

Toasts: wrap the app in `<ToastProvider>`, then `useToast().show({ title: 'Saved' })`.

## Use

```tsx
import { Button, FormField, TextInput } from '@frankframework/ui-react';

<FormField label="Name" required error={nameError}>
  <TextInput value={name} onChange={(event) => setName(event.target.value)} />
</FormField>
<Button type="submit">Save</Button>
```

Native elements pass every native prop through; form controls work controlled and uncontrolled. Each
component's source starts with a usage example.

### Links and the router

Nav items, rail items and breadcrumb links are React Aria links. To let them navigate with your router instead of
reloading the page, wrap the app in React Aria's `RouterProvider` once
([how, per router](https://react-spectrum.adobe.com/react-aria/routing.html)). Mark the current page with
`current`:

```tsx
<NavItem href="/certificates" current={pathname === '/certificates'}>
  <ShieldCheck /> Certificates
</NavItem>
```

More: https://github.com/frankframework/ui-components
