/**
 * Utils Barrel File
 * Export all utility functions for easy importing
 *
 * Usage:
 * import { formatValueLabel, buildLegendConfig, matchValue } from '@shared-lib/utils';
 */

// ============ CHART UTILITIES ============
export {
  // Types
  type ChartConfig,
  type TooltipConfig,
  type TooltipFieldConfig,
  type LegendConfig,
  type GridConfig,
  type SeriesConfig,
  type LabelConfig,
  // Legend
  buildLegendConfig,
  // Grid
  buildGridConfig,
  // Tooltip
  buildTooltipConfig,
  buildStackedBarTooltipFormatter,
  // Configurable Tooltip
  formatTooltipValue,
  getTooltipLabel,
  buildConfigurableTooltipFormatter,
  buildConfigurableStackedTooltipFormatter,
  buildTreemapTooltipFormatter,
  // Series
  buildSeriesWithLabels,
  buildTotalLabelSeries,
  sortSeriesByTotal,
  calculateCategoryTotals,
  convertToPercentage,
  // Axis
  buildXAxisConfig,
  buildYAxisConfig,
  buildCategoryAxisFormatter,
  buildLegendNameFormatter,
  // Format
  formatValueLabel,
  formatPercentageLabel,
  formatNumberWithCommas,
  formatIntegerWithCommas,
  // Legend Selection
  buildLegendSelectedState,
  applyOpacityToSeries,
  resetSeriesOpacity,
} from './chart.utils';

// ============ DATA TRANSFORM UTILITIES ============
export {
  // Types
  type CategorySeriesData,
  type FlatDataItem,
  type SeriesDataItem,
  type ChartDataResult,
  type DataTransformConfig,
  // Data Parsing
  parseChartData,
  parseFlatArrayData,
  parseDictionaryData,
  parseStandardData,
  // Aggregation
  groupBy,
  sumByGroup,
  pivotData,
  // Array Utils
  unique,
  flattenDeep,
  sortByProperty,
  orderByCustom,
  // Table Utils
  filterTableData,
  searchTableData,
  paginate,
  getPaginationInfo,
  // Inline Data
  isInlineData,
  getDataSourceInfo,
} from './data-transform.utils';

// ============ FILTER UTILITIES ============
export {
  // Types
  type MatchMode,
  type FilterRule,
  type FilterPayload,
  type CrossFilterConfig,
  type LegendSyncData,
  // Category Matching
  matchValue,
  findMatchingCategories,
  findMatchingIndices,
  // Series Matching
  findIndicesByNames,
  // Filter Payload
  buildFilterPayload,
  buildQueryParams,
  normalizeFilterValues,
  // Cross-Filter
  shouldWidgetReload,
  getFilterListenerArray,
  buildLegendSyncData,
  buildCategoryFilterData,
  // Filter State
  mergeFilters,
  isFilterEmpty,
  getSelectedFilterKeys,
  removeEmptyFilters,
  // Table Cross-Filter
  filterRowsByCrossFilter,
  getUniqueColumnValues,
} from './filter.utils';

// ============ COLOR UTILITIES ============
export {
  // Types
  type ColorConfig,
  // Color Retrieval
  getSeriesColor,
  getColorsForIndices,
  buildColorMap,
  // Color Matching
  normalizeColor,
  colorsMatch,
  findIndicesByColors,
  hasMatchingColors,
  // Palettes
  DEFAULT_CHART_COLORS,
  EXTENDED_CHART_COLORS,
  getThemePalette,
  getDefaultColor,
  generateColors,
  // Color Manipulation
  hexToRgb,
  rgbToHex,
  lightenColor,
  darkenColor,
  addAlpha,
  isLightColor,
  getContrastingTextColor,
  // Color Sync
  syncColorSelection,
  buildColorSyncData,
} from './color.utils';

// ============ FORMAT UTILITIES (existing) ============
export {
  formatStat,
  formatStatOneDecimal,
  commaSeparatedValue,
  roundToNearestInteger,
  formatDecimalWithCommas,
  oneDecimalWithCommas,
  // Wrapper Utilities
  roundOff,
  wrapWithPrefixSuffix,
  capitalizeKey,
} from './formatting.utils';

// ============ TEXT CASE UTILITIES (UI Standards Points 3 & 4) ============
export {
  type TextCaseMode,
  toCapitalCase,
  toCamelCase,
  formatDisplayText,
  formatValueSafely,
} from './text-case.utils';