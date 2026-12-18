import { InjectionToken } from '@angular/core';

export type TooltipPlacement = 'top' | 'bottom' | 'right';

/**
 * Lets a component that has FfTooltip as host directive change its default placement (the app rail's
 * items show it on the right). Internal: not in the public API.
 */
export const FF_TOOLTIP_PLACEMENT = new InjectionToken<TooltipPlacement>('FF_TOOLTIP_PLACEMENT');
