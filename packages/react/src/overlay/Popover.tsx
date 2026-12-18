import { useEffect, useId, useRef, useState, type ReactElement, type ReactNode } from 'react';
import {
  Dialog,
  DialogTrigger,
  Popover as AriaPopover,
  Pressable,
  Tooltip as AriaTooltip,
  TooltipTrigger,
} from 'react-aria-components';
import { popover, tooltip } from '@frankframework/ui-styles';
import { asDomElement } from './as-dom-element.js';

export interface PopoverProps {
  /** The element that opens it, usually a Button. */
  trigger: ReactElement;
  /** Accessible name of the panel. */
  'aria-label': string;
  className?: string;
  children: ReactNode;
}

/**
 * A floating panel next to its trigger, for extra details or a small form. Escape or a click outside
 * closes it, and focus returns to the trigger. No design yet: styles are extrapolated.
 *
 * ```tsx
 * <Popover trigger={<Button variant="secondary">Details</Button>} aria-label="Deployment details">…</Popover>
 * ```
 */
export function Popover({ trigger, className, children, ...aria }: PopoverProps) {
  return (
    <DialogTrigger>
      <Pressable>{asDomElement(trigger)}</Pressable>
      <AriaPopover offset={4} placement="bottom start">
        <Dialog {...aria} className={popover({ class: className })}>
          {children}
        </Dialog>
      </AriaPopover>
    </DialogTrigger>
  );
}

export interface TooltipProps {
  /** The hint. Keep it to a few words; it is not read on touch screens. */
  content: string;
  /** Default: `top`. */
  placement?: 'top' | 'bottom' | 'right';
  /** One focusable element, like an IconButton. */
  children: ReactElement;
}

/**
 * A short hint on hover (after half a second) or keyboard focus. It describes the element
 * (aria-describedby); it never replaces its name. No design yet: styles are extrapolated.
 * Opens the same way as the Angular `ff-tooltip`; React Aria positions it.
 *
 * ```tsx
 * <Tooltip content="Settings"><IconButton label="Settings"><Settings /></IconButton></Tooltip>
 * ```
 */
export function Tooltip({ content, placement = 'top', children }: TooltipProps) {
  const id = useId();
  // A wrapper the size of the child: it hears hover and (bubbling) focus without touching the child's props.
  const wrapper = useRef<HTMLSpanElement>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const [open, setOpen] = useState(false);

  function hide() {
    clearTimeout(timer.current);
    setOpen(false);
  }

  useEffect(() => () => clearTimeout(timer.current), []);

  // The focusable element inside is described by the tooltip while it shows.
  useEffect(() => {
    const target = wrapper.current?.firstElementChild;
    // Not when it repeats the element's name (an icon button's label): screen readers would say it twice.
    if (!open || !target || target.getAttribute('aria-label') === content) return;
    const before = target.getAttribute('aria-describedby');
    target.setAttribute('aria-describedby', [before, id].filter(Boolean).join(' '));
    return () => {
      if (before) target.setAttribute('aria-describedby', before);
      else target.removeAttribute('aria-describedby');
    };
  }, [open, id, content]);

  // React Aria only positions and renders it: open state and events are ours, the same as in Angular.
  // The element is not inside TooltipTrigger: that would hand its own props (aria-describedby) to a
  // React Aria Link.
  return (
    <>
      <span
        ref={wrapper}
        className="inline-flex"
        onPointerEnter={() => {
          clearTimeout(timer.current);
          timer.current = setTimeout(() => setOpen(true), 500);
        }}
        onPointerLeave={hide}
        // Only for keyboard focus: a click does not show it.
        onFocus={(event) => {
          if ((event.target as HTMLElement).matches(':focus-visible')) setOpen(true);
        }}
        onBlur={hide}
        onKeyDown={(event) => {
          if (event.key === 'Escape') hide();
        }}
      >
        {children}
      </span>
      <TooltipTrigger isOpen={open}>
        <AriaTooltip triggerRef={wrapper} isOpen={open} offset={6} placement={placement} className={tooltip()}>
          <span id={id}>{content}</span>
        </AriaTooltip>
      </TooltipTrigger>
    </>
  );
}
