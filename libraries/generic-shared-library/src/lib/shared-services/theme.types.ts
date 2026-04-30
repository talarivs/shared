/**
 * Theme System — Type Definitions
 *
 * Centralized theme configuration types.
 * Every UI element reads its colors/styles from these interfaces.
 *
 * Resolution order (highest to lowest priority):
 *   widgetOverrides > dashboardOverrides > centralTheme
 */

// ============ CATEGORY INTERFACES ============

export interface SidebarTheme {
  bg: string;
  text: string;
  hoverBg: string;
  activeBg: string;
  borderColor: string;
}

export interface ToolbarTheme {
  bg: string;
  text: string;
  shadow: string;
}

export interface ContentTheme {
  bg: string;
  text: string;
  headingText: string;
  /**
   * Optional background image for the dashboard content area.
   * Accepts any CSS `url(...)` value (data URL, http URL, etc.).
   * Surfaced to CSS as `--dvm-content-bg-image`.
   */
  bgImage?: string;
}

export interface LayoutTheme {
  sidebar: SidebarTheme;
  toolbar: ToolbarTheme;
  content: ContentTheme;
}

export interface CardTheme {
  bg: string;
  headerBg: string;
  headerText: string;
  bodyBg: string;
  borderColor: string;
  shadow: string;
  hoverShadow: string;
  /**
   * Optional CSS length for card corner radius (e.g. "0px", "8px", "16px").
   * Surfaced to CSS as `--dvm-card-border-radius`. Defaults to 8px in styles.scss.
   */
  borderRadius?: string;
  /**
   * Optional CSS length for card body horizontal padding (e.g. "8px", "20px").
   * Surfaced as `--dvm-card-body-padding`. Drives the "Card padding" density
   * choice in the Custom Theme tab (compact / comfortable / spacious).
   */
  padding?: string;
}

export interface ChartTheme {
  palette: string[];
  bg: string;
  textColor: string;
  axisLineColor: string;
  axisLabelColor: string;
  splitLineColor: string;
  legendTextColor: string;
  emphasisShadowColor: string;
  dataLabelInside: string;
  dataLabelOutside: string;
}

export interface TooltipTheme {
  bg: string;
  borderColor: string;
  textColor: string;
  fontSize: number;
}

export interface TableTheme {
  headerBg: string;
  headerText: string;
  rowBg: string;
  altRowBg: string;
  hoverBg: string;
  borderColor: string;
  commonBg: string;
  nonCommonBg: string;
  frozenBg: string;
  frozenBorderColor: string;
}

export interface FilterTheme {
  bg: string;
  borderColor: string;
  text: string;
  iconColor: string;
  /** Optional override for dropdown option hover/selected background. */
  optionHoverBg?: string;
  /** Optional override for dropdown option hover/selected text color.
   *  High-contrast themes need this because the bright hover bg leaves
   *  the default light text unreadable. */
  optionHoverText?: string;
}

export interface StatCardTheme {
  bg: string;
  titleColor: string;
  valueColor: string;
  borderColor: string;
  shadow: string;
}

export interface LegendTheme {
  textColor: string;
  borderColor: string;
  hoverBg: string;
  activeBg: string;
  arrowColor: string;
}

export interface DialogTheme {
  bg: string;
  headerBg: string;
  headerText: string;
  bodyText: string;
  borderColor: string;
  confirmBtnBg: string;
  confirmBtnText: string;
  cancelBtnBg: string;
  cancelBtnText: string;
}

export interface FormTheme {
  bg: string;
  labelColor: string;
  inputBg: string;
  inputBorder: string;
  inputText: string;
  focusBorder: string;
  errorColor: string;
  placeholderColor: string;
}

export interface ButtonTheme {
  primaryBg: string;
  primaryText: string;
  primaryHoverBg: string;
  secondaryBg: string;
  secondaryText: string;
  disabledBg: string;
  /**
   * Optional CSS length for primary/filter button corner radius. Surfaced as
   * `--dvm-btn-border-radius` AND `--dvm-filter-radius` so the chosen shape
   * (Square / Rounded / Pill) applies to action buttons + filter buttons in
   * lockstep.
   */
  borderRadius?: string;
}

export interface ScrollbarTheme {
  trackBg: string;
  thumbBg: string;
  borderColor: string;
}

// ============ ROOT THEME ============

export interface Theme {
  name: string;
  /**
   * Optional global font family stack. When set, becomes --dvm-font-family.
   * Primarily driven by the Custom Theme tab; preset themes can inherit the
   * app default by omitting it.
   */
  fontFamily?: string;
  /**
   * Optional CSS length controlling the gap between dashboard widgets.
   * Surfaced as `--dvm-widget-gap`; consumed by `DashboardComponent.gridStyle`
   * as a fallback over the JSON-configured gap so the Custom Theme tab's
   * "Widget spacing" choice (Compact / Comfortable / Spacious) overrides
   * the dashboard's own default.
   */
  widgetGap?: string;
  layout: LayoutTheme;
  card: CardTheme;
  chart: ChartTheme;
  tooltip: TooltipTheme;
  table: TableTheme;
  filter: FilterTheme;
  statCard: StatCardTheme;
  legend: LegendTheme;
  dialog: DialogTheme;
  form: FormTheme;
  button: ButtonTheme;
  scrollbar: ScrollbarTheme;
}

// ============ UTILITY TYPES ============

/** Recursive partial — allows overriding any subset of the theme. */
export type DeepPartial<T> = {
  [P in keyof T]?: T[P] extends (infer U)[]
    ? U[]
    : T[P] extends object
      ? DeepPartial<T[P]>
      : T[P];
};

// ============ THEME MANIFEST ============

/**
 * Entry in the theme registry — describes a selectable theme in the UI.
 * Loaded from assets/theme-config/themes-manifest.json
 */
export interface ThemeManifestEntry {
  id: string;
  name: string;
  type: 'light' | 'dark';
  preview: {
    primary: string;
    surface: string;
    accent: string;
  };
}

export interface ThemeManifest {
  defaultTheme: string;
  themes: ThemeManifestEntry[];
}

// ============ CUSTOM PRESETS ============

/**
 * A user-created custom template — saved alongside the built-in templates so
 * the user can pick / edit it later. Persisted as a JSON list in
 * localStorage under `dvm.theme.customPresets`.
 */
export interface CustomPreset {
  /** Unique id, generated on creation (e.g. `custom-1740000000000`). */
  id: string;
  /** Display name shown on the card (e.g. `Custom 1`). */
  name: string;
  /** The base template the customs were applied on top of when saved. */
  baseTemplate: string;
  /** The user's overrides — same shape `ThemeService.customOverrides` uses. */
  overrides: DeepPartial<Theme>;
}
