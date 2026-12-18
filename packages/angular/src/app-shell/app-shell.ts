import { DOCUMENT } from '@angular/common';
import {
  afterNextRender,
  Component,
  computed,
  DestroyRef,
  Directive,
  effect,
  ElementRef,
  inject,
  input,
  model,
  numberAttribute,
  Renderer2,
  signal,
  viewChild,
} from '@angular/core';
import { LucideArrowLeft, LucideChevronRight, LucidePanelLeftClose, LucidePanelLeftOpen } from '@lucide/angular';
import {
  appLayout,
  appLogo,
  appLogoMarks,
  appRail,
  breadcrumb,
  navItem,
  pageHeader,
  railItem,
  sidebar,
  sidebarOverlayBelow,
  type AppLogoProduct,
  type AppLogoSize,
  type Environment,
} from '@frankframework/ui-styles';
import { FfEnvStripe } from '../environment/environment';
import { FfTooltip } from '../overlay/popover';
import { FF_TOOLTIP_PLACEMENT } from '../overlay/tooltip-placement';

let nextId = 0;

/**
 * Marks a link as the current page (`aria-current="page"`), which also styles it. Leave `current` unset to
 * let the router do it: `routerLinkActive="" ariaCurrentWhenActive="page"`. Internal.
 */
@Directive({})
export class FfCurrentPage {
  /** This link is the current page. Unset: the attribute is left alone (for `routerLinkActive`). */
  readonly current = input<boolean | undefined, unknown>(undefined, {
    transform: (value: unknown) => (value === undefined ? undefined : value !== false && value !== 'false'),
  });

  constructor() {
    const element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
    const renderer = inject(Renderer2);
    effect(() => {
      const current = this.current();
      if (current === true) renderer.setAttribute(element, 'aria-current', 'page');
      else if (current === false) renderer.removeAttribute(element, 'aria-current');
    });
  }
}

/**
 * The frame of an app: the env stripe on top, then the app rail, the sidebar and the page.
 * Fills its parent: give that a height (`h-dvh`). Below 1024px the sidebar starts closed and opens over
 * the page; Escape, a click on the page or on a link in the sidebar closes it again.
 *
 * ```html
 * <ff-app-layout environment="test">
 *   <ff-app-rail>…</ff-app-rail>
 *   <ff-sidebar>…</ff-sidebar>
 *   <router-outlet />
 * </ff-app-layout>
 * ```
 */
@Component({
  selector: 'ff-app-layout',
  imports: [FfEnvStripe],
  host: { '[class]': 'styles.root()', '(keydown.escape)': 'closeOverlay()', '(click)': 'onClick($event)' },
  template: `
    @if (environment(); as environment) {
      <ff-env-stripe [environment]="environment" />
    }
    <div [class]="styles.frame()">
      <ng-content select="ff-app-rail" />
      <div [class]="styles.body()">
        <ng-content select="ff-sidebar" />
        <main [class]="styles.main()"><ng-content /></main>
      </div>
    </div>
  `,
})
export class FfAppLayout {
  /** Shows the env stripe in this environment's colour. */
  readonly environment = input<Environment>();
  /** Whether the sidebar shows. Two-way bindable: `[(sidebarOpen)]`. */
  readonly sidebarOpen = model(true);

  /** Narrow screen: the sidebar opens over the page. */
  readonly overlay = signal(false);
  readonly sidebarId = `ff-sidebar-${nextId++}`;
  /** Gets focus back when the sidebar closes over the page. Set by FfSidebarToggle. */
  toggleElement?: HTMLElement;
  protected readonly styles = appLayout();

  constructor() {
    // SSR-safe: there is no window on the server.
    const query = inject(DOCUMENT).defaultView?.matchMedia(`(max-width: ${sidebarOverlayBelow - 0.02}px)`);
    if (!query) return;
    const update = () => {
      this.overlay.set(query.matches);
      this.sidebarOpen.set(!query.matches);
    };
    update();
    query.addEventListener('change', update);
    inject(DestroyRef).onDestroy(() => query.removeEventListener('change', update));
  }

  protected closeOverlay(): void {
    if (!this.overlay() || !this.sidebarOpen()) return;
    this.sidebarOpen.set(false);
    this.toggleElement?.focus();
  }

  protected onClick(event: MouseEvent): void {
    if (!this.overlay() || !this.sidebarOpen()) return;
    const target = event.target as HTMLElement;
    // Not in the rail: its toggle opened the sidebar with this very click.
    if (target.closest('ff-app-rail')) return;
    // On the page, or on a link in the sidebar: the sidebar has done its job.
    if (!target.closest('ff-sidebar') || target.closest('a')) this.sidebarOpen.set(false);
  }
}

/**
 * The narrow bar on the left with the apps or main sections. Put the brand in `[rail-brand]` and things
 * like log out in `[rail-bottom]`. Spec: design-system/components/app-rail.md
 *
 * ```html
 * <ff-app-rail>
 *   <a rail-brand routerLink="/" aria-label="Home"><ff-app-logo product="frank" /></a>
 *   <a ff-rail-item label="Applications" routerLink="/apps" routerLinkActive="" ariaCurrentWhenActive="page">
 *     <svg lucideLayoutGrid></svg>
 *   </a>
 *   <button rail-bottom ff-rail-item label="Log out" (click)="logOut()"><svg lucideLogOut></svg></button>
 * </ff-app-rail>
 * ```
 */
@Component({
  selector: 'ff-app-rail',
  host: { '[class]': 'styles.root()' },
  template: `
    <div [class]="styles.top()">
      <div [class]="styles.brand()"><ng-content select="[rail-brand]" /></div>
      <nav [class]="styles.items()" [attr.aria-label]="label()"><ng-content /></nav>
    </div>
    <div [class]="styles.bottom()"><ng-content select="[rail-bottom]" /></div>
  `,
})
export class FfAppRail {
  /** Name of the navigation landmark. Default: "Main". */
  readonly label = input('Main');

  protected readonly styles = appRail();
}

/**
 * An icon in the app rail. The label is its name and shows as a tooltip on the right.
 * Spec: design-system/components/rail-item.md
 */
@Component({
  selector: 'a[ff-rail-item], button[ff-rail-item]',
  hostDirectives: [
    { directive: FfTooltip, inputs: ['ff-tooltip: label'] },
    { directive: FfCurrentPage, inputs: ['current'] },
  ],
  providers: [{ provide: FF_TOOLTIP_PLACEMENT, useValue: 'right' }],
  host: { '[class]': 'classes', '[attr.aria-label]': 'tooltip.text()' },
  template: '<ng-content />',
})
export class FfRailItem {
  protected readonly tooltip = inject(FfTooltip);
  protected readonly classes = railItem();
}

/** Shows and hides the sidebar of the app layout around it. Put it in the rail: `<ff-sidebar-toggle rail-bottom />`. */
@Component({
  selector: 'ff-sidebar-toggle',
  imports: [FfTooltip, LucidePanelLeftClose, LucidePanelLeftOpen],
  host: { class: 'contents' },
  template: `
    <button
      #button
      type="button"
      [class]="classes"
      [attr.aria-label]="label()"
      [ff-tooltip]="label()"
      placement="right"
      [attr.aria-controls]="layout.sidebarId"
      (click)="layout.sidebarOpen.set(!layout.sidebarOpen())"
    >
      @if (layout.sidebarOpen()) {
        <svg lucidePanelLeftClose aria-hidden="true"></svg>
      } @else {
        <svg lucidePanelLeftOpen aria-hidden="true"></svg>
      }
    </button>
  `,
})
export class FfSidebarToggle {
  protected readonly layout = inject(FfAppLayout);
  protected readonly label = computed(() => (this.layout.sidebarOpen() ? 'Hide sidebar' : 'Show sidebar'));
  protected readonly classes = railItem();

  private readonly button = viewChild.required<ElementRef<HTMLButtonElement>>('button');

  constructor() {
    afterNextRender(() => (this.layout.toggleElement = this.button().nativeElement));
  }
}

/**
 * The navigation of the current app or environment: a back link, the app, then nav items.
 * Spec: design-system/components/sidebar.md
 *
 * ```html
 * <ff-sidebar>
 *   <a ff-sidebar-back routerLink="/apps">Applications</a>
 *   <ff-sidebar-app name="Documenten2Archief" product="framework" />
 *   <hr ff-sidebar-divider />
 *   <nav ff-sidebar-nav label="Application">
 *     <a ff-nav-item routerLink="overview" routerLinkActive="" ariaCurrentWhenActive="page">
 *       <svg lucideLayoutDashboard></svg> Overview
 *     </a>
 *   </nav>
 * </ff-sidebar>
 * ```
 */
@Component({
  selector: 'ff-sidebar',
  host: { '[class]': 'classes()', '[attr.id]': 'layout?.sidebarId' },
  template: '<ng-content />',
})
export class FfSidebar {
  protected readonly layout = inject(FfAppLayout, { optional: true });
  protected readonly classes = computed(() =>
    sidebar({ open: this.layout?.sidebarOpen() ?? true, overlay: this.layout?.overlay() ?? false }).root(),
  );
}

/** The link back to the overview at the top of the sidebar. */
@Component({
  selector: 'a[ff-sidebar-back]',
  imports: [LucideArrowLeft],
  host: { '[class]': 'styles.back()' },
  template: '<svg lucideArrowLeft aria-hidden="true"></svg><ng-content />',
})
export class FfSidebarBack {
  protected readonly styles = sidebar();
}

/**
 * Logo of a Frank! product, as in the sidebar and the rail. Decoration: name the product next to it, or
 * give the link around it a label. Spec: design-system/components/app-logo.md
 */
@Component({
  selector: 'ff-app-logo',
  host: { '[class]': 'classes()', 'aria-hidden': 'true' },
  template: '{{ mark() }}',
})
export class FfAppLogo {
  /** Default: `framework`. */
  readonly product = input<AppLogoProduct>('framework');
  /** 28 or 40 pixels. Default: 40. */
  readonly size = input<AppLogoSize, unknown>(40, { transform: (value) => numberAttribute(value, 40) as AppLogoSize });

  protected readonly mark = computed(() => appLogoMarks[this.product()].mark);
  protected readonly classes = computed(() => appLogo({ size: this.size(), mark: this.product() === 'frank' }));
}

/** The app the sidebar is about: its logo, name and product. */
@Component({
  selector: 'ff-sidebar-app',
  imports: [FfAppLogo],
  host: { '[class]': 'styles.app()' },
  template: `
    <ff-app-logo [product]="product()" />
    <div [class]="styles.appText()">
      <span [class]="styles.appName()">{{ name() }}</span>
      <span [class]="styles.appType()">{{ productName() }}</span>
    </div>
  `,
})
export class FfSidebarApp {
  readonly name = input.required<string>();
  /** Default: `framework`. */
  readonly product = input<AppLogoProduct>('framework');

  protected readonly productName = computed(() => appLogoMarks[this.product()].name);
  protected readonly styles = sidebar();
}

/** A line between the parts of the sidebar. */
@Directive({ selector: 'hr[ff-sidebar-divider]', host: { '[class]': 'styles.divider()' } })
export class FfSidebarDivider {
  protected readonly styles = sidebar();
}

/** The links in the sidebar: a navigation landmark. */
@Directive({ selector: 'nav[ff-sidebar-nav]', host: { '[class]': 'styles.nav()', '[attr.aria-label]': 'label()' } })
export class FfSidebarNav {
  /** Name of the landmark, like "Application". Default: "Sidebar". */
  readonly label = input('Sidebar');
  protected readonly styles = sidebar();
}

/** A link in the sidebar: an icon and a label. Spec: design-system/components/nav-item.md */
@Directive({
  selector: 'a[ff-nav-item]',
  hostDirectives: [{ directive: FfCurrentPage, inputs: ['current'] }],
  host: { '[class]': 'classes' },
})
export class FfNavItem {
  protected readonly classes = navItem();
}

/**
 * The path to the current page. Spec: design-system/components/breadcrumb.md
 *
 * ```html
 * <nav ff-breadcrumb>
 *   <li ff-breadcrumb-item><a ff-breadcrumb-link routerLink="/apps">Applications</a></li>
 *   <li ff-breadcrumb-item current>Documenten2Archief</li>
 * </nav>
 * ```
 */
@Component({
  selector: 'nav[ff-breadcrumb]',
  host: { '[attr.aria-label]': 'label()' },
  template: '<ol [class]="styles.list()"><ng-content /></ol>',
})
export class FfBreadcrumb {
  /** Name of the landmark. Default: "Breadcrumb". */
  readonly label = input('Breadcrumb');
  protected readonly styles = breadcrumb();
}

/** A step in the breadcrumb: a link, or the current page (`current`). */
@Component({
  selector: 'li[ff-breadcrumb-item]',
  imports: [LucideChevronRight],
  host: { '[class]': 'styles.item()' },
  template: `
    <svg lucideChevronRight [class]="styles.separator()" aria-hidden="true"></svg>
    <span [class]="current() ? styles.current() : 'contents'" [attr.aria-current]="current() ? 'page' : null">
      <ng-content />
    </span>
  `,
})
export class FfBreadcrumbItem {
  /** This is the current page: not a link. */
  readonly current = input(false, { transform: (value: unknown) => value !== false && value !== 'false' });
  protected readonly styles = breadcrumb();
}

/** A link in the breadcrumb. */
@Directive({ selector: 'a[ff-breadcrumb-link]', host: { '[class]': 'styles.link()' } })
export class FfBreadcrumbLink {
  protected readonly styles = breadcrumb();
}

/**
 * The title of a page, with an optional breadcrumb above and actions on the right. Next to the title go
 * `[header-before]` (an env chip) and `[header-after]` (a status badge). Spec: design-system/components/page-header.md
 *
 * ```html
 * <ff-page-header title="Applications" description="2 applications">
 *   <button header-actions ff-button>Create application</button>
 * </ff-page-header>
 * ```
 */
@Component({
  selector: 'ff-page-header',
  host: { '[class]': 'styles.root()' },
  template: `
    <ng-content select="nav[ff-breadcrumb]" />
    <div [class]="styles.row()">
      <div [class]="styles.titles()">
        <div [class]="styles.titleLine()">
          <ng-content select="[header-before]" />
          <h1 [class]="styles.title()">{{ title() }}</h1>
          <ng-content select="[header-after]" />
        </div>
        @if (description()) {
          <p [class]="styles.description()">{{ description() }}</p>
        }
      </div>
      <div [class]="styles.actions()"><ng-content select="[header-actions]" /></div>
    </div>
  `,
})
export class FfPageHeader {
  readonly title = input.required<string>();
  readonly description = input<string>();
  protected readonly styles = pageHeader();
}
