import { Component, computed, inject, signal } from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import {
  LucideActivity,
  LucideExternalLink,
  LucideFileCode,
  LucideKeyRound,
  LucideLayers,
  LucideLayoutGrid,
  LucideLogOut,
  LucidePlus,
  LucideShieldCheck,
  LucideSlidersHorizontal,
  LucideArrowRight,
  LucideCheck,
  LucideChevronDown,
  LucideDownload,
  LucideInbox,
  LucideRotateCcw,
  LucideSettings,
  LucideTrash,
  LucideUpload,
} from '@lucide/angular';
import {
  FfAppLayout,
  FfAppLogo,
  FfAppRail,
  FfBreadcrumb,
  FfBreadcrumbItem,
  FfBreadcrumbLink,
  FfNavItem,
  FfPageHeader,
  FfRailItem,
  FfSidebar,
  FfSidebarApp,
  FfSidebarBack,
  FfSidebarDivider,
  FfSidebarNav,
  FfSidebarToggle,
  environmentOrder,
  FfEnvChip,
  FfEnvStripe,
  FfEnvSummary,
  FfEnvSwitcher,
  FfEnvVersion,
  type EnvChipSize,
  type Environment as DtapEnvironment,
  FfCard,
  FfCheckMark,
  FfFilterToolbar,
  FfKeyValue,
  FfKeyValueList,
  FfPagination,
  FfTab,
  FfTable,
  FfTableCell,
  FfTableContainer,
  FfTableHeaderCell,
  FfTableHeaderRow,
  FfTableRow,
  FfTabList,
  FfTabPanel,
  FfTabs,
  type SortDirection,
  FfButton,
  FfMenu,
  FfMenuItem,
  FfMenuSeparator,
  FfMenuTrigger,
  FfModal,
  FfPopoverTrigger,
  FfTooltip,
  FfEmptyState,
  FfFileDropArea,
  FfFileRow,
  FfFileTypeTag,
  FfPageBanner,
  FfPageBannerGrouped,
  FfProgressMeter,
  FfSpinner,
  FfStatusBadge,
  FfTag,
  FfToast,
  FfToaster,
  FfToasts,
  type BannerIssue,
  type Status,
  type StatusBadgeSize,
  type TagTone,
  type ToastStatus,
  FfCheckbox,
  FfCombobox,
  FfFormField,
  FfIconButton,
  FfRadioGroup,
  FfSearch,
  FfSegmentedControl,
  FfSelect,
  FfTextarea,
  FfTextInput,
  FfToggle,
  type ButtonSize,
  type ButtonVariant,
  type IconButtonVariant,
  type SelectOption,
} from '@frankframework/ui-angular';

type Environment = 'test' | 'acceptance' | 'production';
/** A value per environment: text, `null` when missing, `undefined` when the environment does not use it. */
interface Secret {
  name: string;
  values: Record<Environment, string | null | undefined>;
}

// Keep this page identical to apps/playground-react: the parity tests compare both.
@Component({
  selector: 'app-root',
  imports: [
    FfAppLayout,
    FfAppLogo,
    FfAppRail,
    FfBreadcrumb,
    FfBreadcrumbItem,
    FfBreadcrumbLink,
    FfNavItem,
    FfPageHeader,
    FfRailItem,
    FfSidebar,
    FfSidebarApp,
    FfSidebarBack,
    FfSidebarDivider,
    FfSidebarNav,
    FfSidebarToggle,
    LucideActivity,
    LucideExternalLink,
    LucideFileCode,
    LucideKeyRound,
    LucideLayers,
    LucideLayoutGrid,
    LucideLogOut,
    LucidePlus,
    LucideShieldCheck,
    LucideSlidersHorizontal,
    FfEnvChip,
    FfEnvStripe,
    FfEnvSummary,
    FfEnvSwitcher,
    FfEnvVersion,
    FfCard,
    FfCheckMark,
    FfFilterToolbar,
    FfKeyValue,
    FfKeyValueList,
    FfPagination,
    FfTab,
    FfTable,
    FfTableCell,
    FfTableContainer,
    FfTableHeaderCell,
    FfTableHeaderRow,
    FfTableRow,
    FfTabList,
    FfTabPanel,
    FfTabs,
    FfButton,
    FfMenu,
    FfMenuItem,
    FfMenuSeparator,
    FfMenuTrigger,
    FfModal,
    FfPopoverTrigger,
    FfTooltip,
    LucideChevronDown,
    LucideDownload,
    LucideRotateCcw,
    LucideTrash,
    FfEmptyState,
    FfFileDropArea,
    FfFileRow,
    FfFileTypeTag,
    FfPageBanner,
    FfPageBannerGrouped,
    FfProgressMeter,
    FfSpinner,
    FfStatusBadge,
    FfTag,
    FfToast,
    FfToaster,
    LucideArrowRight,
    LucideCheck,
    LucideInbox,
    LucideUpload,
    FfCheckbox,
    FfCombobox,
    FfFormField,
    FfIconButton,
    FfRadioGroup,
    FfSearch,
    FfSegmentedControl,
    FfSelect,
    FfTextarea,
    FfTextInput,
    FfToggle,
    LucideSettings,
    ReactiveFormsModule,
  ],
  templateUrl: './app.html',
})
export class App {
  protected readonly variants: { value: ButtonVariant; label: string }[] = [
    { value: 'primary', label: 'Primary' },
    { value: 'secondary', label: 'Secondary' },
    { value: 'ghost', label: 'Ghost' },
    { value: 'danger', label: 'Danger' },
    { value: 'danger-outline', label: 'Danger outline' },
  ];
  protected readonly sizes: ButtonSize[] = ['sm', 'md', 'lg'];
  protected readonly ranges: SelectOption[] = [
    { value: '15m', label: 'Last 15 minutes' },
    { value: '1h', label: 'Last hour' },
    { value: '24h', label: 'Last 24 hours' },
    { value: '7d', label: 'Last 7 days', disabled: true },
  ];
  protected readonly range = signal<string | null>('15m');
  protected readonly applications: SelectOption[] = [
    { value: 'bewaarbrug', label: 'Bewaarbrug' },
    { value: 'documenten2archief', label: 'Documenten2Archief' },
    { value: 'frank-console', label: 'Frank!Console' },
    { value: 'frank-flow', label: 'Frank!Flow' },
    { value: 'ipaas-dat', label: 'iPaaS DAT' },
    { value: 'ladybug', label: 'Ladybug' },
    { value: 'legacy-app', label: 'Legacy app', disabled: true },
    { value: 'zaakbrug', label: 'ZaakBrug' },
  ];
  protected readonly application = signal<string | null>(null);
  protected readonly createdName = new FormControl({ value: 'frank-app', disabled: true });
  protected readonly iconVariants: { value: IconButtonVariant; label: string }[] = [
    { value: 'ghost', label: 'Ghost' },
    { value: 'outline', label: 'Outline' },
    { value: 'danger', label: 'Danger' },
    { value: 'primary', label: 'Primary' },
  ];
  protected readonly environments: { value: Environment; label: string }[] = [
    { value: 'test', label: 'Test' },
    { value: 'acceptance', label: 'Acceptance' },
    { value: 'production', label: 'Production' },
  ];
  protected readonly configModes: SelectOption[] = [
    { value: 'select', label: 'Select configuration' },
    { value: 'upload', label: 'Upload configuration' },
  ];
  protected readonly periods: SelectOption[] = [
    { value: 'day', label: 'Day' },
    { value: 'week', label: 'Week' },
    { value: 'month', label: 'Month' },
  ];
  protected readonly period = signal<string | null>('day');
  protected readonly statuses: Status[] = [
    'healthy',
    'needs-attention',
    'starting-up',
    'failed',
    'nothing-deployed',
    'not-ready',
    'starting',
  ];
  protected readonly badgeSizes: StatusBadgeSize[] = ['sm', 'md'];
  protected readonly tagTones: TagTone[] = ['neutral', 'success', 'warning', 'error', 'info', 'indigo', 'brand'];
  protected readonly issues: BannerIssue[] = [
    {
      severity: 'error',
      title: 'Certificate expired',
      detail: 'The Acceptance certificate for ipaas-dat expired yesterday.',
    },
    { severity: 'warning', title: 'Replicas not ready', detail: 'Two of three replicas on Test are not ready.' },
    { severity: 'warning', title: 'RAM near limit', detail: 'Production uses 88% of its memory.' },
  ];

  protected readonly secrets: Secret[] = [
    { name: 'db-password', values: { test: 'x', acceptance: null, production: null } },
    { name: 'api-key', values: { test: 'x', acceptance: 'x', production: null } },
    { name: 'smtp-user', values: { test: 'x', acceptance: 'x', production: 'x' } },
    { name: 'legacy-token', values: { test: 'x', acceptance: null, production: undefined } },
  ];
  protected readonly environmentFilters: SelectOption[] = [
    { value: 'all', label: 'All environments' },
    ...this.environments,
  ];
  protected readonly query = signal('');
  protected readonly environmentFilter = signal<string | null>('all');
  protected readonly updated = signal<string | null>('24h');
  protected readonly nameSort = signal<SortDirection>('ascending');
  protected readonly shownSecrets = computed(() => {
    const query = this.query().trim().toLowerCase();
    const environment = this.environmentFilter() as Environment | 'all';
    const direction = this.nameSort() === 'descending' ? -1 : 1;
    return this.secrets
      .filter((secret) => secret.name.includes(query))
      .filter((secret) => environment === 'all' || typeof secret.values[environment] === 'string')
      .sort((a, b) => a.name.localeCompare(b.name) * direction);
  });
  protected readonly page = signal(1);
  protected readonly tab = signal('overview');

  /** Check: has a value, cross: missing, dash: not used there. */
  protected hasValue(secret: Secret, environment: Environment): boolean | null {
    const value = secret.values[environment];
    return value === undefined ? null : value !== null;
  }

  protected readonly environmentOrder = environmentOrder;
  protected readonly copyEnvironments: DtapEnvironment[] = ['test', 'acc', 'prod'];
  protected readonly envChipSizes: EnvChipSize[] = ['sm', 'md'];
  protected readonly environment = signal<DtapEnvironment | undefined>('test');

  protected readonly certificateOpen = signal(false);
  protected readonly restartOpen = signal(false);
  protected readonly deleteOpen = signal(false);

  private readonly toasts = inject(FfToasts);

  protected chose(action: string): void {
    this.toasts.show({ status: 'info', title: `Chose: ${action}` });
  }

  protected showToast(status: ToastStatus): void {
    if (status === 'error')
      this.toasts.show({ status, title: 'Deployment failed', message: 'The image could not be pulled.' });
    else this.toasts.show({ status, title: 'Configuration applied', message: 'Version 1.1.0 is now running on Test.' });
  }

  protected received(files: File[]): void {
    this.toasts.show({ status: 'info', title: `Received ${files.map((file) => file.name).join(', ')}` });
  }
}
