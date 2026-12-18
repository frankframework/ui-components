import { useState } from 'react';
import {
  Activity,
  ArrowRight,
  Check,
  ChevronDown,
  Download,
  ExternalLink,
  FileCode,
  Inbox,
  KeyRound,
  Layers,
  LayoutGrid,
  LogOut,
  Plus,
  RotateCcw,
  Settings,
  ShieldCheck,
  SlidersHorizontal,
  Trash,
  Upload,
} from 'lucide-react';
import {
  AppLayout,
  AppLogo,
  AppRail,
  Breadcrumb,
  BreadcrumbItem,
  NavItem,
  PageHeader,
  RailItem,
  Sidebar,
  SidebarApp,
  SidebarBack,
  SidebarDivider,
  SidebarNav,
  SidebarToggle,
  environmentOrder,
  EnvChip,
  EnvStripe,
  EnvSummary,
  EnvSwitcher,
  EnvVersion,
  type EnvChipSize,
  type Environment as DtapEnvironment,
  Card,
  CheckMark,
  FilterToolbar,
  KeyValue,
  KeyValueList,
  Pagination,
  Tab,
  Table,
  TableCell,
  TableContainer,
  TableHeaderCell,
  TableHeaderRow,
  TableRow,
  TabList,
  TabPanel,
  Tabs,
  type SortDirection,
  Button,
  DropdownMenu,
  MenuItem,
  MenuSeparator,
  Modal,
  Popover,
  Tooltip,
  EmptyState,
  FileDropArea,
  FileRow,
  FileTypeTag,
  PageBanner,
  PageBannerGrouped,
  ProgressMeter,
  Spinner,
  StatusBadge,
  Tag,
  Toast,
  useToast,
  type BannerIssue,
  type Status,
  type StatusBadgeSize,
  type TagTone,
  type ToastStatus,
  Checkbox,
  ComboBox,
  FormField,
  IconButton,
  RadioGroup,
  Search,
  SegmentedControl,
  Select,
  Textarea,
  TextInput,
  Toggle,
  type ButtonSize,
  type ButtonVariant,
  type IconButtonVariant,
  type SelectOption,
} from '@frankframework/ui-react';

// Keep this page identical to apps/playground-angular: the parity tests compare both.
const variants: { value: ButtonVariant; label: string }[] = [
  { value: 'primary', label: 'Primary' },
  { value: 'secondary', label: 'Secondary' },
  { value: 'ghost', label: 'Ghost' },
  { value: 'danger', label: 'Danger' },
  { value: 'danger-outline', label: 'Danger outline' },
];
const sizes: ButtonSize[] = ['sm', 'md', 'lg'];
const ranges: SelectOption[] = [
  { value: '15m', label: 'Last 15 minutes' },
  { value: '1h', label: 'Last hour' },
  { value: '24h', label: 'Last 24 hours' },
  { value: '7d', label: 'Last 7 days', disabled: true },
];

const iconVariants: { value: IconButtonVariant; label: string }[] = [
  { value: 'ghost', label: 'Ghost' },
  { value: 'outline', label: 'Outline' },
  { value: 'danger', label: 'Danger' },
  { value: 'primary', label: 'Primary' },
];
const applications: SelectOption[] = [
  { value: 'bewaarbrug', label: 'Bewaarbrug' },
  { value: 'documenten2archief', label: 'Documenten2Archief' },
  { value: 'frank-console', label: 'Frank!Console' },
  { value: 'frank-flow', label: 'Frank!Flow' },
  { value: 'ipaas-dat', label: 'iPaaS DAT' },
  { value: 'ladybug', label: 'Ladybug' },
  { value: 'legacy-app', label: 'Legacy app', disabled: true },
  { value: 'zaakbrug', label: 'ZaakBrug' },
];
const environments: SelectOption[] = [
  { value: 'test', label: 'Test' },
  { value: 'acceptance', label: 'Acceptance' },
  { value: 'production', label: 'Production' },
];
const configModes: SelectOption[] = [
  { value: 'select', label: 'Select configuration' },
  { value: 'upload', label: 'Upload configuration' },
];
const periods: SelectOption[] = [
  { value: 'day', label: 'Day' },
  { value: 'week', label: 'Week' },
  { value: 'month', label: 'Month' },
];

const statuses: Status[] = [
  'healthy',
  'needs-attention',
  'starting-up',
  'failed',
  'nothing-deployed',
  'not-ready',
  'starting',
];
const badgeSizes: StatusBadgeSize[] = ['sm', 'md'];
const tagTones: TagTone[] = ['neutral', 'success', 'warning', 'error', 'info', 'indigo', 'brand'];
const issues: BannerIssue[] = [
  {
    severity: 'error',
    title: 'Certificate expired',
    detail: 'The Acceptance certificate for ipaas-dat expired yesterday.',
  },
  { severity: 'warning', title: 'Replicas not ready', detail: 'Two of three replicas on Test are not ready.' },
  { severity: 'warning', title: 'RAM near limit', detail: 'Production uses 88% of its memory.' },
];

type Environment = 'test' | 'acceptance' | 'production';
/** A value per environment: text, `null` when missing, `undefined` when the environment does not use it. */
interface Secret {
  name: string;
  values: Record<Environment, string | null | undefined>;
}

const secretEnvironments: { value: Environment; label: string }[] = [
  { value: 'test', label: 'Test' },
  { value: 'acceptance', label: 'Acceptance' },
  { value: 'production', label: 'Production' },
];
const secrets: Secret[] = [
  { name: 'db-password', values: { test: 'x', acceptance: null, production: null } },
  { name: 'api-key', values: { test: 'x', acceptance: 'x', production: null } },
  { name: 'smtp-user', values: { test: 'x', acceptance: 'x', production: 'x' } },
  { name: 'legacy-token', values: { test: 'x', acceptance: null, production: undefined } },
];
const environmentFilters: SelectOption[] = [{ value: 'all', label: 'All environments' }, ...secretEnvironments];

/** Check: has a value, cross: missing, dash: not used there. */
function hasValue(secret: Secret, environment: Environment): boolean | null {
  const value = secret.values[environment];
  return value === undefined ? null : value !== null;
}

/** The details of a secret row: its value per environment. */
function SecretValues({ secret }: { secret: Secret }) {
  return (
    <TableContainer>
      <Table>
        <thead>
          <TableHeaderRow>
            <TableHeaderCell className="w-35">Environment</TableHeaderCell>
            <TableHeaderCell>Value</TableHeaderCell>
            <TableHeaderCell>
              <span className="sr-only">Actions</span>
            </TableHeaderCell>
          </TableHeaderRow>
        </thead>
        <tbody>
          {secretEnvironments
            .filter((environment) => secret.values[environment.value] !== undefined)
            .map((environment) => (
              <TableRow key={environment.value}>
                <TableCell kind="strong">{environment.label}</TableCell>
                {secret.values[environment.value] !== null ? (
                  <>
                    <TableCell kind="mono">••••••••</TableCell>
                    <TableCell kind="actions">
                      <Button variant="secondary" size="sm">
                        Show
                      </Button>
                      <Button variant="secondary" size="sm">
                        Edit
                      </Button>
                      <Button variant="danger-outline" size="sm">
                        Delete
                      </Button>
                    </TableCell>
                  </>
                ) : (
                  <>
                    <TableCell kind="muted">— No value set</TableCell>
                    <TableCell kind="actions">
                      <Button size="sm">Add</Button>
                    </TableCell>
                  </>
                )}
              </TableRow>
            ))}
        </tbody>
      </Table>
    </TableContainer>
  );
}

const envChipSizes: EnvChipSize[] = ['sm', 'md'];

/** Handler for the static examples: they only show the button. */
function staticExample() {
  // Nothing to do.
}

export function App() {
  const toast = useToast();
  const [certificateOpen, setCertificateOpen] = useState(false);
  const [restartOpen, setRestartOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);

  function chose(action: string) {
    toast.show({ status: 'info', title: `Chose: ${action}` });
  }

  function showToast(status: ToastStatus) {
    if (status === 'error')
      toast.show({ status, title: 'Deployment failed', message: 'The image could not be pulled.' });
    else toast.show({ status, title: 'Configuration applied', message: 'Version 1.1.0 is now running on Test.' });
  }

  function received(files: File[]) {
    toast.show({ status: 'info', title: `Received ${files.map((file) => file.name).join(', ')}` });
  }

  const [range, setRange] = useState<string | null>('15m');
  const [application, setApplication] = useState<string | null>(null);
  const [query, setQuery] = useState('');
  const [environmentFilter, setEnvironmentFilter] = useState<string | null>('all');
  const [updated, setUpdated] = useState<string | null>('24h');
  const [nameSort, setNameSort] = useState<SortDirection>('ascending');
  const [page, setPage] = useState(1);
  const [tab, setTab] = useState('overview');
  const [environment, setEnvironment] = useState<DtapEnvironment | undefined>('test');
  const shownSecrets = secrets
    .filter((secret) => secret.name.includes(query.trim().toLowerCase()))
    .filter(
      (secret) => environmentFilter === 'all' || typeof secret.values[environmentFilter as Environment] === 'string',
    )
    .sort((a, b) => a.name.localeCompare(b.name) * (nameSort === 'descending' ? -1 : 1));
  const [period, setPeriod] = useState<string | null>('day');

  return (
    <main className="flex max-w-[960px] flex-col gap-12 p-8">
      <header className="flex flex-col gap-2">
        <h1 className="font-heading text-title-page">Playground · React</h1>
        <p className="text-body text-secondary">
          Every component in every variant and state. The Angular and React playgrounds show the same page, and the
          parity tests compare them pixel by pixel.
        </p>
        <p className="text-body-small text-muted">
          Add <code className="font-mono text-mono-small">?theme=dark</code> or{' '}
          <code className="font-mono text-mono-small">?density=comfortable</code> to the address to switch the theme.
        </p>
      </header>

      <section className="flex flex-col gap-4">
        <header className="flex flex-col gap-1">
          <h2 className="font-heading text-title-section">Button</h2>
          <p className="text-body text-secondary">
            Starts an action. The variant shows how important or risky the action is: primary for the main action on a
            screen, secondary and ghost for the rest, danger and danger outline for destructive actions. Three sizes; md
            is the default.
          </p>
        </header>
        <div id="buttons" className="flex w-fit flex-col gap-4 p-1">
          {variants.map((variant) => (
            <div key={variant.value} className="flex items-center gap-3">
              <span className="w-28 text-label text-secondary">{variant.label}</span>
              {sizes.map((size) => (
                <Button key={size} variant={variant.value} size={size}>
                  Button
                </Button>
              ))}
              <Button variant={variant.value} disabled>
                Disabled
              </Button>
            </div>
          ))}
        </div>
        <div id="button-extras" className="flex w-fit items-center gap-3 p-1">
          <span className="w-28 text-label text-secondary">Icons, loading</span>
          <Button variant="secondary">
            <Upload /> Upload
          </Button>
          <Button>
            Next <ArrowRight />
          </Button>
          <Button loading>Saving</Button>
          <Button variant="secondary" size="sm" loading>
            Loading
          </Button>
          <Spinner size="sm" />
          <Spinner />
          <Spinner size="lg" />
        </div>
      </section>

      <section className="flex flex-col gap-4">
        <header className="flex flex-col gap-1">
          <h2 className="font-heading text-title-section">Icon button</h2>
          <p className="text-body text-secondary">
            A button with only an icon, for toolbars and table rows. It has no visible text, so it always gets a label
            for screen readers. Primary is round and meant for one main action, like adding an item.
          </p>
        </header>
        <div id="icon-buttons" className="flex w-fit flex-col gap-4 p-1">
          {iconVariants.map((variant) => (
            <div key={variant.value} className="flex items-center gap-3">
              <span className="w-28 text-label text-secondary">{variant.label}</span>
              <IconButton variant={variant.value} size="sm" label="Settings">
                <Settings />
              </IconButton>
              <IconButton variant={variant.value} label="Settings">
                <Settings />
              </IconButton>
              <IconButton variant={variant.value} label="Settings" disabled>
                <Settings />
              </IconButton>
            </div>
          ))}
        </div>
      </section>

      <section className="flex flex-col gap-4">
        <header className="flex flex-col gap-1">
          <h2 className="font-heading text-title-section">Select</h2>
          <p className="text-body text-secondary">
            Picks one value from a short list. Opens with a click, Enter, Space or the arrow keys; disabled options are
            skipped. Works with Angular forms and as a controlled React component.
          </p>
        </header>
        <div id="selects" className="grid w-[760px] grid-cols-3 gap-4 p-1">
          <div className="flex flex-col gap-1.5">
            <span className="text-label text-secondary">Placeholder</span>
            <Select id="select-placeholder" aria-label="Time range" options={ranges} />
          </div>
          <div className="flex flex-col gap-1.5">
            <span className="text-label text-secondary">Filled</span>
            <Select id="select-filled" aria-label="Time range" options={ranges} value={range} onChange={setRange} />
          </div>
          <div className="flex flex-col gap-1.5">
            <span className="text-label text-secondary">Disabled</span>
            <Select id="select-disabled" aria-label="Time range" options={ranges} value="1h" disabled />
          </div>
        </div>
      </section>

      <section className="flex flex-col gap-4">
        <header className="flex flex-col gap-1">
          <h2 className="font-heading text-title-section">Combobox</h2>
          <p className="text-body text-secondary">
            Picks one value from a long list: type to filter it, or open the whole list with the arrow keys or the
            chevron. Emptying the field clears the choice; other text goes back to the chosen option when you leave.
          </p>
        </header>
        <div id="comboboxes" className="grid w-[760px] grid-cols-3 gap-4 p-1">
          <div className="flex flex-col gap-1.5">
            <span className="text-label text-secondary">Empty</span>
            <ComboBox
              aria-label="Application"
              placeholder="Search applications…"
              options={applications}
              value={application}
              onChange={setApplication}
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <span className="text-label text-secondary">Filled</span>
            <ComboBox aria-label="Application" options={applications} defaultValue="ladybug" />
          </div>
          <div className="flex flex-col gap-1.5">
            <span className="text-label text-secondary">Disabled</span>
            <ComboBox aria-label="Application" options={applications} defaultValue="ladybug" disabled />
          </div>
        </div>
      </section>

      <section className="flex flex-col gap-4">
        <header className="flex flex-col gap-1">
          <h2 className="font-heading text-title-section">Text fields</h2>
          <p className="text-body text-secondary">
            Text input, textarea and select inside a form field, with a label, help text and an error message. The field
            connects the label and messages to the control for screen readers. Disabled styling follows the control,
            also when an Angular form disables it.
          </p>
        </header>
        <div id="fields" className="grid w-[760px] grid-cols-3 gap-4 p-1">
          <FormField label="Name" required help="Lowercase letters, numbers and dashes.">
            <TextInput placeholder="my-app" />
          </FormField>
          <FormField label="Name" required error="Use only lowercase letters, numbers and dashes.">
            <TextInput defaultValue="My App" />
          </FormField>
          <FormField label="Name" help="Set when the app was created.">
            <TextInput defaultValue="frank-app" disabled />
          </FormField>
          <FormField label="Change note" help="Shown in the deployment history.">
            <Textarea placeholder="Describe the change…" />
          </FormField>
          <FormField label="Change note" error="Write at least 10 characters.">
            <Textarea defaultValue="abc" />
          </FormField>
          <FormField label="Change note" help="Shown in the deployment history.">
            <Textarea defaultValue="Read-only note" disabled />
          </FormField>
          <FormField label="Environment" help="Where the app runs.">
            <Select options={environments} placeholder="Choose an environment" />
          </FormField>
          <FormField label="Environment" required error="Choose an environment.">
            <Select options={environments} placeholder="Choose an environment" />
          </FormField>
          <FormField label="Environment" help="Where the app runs.">
            <Select options={environments} defaultValue="test" disabled />
          </FormField>
        </div>
      </section>

      <section className="flex flex-col gap-4">
        <header className="flex flex-col gap-1">
          <h2 className="font-heading text-title-section">Search</h2>
          <p className="text-body text-secondary">
            Filters a list as you type. Once there is text, a clear button appears; Escape clears the text too.
          </p>
        </header>
        <div id="search" className="grid w-[760px] grid-cols-3 gap-4 p-1">
          <Search placeholder="Search applications…" />
          <Search placeholder="Search applications…" defaultValue="frank" />
          <Search placeholder="Search applications…" disabled />
        </div>
      </section>

      <section className="flex flex-col gap-4">
        <header className="flex flex-col gap-1">
          <h2 className="font-heading text-title-section">Checkbox, radio and toggle</h2>
          <p className="text-body text-secondary">
            Each is a real checkbox or radio inside its label, so the whole label is clickable and keyboard, forms and
            screen readers work as usual. A toggle applies a setting at once; a checkbox is part of a form that is saved
            later. Radios in a group move with the arrow keys.
          </p>
        </header>
        <div id="choices" className="grid w-[760px] grid-cols-3 gap-4 p-1">
          <div className="flex flex-col gap-2">
            <Checkbox>Unchecked</Checkbox>
            <Checkbox defaultChecked>Checked</Checkbox>
            <Checkbox indeterminate>Indeterminate</Checkbox>
            <Checkbox disabled>Disabled</Checkbox>
            <Checkbox defaultChecked disabled>
              Disabled checked
            </Checkbox>
          </div>
          <div className="flex flex-col gap-4">
            <RadioGroup aria-label="Environment" options={environments} defaultValue="test" />
            <RadioGroup aria-label="Environment" options={environments} defaultValue="test" disabled />
          </div>
          <div className="flex flex-col gap-2">
            <Toggle defaultChecked>Auto-restart</Toggle>
            <Toggle>Notifications</Toggle>
            <Toggle disabled>Disabled</Toggle>
            <Toggle defaultChecked disabled>
              Disabled on
            </Toggle>
          </div>
          <RadioGroup
            className="col-span-3"
            aria-label="Environment"
            orientation="horizontal"
            options={environments}
            defaultValue="acceptance"
          />
        </div>
      </section>

      <section className="flex flex-col gap-4">
        <header className="flex flex-col gap-1">
          <h2 className="font-heading text-title-section">Segmented control</h2>
          <p className="text-body text-secondary">
            Switches between two or three views or modes. It is a radio group underneath, so the arrow keys move the
            selection.
          </p>
        </header>
        <div id="segments" className="flex w-fit flex-col items-start gap-4 p-1">
          <SegmentedControl aria-label="Configuration" options={configModes} defaultValue="select" />
          <SegmentedControl aria-label="Period" options={periods} value={period} onChange={setPeriod} />
        </div>
      </section>

      <section className="flex flex-col gap-4">
        <header className="flex flex-col gap-1">
          <h2 className="font-heading text-title-section">Status badge and tags</h2>
          <p className="text-body text-secondary">
            A status badge shows the state of an app or environment, always with a glyph and a label, so it does not
            rely on colour. Tags label a property or a check result; file type tags show what kind of file it is.
          </p>
        </header>
        <div id="status" className="flex w-fit flex-col gap-4 p-1">
          {badgeSizes.map((size) => (
            <div key={size} className="flex flex-wrap items-center gap-2">
              <span className="w-28 text-label text-secondary">Status {size}</span>
              {statuses.map((status) => (
                <StatusBadge key={status} status={status} size={size} />
              ))}
            </div>
          ))}
          <div className="flex flex-wrap items-center gap-2">
            <span className="w-28 text-label text-secondary">Tags</span>
            {tagTones.map((tone) => (
              <Tag key={tone} tone={tone}>
                {tone}
              </Tag>
            ))}
            <Tag tone="success">
              <Check aria-hidden /> Format valid
            </Tag>
            <FileTypeTag>jar</FileTypeTag>
            <FileTypeTag>pem</FileTypeTag>
          </div>
        </div>
      </section>

      <section className="flex flex-col gap-4">
        <header className="flex flex-col gap-1">
          <h2 className="font-heading text-title-section">Page banner</h2>
          <p className="text-body text-secondary">
            A message about the whole page, below the page header. Errors and warnings are announced to screen readers
            when they appear. The grouped banner lists several issues, each with its own severity.
          </p>
        </header>
        <div id="banners" className="flex w-[800px] flex-col gap-3 p-1">
          <PageBanner tone="warning" title="Needs attention">
            Two replicas are not ready and RAM is near its limit.
          </PageBanner>
          <PageBanner tone="error" title="Certificate expired">
            Renew it before the next deployment.
          </PageBanner>
          <PageBanner tone="info" title="Maintenance window">
            Saturday 02:00–04:00, deployments are paused.
          </PageBanner>
          <PageBanner tone="success" title="Configuration applied">
            Version 1.1.0 is now running on Test.
          </PageBanner>
          <PageBannerGrouped title="3 issues need attention" summary="1 error · 2 warnings" issues={issues} />
        </div>
      </section>

      <section className="flex flex-col gap-4">
        <header className="flex flex-col gap-1">
          <h2 className="font-heading text-title-section">Toast</h2>
          <p className="text-body text-secondary">
            A short message about something that just happened, in the bottom-right corner. Toasts close by themselves,
            except errors: those stay until you close them.
          </p>
        </header>
        <div id="toasts" className="flex w-fit flex-col gap-2 p-1">
          <Toast
            status="success"
            title="Configuration applied"
            message="Version 1.1.0 is now running on Test."
            onClose={staticExample}
          />
          <Toast
            status="error"
            title="Deployment failed"
            message="The image could not be pulled."
            onClose={staticExample}
          />
          <Toast
            status="warning"
            title="Certificate expires soon"
            message="In 12 days, on Acceptance."
            onClose={staticExample}
          />
          <Toast status="info" title="New version available" onClose={staticExample} />
        </div>
        <div className="flex gap-3">
          <Button variant="secondary" onClick={() => showToast('success')}>
            Show a success toast
          </Button>
          <Button variant="secondary" onClick={() => showToast('error')}>
            Show an error toast
          </Button>
        </div>
      </section>

      <section className="flex flex-col gap-4">
        <header className="flex flex-col gap-1">
          <h2 className="font-heading text-title-section">Progress meter</h2>
          <p className="text-body text-secondary">
            How full a resource is. The level follows the value (busy from 70%, near limit from 85%), in colour and in
            words.
          </p>
        </header>
        <div id="meters" className="grid w-[640px] grid-cols-2 gap-6 p-1">
          <ProgressMeter label="Processor (CPU)" value={45} valueText="45% of 500m" />
          <ProgressMeter label="Memory (RAM)" value={72} valueText="72% of 1 GiB" />
          <ProgressMeter label="Memory (RAM)" value={88} valueText="88% of 1 GiB" />
          <ProgressMeter label="Storage" value={100} valueText="10 of 10 GiB" />
        </div>
      </section>

      <section className="flex flex-col gap-4">
        <header className="flex flex-col gap-1">
          <h2 className="font-heading text-title-section">Empty state</h2>
          <p className="text-body text-secondary">Shown where content will appear, with what to do next.</p>
        </header>
        <div id="empty" className="w-[480px] rounded-lg border border-default bg-surface">
          <EmptyState
            icon={<Inbox />}
            title="No configuration yet"
            description="Upload a .jar to Test. From there you promote it to Acceptance and Production."
          >
            <Button>
              <Upload /> Upload configuration
            </Button>
          </EmptyState>
        </div>
      </section>

      <section className="flex flex-col gap-4">
        <header className="flex flex-col gap-1">
          <h2 className="font-heading text-title-section">File upload</h2>
          <p className="text-body text-secondary">
            Drop a file on the area or browse for one; the browse button works with the keyboard. File rows show the
            chosen or current file with its check result. Try dropping a file: a toast shows what arrived.
          </p>
        </header>
        <div id="files" className="flex w-[480px] flex-col gap-3 p-1">
          <FileDropArea
            accept=".pem,.crt,.cer,.p12,.pfx"
            hint="Supports .pem, .crt, .cer, .p12 and .pfx files"
            onFiles={received}
          />
          <FileDropArea accept=".jar" hint=".jar · max 50 MB" error="File type not supported." onFiles={received} />
          <FileDropArea size="compact" accept=".jar" hint=".jar · max 50 MB" onFiles={received} />
          <FileRow name="documenten2archief-1.2.0.jar" meta="24.3 MB" state="valid" onAction={staticExample} />
          <FileRow name="documenten2archief-1.2.0.zip" meta="24.3 MB" state="invalid" onAction={staticExample} />
          <FileRow
            name="documenten2archief-1.1.0.jar"
            meta="Uploaded 7 Aug 2026"
            state="current"
            onAction={staticExample}
          />
        </div>
      </section>

      <section className="flex flex-col gap-4">
        <header className="flex flex-col gap-1">
          <h2 className="font-heading text-title-section">Cards and lists</h2>
          <p className="text-body text-secondary">
            A card groups content under a title, with an action next to it or buttons in a footer. A key-value list
            shows facts about one thing.
          </p>
        </header>
        <div id="cards" className="grid grid-cols-2 items-start gap-4">
          <Card title="Versions" meta="Updated 9 Oct 2026">
            <KeyValueList>
              <KeyValue label="Framework">
                10.3 <Tag tone="success">Latest</Tag>
              </KeyValue>
              <KeyValue label="Configuration">1.1.0</KeyValue>
              <KeyValue label="Serial number" mono>
                5E6D546932FB5EB3D3D8
              </KeyValue>
            </KeyValueList>
          </Card>
          <Card
            title="Configuration"
            action={
              <Button variant="secondary" size="sm">
                Edit
              </Button>
            }
            footer={
              <>
                <Button>Apply configuration</Button>
                <Button variant="secondary">Manage configurations</Button>
              </>
            }
          >
            <p className="text-body text-secondary">documenten2archief 1.1.0 runs on Test and Acceptance.</p>
          </Card>
        </div>
      </section>

      <section className="flex flex-col gap-4">
        <header className="flex flex-col gap-1">
          <h2 className="font-heading text-title-section">Tables</h2>
          <p className="text-body text-secondary">
            Search and filters above a table; a Section card around it. Open a row to see its values per environment,
            sort by name, and page through long lists. Tabs switch between views of the same thing.
          </p>
        </header>
        <div id="table" className="flex flex-col gap-4">
          <FilterToolbar>
            <Search placeholder="Search secrets…" aria-label="Search secrets" value={query} onChange={setQuery} />
            <Select
              aria-label="Environment"
              options={environmentFilters}
              value={environmentFilter}
              onChange={setEnvironmentFilter}
            />
            <Select aria-label="Time range" options={ranges} value={updated} onChange={setUpdated} />
          </FilterToolbar>
          <Card title="Secrets" description="Values per environment. Open a row to see and change them." flush>
            <Table>
              <thead>
                <TableHeaderRow expandable>
                  <TableHeaderCell sort={nameSort} onSortChange={setNameSort}>
                    Name
                  </TableHeaderCell>
                  {secretEnvironments.map((environment) => (
                    <TableHeaderCell key={environment.value} className="w-35">
                      {environment.label}
                    </TableHeaderCell>
                  ))}
                  <TableHeaderCell className="w-16">
                    <span className="sr-only">Actions</span>
                  </TableHeaderCell>
                </TableHeaderRow>
              </thead>
              <tbody>
                {shownSecrets.map((secret) => (
                  <TableRow
                    key={secret.name}
                    details={<SecretValues secret={secret} />}
                    expandLabel={`Values of ${secret.name}`}
                  >
                    <TableCell kind="strong">{secret.name}</TableCell>
                    {secretEnvironments.map((environment) => (
                      <TableCell key={environment.value}>
                        <CheckMark
                          value={hasValue(secret, environment.value)}
                          label={hasValue(secret, environment.value) === null ? 'Not used' : undefined}
                        />
                      </TableCell>
                    ))}
                    <TableCell kind="actions">
                      <IconButton variant="danger" size="sm" label={`Delete ${secret.name}`}>
                        <Trash />
                      </IconButton>
                    </TableCell>
                  </TableRow>
                ))}
                {shownSecrets.length === 0 && (
                  <TableRow>
                    <TableCell kind="muted" colSpan={6}>
                      No secrets match the filters.
                    </TableCell>
                  </TableRow>
                )}
              </tbody>
            </Table>
          </Card>
          <Pagination page={page} onPageChange={setPage} pageSize={25} total={312} />
        </div>
        <Tabs selected={tab} onSelectedChange={setTab} id="tabs">
          <TabList aria-label="Application">
            <Tab value="overview">Overview</Tab>
            <Tab value="secrets">Secrets</Tab>
            <Tab value="certificates">Certificates</Tab>
            <Tab value="logs" disabled>
              Logs
            </Tab>
          </TabList>
          <TabPanel value="overview">
            <p className="text-body">Health and versions of the application.</p>
          </TabPanel>
          <TabPanel value="secrets">
            <p className="text-body">Secrets and their values per environment.</p>
          </TabPanel>
          <TabPanel value="certificates">
            <p className="text-body">Certificates and when they expire.</p>
          </TabPanel>
          <TabPanel value="logs">
            <p className="text-body">Logs of the last seven days.</p>
          </TabPanel>
        </Tabs>
      </section>

      <section className="flex flex-col gap-4">
        <header className="flex flex-col gap-1">
          <h2 className="font-heading text-title-section">Environments</h2>
          <p className="text-body text-secondary">
            Quiet environments, loud Production: the label tells them apart, colour is a hint. A chip names the
            environment, a stripe runs along the top of the app, a switcher changes it, and a summary shows its status
            and versions.
          </p>
        </header>
        <div id="environments" className="flex flex-col gap-6">
          {envChipSizes.map((size) => (
            <div key={size} className="flex flex-wrap items-center gap-3">
              {environmentOrder.map((env) => (
                <EnvChip key={env} environment={env} size={size} />
              ))}
            </div>
          ))}
          <div className="flex flex-col gap-3">
            {environmentOrder.map((env) => (
              <EnvStripe key={env} environment={env} />
            ))}
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <EnvSwitcher value={environment} onChange={setEnvironment} />
            <EnvSwitcher label="Environment of the copy" environments={['test', 'acc', 'prod']} defaultValue="prod" />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <EnvSummary
              className="rounded-lg border border-default"
              href="#environments"
              environment="test"
              status="healthy"
            >
              <EnvVersion label="Configuration">1.1.0</EnvVersion>
              <EnvVersion label="Framework">10.3</EnvVersion>
            </EnvSummary>
            <EnvSummary className="rounded-lg border border-default" environment="prod" status="needs-attention">
              <EnvVersion label="Configuration">1.0.4</EnvVersion>
              <EnvVersion label="Framework">10.2</EnvVersion>
            </EnvSummary>
          </div>
        </div>
      </section>

      <section className="flex flex-col gap-4">
        <header className="flex flex-col gap-1">
          <h2 className="font-heading text-title-section">App shell</h2>
          <p className="text-body text-secondary">
            The frame of an app: the env stripe, the app rail with the main sections (their names show as tooltips), the
            sidebar with the pages of the current app, and the page header. Below 1024px the sidebar starts closed and
            opens over the page.
          </p>
        </header>
        <div id="app-shell" className="h-[600px] w-[896px] overflow-hidden rounded-lg border border-default">
          <AppLayout
            environment="test"
            rail={
              <AppRail
                brand={
                  <a href="#app-shell" aria-label="Home">
                    <AppLogo product="frank" />
                  </a>
                }
                bottom={
                  <>
                    <SidebarToggle />
                    <RailItem label="Log out">
                      <LogOut />
                    </RailItem>
                  </>
                }
              >
                <RailItem label="Applications" href="#app-shell" current>
                  <LayoutGrid />
                </RailItem>
                <RailItem label="Monitoring" href="#app-shell">
                  <Activity />
                </RailItem>
                <RailItem label="Settings" href="#app-shell">
                  <Settings />
                </RailItem>
              </AppRail>
            }
            sidebar={
              <Sidebar>
                <SidebarBack href="#app-shell">Applications</SidebarBack>
                <SidebarApp name="Documenten2Archief" />
                <SidebarDivider />
                <SidebarNav label="Application">
                  <NavItem href="#app-shell" current>
                    <Layers />
                    Environments
                  </NavItem>
                  <NavItem href="#app-shell">
                    <KeyRound />
                    Secret aliases
                  </NavItem>
                  <NavItem href="#app-shell">
                    <ShieldCheck />
                    Certificates
                  </NavItem>
                  <NavItem href="#app-shell">
                    <SlidersHorizontal />
                    Properties
                  </NavItem>
                  <NavItem href="#app-shell">
                    <FileCode />
                    Configurations
                  </NavItem>
                  <NavItem href="#app-shell">
                    <Settings />
                    Settings
                  </NavItem>
                </SidebarNav>
              </Sidebar>
            }
          >
            <div className="flex flex-col gap-6 p-8">
              <PageHeader
                title="Test"
                breadcrumb={
                  <Breadcrumb>
                    <BreadcrumbItem href="#app-shell">Applications</BreadcrumbItem>
                    <BreadcrumbItem href="#app-shell">Documenten2Archief</BreadcrumbItem>
                    <BreadcrumbItem>Test</BreadcrumbItem>
                  </Breadcrumb>
                }
                before={<EnvChip environment="test" size="md" />}
                after={<StatusBadge status="needs-attention" size="md" />}
                actions={
                  <>
                    <Button variant="secondary">
                      <RotateCcw />
                      Restart
                    </Button>
                    <Button variant="secondary">
                      Console
                      <ExternalLink />
                    </Button>
                  </>
                }
              />
              <EnvSummary
                className="rounded-lg border border-default bg-surface"
                environment="test"
                status="needs-attention"
              >
                <EnvVersion label="Configuration">1.1.0</EnvVersion>
                <EnvVersion label="Framework">10.3</EnvVersion>
              </EnvSummary>
            </div>
          </AppLayout>
        </div>
        <div id="page-headers" className="flex w-[896px] flex-col gap-8 p-1">
          <PageHeader
            title="Applications"
            description="2 applications"
            actions={
              <Button>
                <Plus />
                Create application
              </Button>
            }
          />
          <PageHeader
            title="Documenten2Archief"
            description="Frank!Framework"
            breadcrumb={
              <Breadcrumb>
                <BreadcrumbItem href="#page-headers">Applications</BreadcrumbItem>
                <BreadcrumbItem>Documenten2Archief</BreadcrumbItem>
              </Breadcrumb>
            }
          />
          <div className="flex items-center gap-3">
            <AppLogo product="framework" />
            <AppLogo product="framework" size={28} />
            <AppLogo product="gateway" />
            <AppLogo product="gateway" size={28} />
            <AppLogo product="frank" />
            <AppLogo product="frank" size={28} />
          </div>
        </div>
      </section>

      <section className="flex flex-col gap-4">
        <header className="flex flex-col gap-1">
          <h2 className="font-heading text-title-section">Menus, dialogs and hints</h2>
          <p className="text-body text-secondary">
            A dropdown menu lists actions; a modal asks for input or confirmation on top of the page; a popover shows
            details next to its button; a tooltip names an icon button on hover or keyboard focus. Focus moves into each
            overlay, Escape closes it and focus returns to the button that opened it.
          </p>
        </header>
        <div id="overlays" className="flex w-fit flex-wrap items-center gap-3 p-1">
          <DropdownMenu
            trigger={
              <Button id="menu-trigger" variant="secondary">
                Version actions <ChevronDown />
              </Button>
            }
          >
            <MenuItem id="restore-test" icon={<RotateCcw />} onAction={() => chose('Restore to Test')}>
              Restore to Test
            </MenuItem>
            <MenuItem id="restore-acceptance" icon={<RotateCcw />} onAction={() => chose('Restore to Acceptance')}>
              Restore to Acceptance
            </MenuItem>
            <MenuItem id="restore-production" icon={<RotateCcw />} disabled>
              Restore to Production
            </MenuItem>
            <MenuItem id="download" icon={<Download />} onAction={() => chose('Download configuration')}>
              Download configuration
            </MenuItem>
            <MenuSeparator />
            <MenuItem id="delete" icon={<Trash />} destructive onAction={() => chose('Delete version')}>
              Delete version
            </MenuItem>
          </DropdownMenu>
          <Popover
            trigger={
              <Button id="popover-trigger" variant="secondary">
                Details
              </Button>
            }
            aria-label="Deployment details"
          >
            <p className="text-body-strong">Version 1.2.0</p>
            <p className="text-body-small text-secondary">Deployed to Test on 7 Aug 2026 by Frank.</p>
          </Popover>
          <Tooltip content="Open the settings">
            <IconButton id="tooltip-trigger" variant="outline" label="Settings">
              <Settings />
            </IconButton>
          </Tooltip>
          <Button variant="secondary" onClick={() => setCertificateOpen(true)}>
            Add certificate
          </Button>
          <Button variant="secondary" onClick={() => setRestartOpen(true)}>
            Restart Test
          </Button>
          <Button variant="danger-outline" onClick={() => setDeleteOpen(true)}>
            Delete version
          </Button>
        </div>

        <Modal
          open={certificateOpen}
          onOpenChange={setCertificateOpen}
          title="Add certificate"
          subtitle="Upload a certificate for one environment. It is used for outgoing connections."
          footer={
            <>
              <Button variant="secondary" onClick={() => setCertificateOpen(false)}>
                Cancel
              </Button>
              <Button onClick={() => setCertificateOpen(false)}>Add certificate</Button>
            </>
          }
        >
          <FormField label="Environment" required>
            <Select options={environments} placeholder="Choose an environment" />
          </FormField>
          <FormField label="Alias" help="How the certificate is referred to in configurations.">
            <TextInput placeholder="partner-api" />
          </FormField>
        </Modal>

        <Modal
          open={restartOpen}
          onOpenChange={setRestartOpen}
          title="Restart Test?"
          layout="confirm"
          footer={
            <>
              <Button variant="secondary" onClick={() => setRestartOpen(false)}>
                Cancel
              </Button>
              <Button onClick={() => setRestartOpen(false)}>Restart</Button>
            </>
          }
        >
          The app on Test is unavailable for about a minute while it restarts.
        </Modal>

        <Modal
          open={deleteOpen}
          onOpenChange={setDeleteOpen}
          title="Delete version 1.1.0?"
          layout="confirm"
          role="alertdialog"
          footer={
            <>
              <Button variant="secondary" onClick={() => setDeleteOpen(false)}>
                Cancel
              </Button>
              <Button variant="danger" onClick={() => setDeleteOpen(false)}>
                Delete
              </Button>
            </>
          }
        >
          This removes the version and its history. It cannot be undone.
        </Modal>
      </section>
    </main>
  );
}
