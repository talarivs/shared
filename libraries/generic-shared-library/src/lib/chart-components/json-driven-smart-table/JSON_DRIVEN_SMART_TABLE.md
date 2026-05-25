# JSON-Driven Smart Table

This document describes the current contract for the `json-driven-smart-table` / `scenario-planner-table` widget.

## Current Contract

- visible column layout is defined in the dashboard widget JSON
- table behavior and mapping can be defined in the same widget JSON
- row response contains row values only
- status colors and progress-bar colors must come from JSON-driven config or row fields
- the component does not hardcode status/progress colors
- the component does not infer columns from the response

The widget is rendered by:

- `type: "json-driven-smart-table"`
- `type: "scenario-planner-table"`

## 1. Dashboard Widget Keys

These keys are used in a dashboard file such as `projects/my-app/public/assets/dashboard-config/all-chart-1.json`.

| Key | Type | Required | What it does |
| --- | --- | --- | --- |
| `widgetId` | `string` | No | Unique widget identifier in the dashboard. |
| `type` | `string` | Yes | Must be `json-driven-smart-table` or `scenario-planner-table`. |
| `title` | `string` | No | Card title shown by the dashboard shell. |
| `class` | `string` | No | Dashboard grid classes. |
| `height` | `string \| number` | No | Generic widget height fallback. |
| `heightSm` | `string \| number` | No | Small-screen widget height. |
| `heightMd` | `string \| number` | No | Medium-screen widget height. |
| `heightLg` | `string \| number` | No | Large-screen widget height. |
| `tableHeight` | `string \| number` | No | Scrollable table body height. |
| `emptyStateMessage` | `string` | No | Message shown when no rows exist. |
| `mockDataUrl` | `string` | No | URL for row data JSON. |
| `rows` | `any[]` | No | Inline rows instead of `mockDataUrl`. |
| `rowsPath` | `string` | No | Path used to extract rows from a loaded payload. |
| `dataKey` | `string` | No | Alternate path used to extract rows from a loaded payload. |
| `columns` | `SmartTableColumn[]` | Yes | Visible columns. Header labels, order, width, and alignment are defined here. |
| `columnBindings` | `Record<string, Partial<SmartTableColumn>>` | Recommended | Per-column behavior and mapping keyed by `bindingKey`. |
| `recalculation` | `object` | No | Recalculation config for derived columns. |
| `themeOverrides` | `object` | No | Optional widget-level theme overrides. |

## 2. `columns[]` Keys

Each item in `columns` defines a visible column in the table.

### Core Keys

| Key | Type | Required | What it does |
| --- | --- | --- | --- |
| `key` | `string` | Yes | Final row field name used by the column. |
| `bindingKey` | `string` | No | Lookup key into `columnBindings`. Usually the same as `key`. |
| `header` | `string` | No | Visible column header label. |
| `type` | `string` | No | Optional direct type override. Supported values: `text`, `number`, `currency`, `slider`, `progress`, `status`. |
| `editable` | `boolean` | No | Marks the column editable. Usually configured in `columnBindings`. |
| `width` | `string` | No | Column width such as `180px`. |
| `align` | `left \| center \| right` | No | Cell alignment. Numeric-like columns default to right. |
| `placeholder` | `string` | No | Placeholder text for editable inputs. |

### Numeric Formatting Keys

| Key | Type | Required | What it does |
| --- | --- | --- | --- |
| `decimals` | `number` | No | Decimal precision for display and stored numeric rounding. |
| `prefix` | `string` | No | Text shown before the value. |
| `suffix` | `string` | No | Text shown after the value. |

## 3. `columnBindings` Keys

`columnBindings` defines data mapping and behavior for visible columns.

Example:

```json
{
  "columnBindings": {
    "confidence": {
      "key": "confidence",
      "type": "slider",
      "editable": true,
      "decimals": 2,
      "min": 0,
      "max": 100,
      "step": 0.1,
      "suffix": "%"
    }
  }
}
```

### Shared Binding Keys

| Key | Type | Required | What it does |
| --- | --- | --- | --- |
| `key` | `string` | Yes | Row field name used by this binding. |
| `type` | `string` | No | Cell renderer type. |
| `editable` | `boolean` | No | Enables editing for the bound column. |
| `decimals` | `number` | No | Decimal precision for numbers or sliders. |
| `prefix` | `string` | No | Display prefix. |
| `suffix` | `string` | No | Display suffix. |
| `placeholder` | `string` | No | Placeholder for editable inputs. |

### Slider Binding Keys

Used when `type: "slider"`.

| Key | Type | Required | What it does |
| --- | --- | --- | --- |
| `min` | `number` | No | Static slider min. |
| `max` | `number` | No | Static slider max. |
| `step` | `number` | No | Static slider step. |
| `decimals` | `number` | No | Decimal precision for slider display and stored value. If `step` is omitted, a default step is derived from this value. |
| `minKey` | `string` | No | Row field containing slider min. |
| `maxKey` | `string` | No | Row field containing slider max. |
| `stepKey` | `string` | No | Row field containing slider step. |

### Progress Binding Keys

Used when `type: "progress"`.

| Key | Type | Required | What it does |
| --- | --- | --- | --- |
| `progressValueKey` | `string` | No | Row field containing the progress value. Defaults to `key`. |
| `progressMax` | `number` | No | Max used for progress percent calculation. |
| `progressMaxKey` | `string` | No | Row field containing the progress max. |
| `progressColor` | `string` | No | Static progress color from JSON config. |
| `progressColorKey` | `string` | No | Row field containing progress color. |

### Status Binding Keys

Used when `type: "status"`.

| Key | Type | Required | What it does |
| --- | --- | --- | --- |
| `statusColor` | `string` | No | Static status-pill color from JSON config. |
| `statusColorKey` | `string` | No | Row field containing the status-pill color. |

## 4. Supported Column Types

| Type | Behavior |
| --- | --- |
| `text` | Plain text display. |
| `number` | Numeric display using `decimals`, `prefix`, `suffix`. |
| `currency` | Numeric display formatted as currency-like output. |
| `slider` | Range input rendered inside the row. |
| `progress` | Inline progress bar rendered inside the cell. |
| `status` | Colored pill rendered inside the cell. |

## 5. Recalculation Keys

The table recalculates derived values after configured edits.

| Key | Type | Required | What it does |
| --- | --- | --- | --- |
| `enabled` | `boolean` | No | Enables/disables recalculation logic. |
| `triggerAfterChanges` | `number \| string \| string[] \| object` | No | Recalculation trigger config. |
| `apiUrl` | `string` | No | URL for recalculation rules JSON or API. |
| `method` | `string` | No | HTTP method for recalculation rules loading. |
| `responsePath` | `string` | No | Path used to extract the rules object from the response. |
| `formula` | `object` | No | Maps row fields into the recalculation formula. |
| `scoreKey` | `string` | No | Row field updated with the calculated score. |
| `scoreColorKey` | `string` | No | Row field updated with the score/progress color. |
| `projectionKey` | `string` | No | Row field updated with calculated projection output. |
| `statusKey` | `string` | No | Row field updated with calculated status text. |
| `statusColorKey` | `string` | No | Row field updated with calculated status color. |
| `syncKey` | `string` | No | Row field updated with sync-state text. |
| `syncColorKey` | `string` | No | Row field updated with sync-state color. |
| `syncStateColors` | `object` | No | JSON-defined colors for sync lifecycle states. |

### `triggerAfterChanges` Formats

```json
{ "triggerAfterChanges": 3 }
```

Counts any editable tracked cells.

```json
{ "triggerAfterChanges": "confidence" }
```

Counts only edits made in that configured column key.

```json
{ "triggerAfterChanges": ["priceLift", "confidence", "risk"] }
```

Counts only edits made in those configured column keys. Threshold becomes array length.

```json
{
  "triggerAfterChanges": {
    "count": 2,
    "columnKeys": ["priceLift", "confidence", "risk"]
  }
}
```

Counts only edits in those columns, but uses explicit count `2`.

### `formula` Keys

| Key | Type | Required | What it does |
| --- | --- | --- | --- |
| `confidenceKey` | `string` | No | Row field used as confidence input. |
| `priceLiftKey` | `string` | No | Row field used as price-lift input. |
| `riskKey` | `string` | No | Row field used as risk input. |
| `resourceLoadKey` | `string` | No | Row field used as resource-load input. |
| `baseValueKey` | `string` | No | Row field used as base value for projection. |

### `syncStateColors` Keys

| Key | Type | Required | What it does |
| --- | --- | --- | --- |
| `pending` | `string` | No | Color used when recalculation starts syncing. |
| `success` | `string` | No | Color used when recalculation succeeds. |
| `error` | `string` | No | Color used when recalculation fails. |

## 6. Recalculation Rules Payload Keys

These keys are read from `recalculation.apiUrl`.

### Top-Level Rule Keys

| Key | Type | Required | What it does |
| --- | --- | --- | --- |
| `weights` | `object` | No | Coefficients used in score calculation. |
| `projectionConfidenceBonus` | `number` | No | Projection bonus multiplier from confidence. |
| `projectionRiskPenalty` | `number` | No | Projection penalty multiplier from risk. |
| `projectionLoadPenalty` | `number` | No | Projection penalty multiplier from resource load. |
| `syncMessage` | `string` | No | Message written into the sync-state column after success. |
| `statusBands` | `array` | No | Score threshold list used to map status label and color. |

### `weights` Keys

| Key | Type | Required | What it does |
| --- | --- | --- | --- |
| `confidence` | `number` | No | Weight multiplied by confidence. |
| `priceLift` | `number` | No | Weight multiplied by price lift. |
| `riskPenalty` | `number` | No | Penalty weight multiplied by risk. |
| `resourceLoadPenalty` | `number` | No | Penalty weight multiplied by resource load. |
| `editedCellBonus` | `number` | No | Bonus per counted edit. |

### `statusBands[]` Keys

| Key | Type | Required | What it does |
| --- | --- | --- | --- |
| `min` | `number` | No | Minimum score for this band. |
| `label` | `string` | No | Status label for this band. |
| `color` | `string` | No | Status/progress color for this band. |

## 7. Row Data Contract

The row payload should contain row values only.

Important:

- do not send column widths in row data
- do not send visible header labels in row data
- do not send table layout metadata in row data
- do not rely on response-driven column inference

In the current sample data, rows contain:

| Key | Type | Used by |
| --- | --- | --- |
| `id` | `string` | Stable row identity |
| `initiative` | `string` | Text column |
| `owner` | `string` | Text column |
| `priceLift` | `number` | Editable number column |
| `confidence` | `number` | Slider column |
| `risk` | `number` | Editable number column |
| `resourceLoad` | `number` | Editable number column |
| `healthScore` | `number` | Progress column |
| `healthColor` | `string` | Progress color field |
| `projectedRevenue` | `number` | Currency column |
| `autoStatus` | `string` | Status column |
| `autoStatusColor` | `string` | Status color field |
| `syncState` | `string` | Sync-state column |
| `syncColor` | `string` | Sync-state color field |
| `baseRevenue` | `number` | Recalculation formula input |

## 8. Color Rules

Status and progress colors are JSON-driven only.

### Progress color resolution

1. `row[column.progressColorKey]`
2. `column.progressColor`
3. no TypeScript fallback

### Status color resolution

1. `row[column.statusColorKey]`
2. `column.statusColor`
3. no TypeScript fallback

### Sync-state color resolution

1. `recalculation.syncStateColors.pending|success|error`
2. no TypeScript fallback

### Recalculated status/progress color resolution

1. `statusBands[].color` from recalculation rules
2. no TypeScript fallback

## 9. Behavior Notes

### Edit counting

- each unique edited cell is tracked as `rowId::trackedColumnKey`
- if `triggerAfterChanges` specifies column keys, only those columns count
- if no trigger column keys are specified, editable columns count

### Column resolution

Column resolution order is:

1. dashboard `columns[]`
2. no response fallback

If no columns are configured, the widget shows an error instead of guessing from the response.

### Binding resolution

For each visible column:

1. read `bindingKey`
2. load matching entry from `columnBindings`
3. merge binding behavior with visible layout

Visible dashboard layout fields such as `header`, `width`, and `align` win.

### Slider numeric resolution

Slider min/max/step resolution order is:

1. `minKey` / `maxKey` / `stepKey` from row data
2. static `min` / `max` / `step`
3. derived/default fallback

Slider decimals:

- displayed value uses `decimals`
- stored value is rounded using `decimals`
- if `step` is omitted, default step is derived from `decimals`

### Progress resolution

Progress value resolution order is:

1. `row[column.progressValueKey]`
2. `row[column.key]`

Progress max resolution order is:

1. `row[column.progressMaxKey]`
2. `column.progressMax`
3. `100`

## 10. Minimal Example

```json
{
  "widgetId": "widget-json-driven-smart-table",
  "type": "json-driven-smart-table",
  "tableHeight": "30rem",
  "mockDataUrl": "assets/chart-mock-data/json-driven-smart-table-data.json",
  "columns": [
    {
      "key": "confidence",
      "bindingKey": "confidence",
      "header": "Confidence Slider",
      "width": "230px"
    },
    {
      "key": "healthScore",
      "bindingKey": "healthScore",
      "header": "Health Score",
      "width": "180px"
    },
    {
      "key": "autoStatus",
      "bindingKey": "autoStatus",
      "header": "Auto Status",
      "width": "150px",
      "align": "center"
    }
  ],
  "columnBindings": {
    "confidence": {
      "key": "confidence",
      "type": "slider",
      "editable": true,
      "decimals": 2,
      "min": 0,
      "max": 100,
      "step": 0.1,
      "suffix": "%"
    },
    "healthScore": {
      "key": "healthScore",
      "type": "progress",
      "progressMax": 100,
      "progressColorKey": "healthColor"
    },
    "autoStatus": {
      "key": "autoStatus",
      "type": "status",
      "statusColorKey": "autoStatusColor"
    }
  },
  "recalculation": {
    "triggerAfterChanges": ["priceLift", "confidence", "risk"],
    "apiUrl": "assets/chart-mock-data/json-driven-smart-table-recalc.json",
    "responsePath": "rules",
    "syncStateColors": {
      "pending": "#2563eb",
      "success": "#0f766e",
      "error": "#dc2626"
    }
  }
}
```

## 11. Current Demo Files

- Dashboard widget config: `projects/my-app/public/assets/dashboard-config/all-chart-1.json`
- Dummy row data: `projects/my-app/public/assets/chart-mock-data/json-driven-smart-table-data.json`
- Component: `libs/shared/libraries/generic-shared-library/src/lib/chart-components/json-driven-smart-table/`
