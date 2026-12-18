import { CdkTrapFocus } from '@angular/cdk/a11y';
import { Overlay, type OverlayRef } from '@angular/cdk/overlay';
import { ComponentPortal } from '@angular/cdk/portal';
import { NgTemplateOutlet } from '@angular/common';
import {
  Component,
  Directive,
  ElementRef,
  inject,
  input,
  type OnDestroy,
  type TemplateRef,
  ViewContainerRef,
} from '@angular/core';
import { popover, tooltip } from '@frankframework/ui-styles';
import { FF_TOOLTIP_PLACEMENT, type TooltipPlacement } from './tooltip-placement';

export type { TooltipPlacement };

let nextId = 0;

/** The panel FfPopoverTrigger opens. Internal. */
@Component({
  selector: 'ff-popover-panel',
  imports: [CdkTrapFocus, NgTemplateOutlet],
  template: `
    <div
      role="dialog"
      tabindex="-1"
      cdkTrapFocus
      [attr.aria-label]="label()"
      [class]="classes"
      (keydown.escape)="close()()"
    >
      <ng-container [ngTemplateOutlet]="content()" />
    </div>
  `,
})
export class FfPopoverPanel {
  readonly content = input.required<TemplateRef<unknown>>();
  readonly label = input.required<string>();
  readonly close = input.required<() => void>();
  protected readonly classes = popover();
}

/**
 * Opens a floating panel next to the element, for extra details or a small form. Escape or a click outside
 * closes it, and focus returns to the trigger. No design yet: styles are extrapolated.
 *
 * ```html
 * <button ff-button variant="secondary" ff-popover-trigger [popover]="details" popoverLabel="Deployment details">
 *   Details
 * </button>
 * <ng-template #details>…</ng-template>
 * ```
 */
// A directive, not a component: it sits on a button that is already one (ff-button).
@Directive({
  selector: '[ff-popover-trigger]',
  host: {
    'aria-haspopup': 'dialog',
    '[attr.aria-expanded]': '!!overlayRef',
    '(click)': 'toggle()',
  },
})
export class FfPopoverTrigger implements OnDestroy {
  readonly popover = input.required<TemplateRef<unknown>>();
  /** Accessible name of the panel. */
  readonly popoverLabel = input.required<string>();

  private readonly overlay = inject(Overlay);
  private readonly element = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly viewContainer = inject(ViewContainerRef);
  protected overlayRef: OverlayRef | null = null;

  protected toggle(): void {
    if (this.overlayRef) this.close();
    else this.open();
  }

  private open(): void {
    const ref = this.overlay.create({
      hasBackdrop: true,
      // Invisible: it only catches the click outside.
      backdropClass: 'bg-transparent',
      positionStrategy: this.overlay
        .position()
        .flexibleConnectedTo(this.element)
        .withPositions([
          { originX: 'start', originY: 'bottom', overlayX: 'start', overlayY: 'top', offsetY: 4 },
          { originX: 'start', originY: 'top', overlayX: 'start', overlayY: 'bottom', offsetY: -4 },
        ]),
      scrollStrategy: this.overlay.scrollStrategies.reposition(),
    });
    const panel = ref.attach(new ComponentPortal(FfPopoverPanel, this.viewContainer));
    panel.setInput('content', this.popover());
    panel.setInput('label', this.popoverLabel());
    panel.setInput('close', () => this.close());
    ref.backdropClick().subscribe(() => this.close());
    this.overlayRef = ref;
    // The panel itself gets focus, like React Aria; Tab then goes to the first control.
    queueMicrotask(() => (panel.location.nativeElement.firstElementChild as HTMLElement | null)?.focus());
  }

  private close(): void {
    this.overlayRef?.dispose();
    this.overlayRef = null;
    this.element.nativeElement.focus();
  }

  ngOnDestroy(): void {
    this.overlayRef?.dispose();
  }
}

/** The bubble FfTooltip shows. Internal. */
@Component({
  selector: 'ff-tooltip-panel',
  host: { role: 'tooltip', '[id]': 'id()', '[class]': 'classes' },
  template: '{{ text() }}',
})
export class FfTooltipPanel {
  readonly id = input.required<string>();
  readonly text = input.required<string>();
  protected readonly classes = tooltip();
}

/**
 * A short hint on hover (after half a second) or keyboard focus. It describes the element
 * (aria-describedby); it never replaces its name. No design yet: styles are extrapolated.
 *
 * ```html
 * <button ff-icon-button label="Settings" ff-tooltip="Settings"><svg lucideSettings></svg></button>
 * ```
 */
@Directive({
  selector: '[ff-tooltip]',
  host: {
    '[attr.aria-describedby]': 'overlayRef && describes() ? id : null',
    '(mouseenter)': 'hoverStart()',
    '(mouseleave)': 'hide()',
    '(focusin)': 'focusIn()',
    '(focusout)': 'hide()',
    '(keydown.escape)': 'hide()',
  },
})
export class FfTooltip implements OnDestroy {
  /** The hint. Keep it to a few words; it is not read on touch screens. */
  readonly text = input.required<string>({ alias: 'ff-tooltip' });
  /** Default: `top`, or what the host component sets (`right` in the app rail). */
  readonly placement = input<TooltipPlacement>(inject(FF_TOOLTIP_PLACEMENT, { optional: true }) ?? 'top');

  private readonly overlay = inject(Overlay);
  private readonly element = inject<ElementRef<HTMLElement>>(ElementRef);
  protected readonly id = `ff-tooltip-${nextId++}`;
  protected overlayRef: OverlayRef | null = null;
  private timer: ReturnType<typeof setTimeout> | undefined;

  protected hoverStart(): void {
    clearTimeout(this.timer);
    this.timer = setTimeout(() => this.show(), 500);
  }

  /** Only for keyboard focus, like React Aria: a click does not show it. */
  protected focusIn(): void {
    if (this.element.nativeElement.matches(':focus-visible')) this.show();
  }

  protected hide(): void {
    clearTimeout(this.timer);
    this.overlayRef?.dispose();
    this.overlayRef = null;
  }

  /** Not when it repeats the element's name (an icon button's label): screen readers would say it twice. */
  protected describes(): boolean {
    return this.element.nativeElement.getAttribute('aria-label') !== this.text();
  }

  private show(): void {
    if (this.overlayRef) return;
    const above = { originX: 'center', originY: 'top', overlayX: 'center', overlayY: 'bottom', offsetY: -6 } as const;
    const below = { originX: 'center', originY: 'bottom', overlayX: 'center', overlayY: 'top', offsetY: 6 } as const;
    const right = { originX: 'end', originY: 'center', overlayX: 'start', overlayY: 'center', offsetX: 6 } as const;
    const left = { originX: 'start', originY: 'center', overlayX: 'end', overlayY: 'center', offsetX: -6 } as const;
    const positions = { top: [above, below], bottom: [below, above], right: [right, left] }[this.placement()];
    const ref = this.overlay.create({
      positionStrategy: this.overlay.position().flexibleConnectedTo(this.element).withPositions(positions),
      // Follows the element when the page scrolls (focusing it can scroll it into view), like React Aria.
      scrollStrategy: this.overlay.scrollStrategies.reposition(),
    });
    const panel = ref.attach(new ComponentPortal(FfTooltipPanel));
    panel.setInput('id', this.id);
    panel.setInput('text', this.text());
    this.overlayRef = ref;
  }

  ngOnDestroy(): void {
    this.hide();
  }
}
