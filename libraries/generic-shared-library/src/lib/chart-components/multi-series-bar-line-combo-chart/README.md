# Multi-Series Bar Line Combo Chart

Component: `MultiSeriesBarLineComboChartComponent`

Widget types:
- `multi-series-bar-line-combo-chart`
- `multi-series-bar-line-combo`
- `grouped-bar-and-multi-line-trend-chart`

Use this chart when one category axis needs grouped bars and one or more line trends on top of the same data. The component is data-driven: every series reads values from the row field named in JSON, and the `mode` decides whether that field renders as a bar or a line.

## Basic Widget

```json
{
  "widgetId": "widget-multi-series-bar-line-combo-demo",
  "type": "multi-series-bar-line-combo-chart",
  "title": "Grouped Bar and Multi-Line Trend Chart",
  "class": "col-12",
  "height": "420px",
  "apiUrl": "assets/charts-config/multi-series-bar-line-combo-chart-config.json",
  "enableColorConsistency": true,
  "enableLegendClick": true,
  "enableLabelClick": true,
  "legendKey": "series",
  "labelKey": "__comboCategory",
  "filterKey": "__comboCategory"
}
```

The file at `apiUrl` can be data-only or self-contained. A self-contained response is recommended for reusable demos:

```json
{
  "data": [
    {
      "quarter": "Q1",
      "year": 2026,
      "current_price": 145600,
      "proposed_price": 153500,
      "current_margin": 20.9,
      "proposed_margin": 24.2
    }
  ],
  "chartConfig": {
    "categoryFields": ["quarter", "year"],
    "series": [
      { "mode": "bar", "name": "Current Price", "valueField": "current_price", "yAxisIndex": 0, "valueScale": 1000, "valueSuffix": "K" },
      { "mode": "line", "name": "Current Margin", "valueField": "current_margin", "yAxisIndex": 1, "valueSuffix": "%" }
    ]
  }
}
```

## Data Shape

Rows are read from:
- `data: []`
- `{ "data": [] }`
- `{ "data": { "records": [] } }` with `dataKey: "records"`

Categories are built from `chartConfig.categoryFields`. For example `["quarter", "year"]` creates labels like `Q1 2026`. Use `categoryDelimiter` to change the join text.

If the rows contain quarter/year fields, `enableQuarterYearAxis: true` shows a two-level axis. Customize field names with `quarterField` and `yearField`.

## Series

Preferred config is one `chartConfig.series` array:

```json
{
  "mode": "line",
  "name": "Proposed Margin",
  "valueField": "proposed_margin",
  "yAxisIndex": 1,
  "color": "#7c3aed",
  "valueSuffix": "%",
  "valueDecimals": 1,
  "lineStyleType": "solid",
  "lineSymbol": "triangle",
  "lineSymbolSize": 7,
  "labelPosition": "bottom",
  "labelOffset": [0, 6]
}
```

Important fields:
- `mode`: `bar` or `line`
- `valueField`: row property used for that series
- `dimensionField` / `dimensionValue`: optional row matching when each category has multiple rows
- `yAxisIndex`: `0` for left axis, `1` for right axis
- `valueScale`, `valueSuffix`, `valueDecimals`, `prefix`: display formatting
- `showLabel`, `labelPosition`, `labelOffset`, `labelDistance`: per-series label controls

Legacy arrays `barSeries` and `lineSeries` still work, but `series` is clearer.

## Axes

```json
{
  "sharedYAxis": false,
  "yAxes": [
    { "name": "Price (K USD)", "position": "left", "suffix": "K", "decimals": 0, "min": 110 },
    { "name": "Margin %", "position": "right", "suffix": "%", "decimals": 1, "min": 16, "max": 28 }
  ]
}
```

Useful axis layout keys:
- `gridTop`, `gridLeft`, `gridRight`, `gridBottom`
- `xAxisRotate`, `xAxisLabelHideOverlap`, `xAxisLabelOverflow`, `xAxisLabelWidth`
- `yearAxisOffset`, `yearAxisLabelColor`
- `yAxisLabelFontSize`, `yAxisLabelColor`, `yAxisSplitLineColor`

## Labels

Bar labels are controlled by `showDataLabels` / `showBarLabels`. Line labels are controlled by `showLinePointValues` / `showLineLabels`.

For crowded charts, keep these enabled:

```json
{
  "autoHideLabels": true,
  "labelDensityThreshold": 14,
  "avoidLabelOverlap": true,
  "lineLabelPlacement": "top-band",
  "lineLabelBandTop": 72,
  "lineLabelBandRowGap": 15,
  "lineLabelLayout": { "placement": "top-band", "hideOverlap": false },
  "lineLabelDistance": 0,
  "labelTextBorderColor": "#ffffff",
  "labelTextBorderWidth": 2
}
```

`lineLabelPlacement: "top-band"` pins line value labels into horizontal rows above the plot area, so they do not sit inside bars. Use `labelBandRow` on each line series to separate multiple lines:

```json
[
  { "mode": "line", "name": "Current Margin", "valueField": "current_margin", "labelBandRow": 1 },
  { "mode": "line", "name": "Proposed Margin", "valueField": "proposed_margin", "labelBandRow": 0 }
]
```

Increase `gridTop` if the top label band needs more room below the legend.

## Legend, Tooltip, And Zoom

```json
{
  "legendToggleMode": "visibility",
  "legendOrient": "horizontal",
  "legendTop": 8,
  "legendLeft": "center",
  "legendWidth": "68%",
  "legendHeight": 26,
  "legendFontSize": 11,
  "legendTextColor": "#334155",
  "legendItemGap": 18,
  "enableDataZoom": false,
  "autoDataZoomThreshold": 12,
  "tooltip": {
    "axisPointerType": "shadow",
    "backgroundColor": "rgba(255, 255, 255, 0.97)",
    "borderColor": "#e2e8f0",
    "fontSize": 12,
    "textColor": "#0f172a"
  }
}
```

Set `legendToggleMode` to `highlight` when legend clicks should dim other series instead of hiding them.

## Annotations

```json
{
  "annotations": {
    "regions": [
      { "name": "Price Revision Window", "startCategory": "Q2 2025", "endCategory": "Q4 2025" }
    ],
    "lines": [
      { "name": "Target Margin 24%", "axis": "y", "value": 24, "targetSeries": "Proposed Margin" }
    ],
    "points": [
      { "name": "Launch Baseline", "category": "Q1 2026", "value": 24.2, "targetSeries": "Proposed Margin" }
    ]
  }
}
```

Annotation categories must match the built category text exactly. With `["quarter", "year"]`, use values like `Q1 2026`.

## Wrapper Integration

The component uses `ChartWrapperService`, so category click, legend click, filter sync, and cross-widget highlight are available. For category sync, use:

```json
{
  "enableLabelClick": true,
  "labelKey": "__comboCategory",
  "filterKey": "__comboCategory",
  "labelListener": ["other-widget-id"]
}
```

For stable colors across dashboard widgets, set `enableColorConsistency: true`.
