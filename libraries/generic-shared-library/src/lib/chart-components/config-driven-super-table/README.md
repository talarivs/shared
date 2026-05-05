# Config-Driven Super Table

`ConfigDrivenSuperTableComponent` renders a feature-rich table from JSON. It supports frozen columns, grouped headers, drill-down rows, row selection, editable cells, dropdowns, checkboxes, image/link/action columns, toolbar controls, table actions, popups, row/cell overrides, and chart cells.

The table does not hard-code chart components. For non-progress chart cells it delegates rendering to `ChartRendererService`, so any chart type registered in that service can be used inside a table column by configuration.

## Quick Use

Add the widget to a dashboard config:

```json
{
  "widgetId": "widget-config-driven-super-table",
  "type": "config-driven-super-table",
  "title": "Config-Driven Super Table",
  "class": "col-12",
  "apiUrl": "assets/charts-config/config-driven-super-table-config.json",
  "method": "get",
  "rowsPath": "data",
  "height": "520px",
  "tableHeight": "520px",
  "rowHeight": 128,
  "editable": true,
  "rowEditableKey": "isEditable",
  "drillDown": {
    "enabled": true,
    "childKey": "children",
    "rowIdKey": "id",
    "toggleColumnKey": "account",
    "defaultExpandedLevel": 1
  },
  "freezePane": {
    "topRows": 0,
    "leftColumns": 3,
    "topRowHeight": 48
  },
  "columns": []
}
```

Use `rowsPath: "data"` with platform-style mock responses because `ConfigService` unwraps `responseList[0].data[0]` before the table extracts rows.

## Response Format

Keep mock data in the same shape as other chart configs, such as `bar-chart-config.json`:

```json
{
  "requestData": {
    "year": ["2026"]
  },
  "responseList": [
    {
      "data": [
        {
          "data": [
            {
              "id": "root-na",
              "account": "Apex Industrial",
              "status": "Review",
              "forecast": 1215000,
              "isEditable": true,
              "_selected": true,
              "healthWidgetType": "progress",
              "healthChart": {
                "value": 72,
                "max": 100,
                "color": "#2563eb"
              },
              "children": [
                {
                  "id": "na-services",
                  "account": "Apex - Services",
                  "status": "Draft",
                  "isEditable": true,
                  "healthWidgetType": "line",
                  "healthChart": [
                    { "period": "Q1", "value": 42 },
                    { "period": "Q2", "value": 48 }
                  ]
                }
              ]
            }
          ]
        }
      ]
    }
  ],
  "entity": "super_table_account_pipeline",
  "workflowId": "SUPER-TABLE-DEMO",
  "endpoints": [
    {
      "functionName": "ConfigDrivenSuperTableDemo",
      "version": "1.0"
    }
  ],
  "version": "1.0",
  "error": null
}
```

If you pass inline rows directly in the widget config, use `rows`, `tableData`, or `data` as an array and omit `apiUrl`.

## Feature Demo Columns

This is the recommended pattern for showing the main table capabilities in one config:

```json
{
  "columns": [
    {
      "key": "__serial",
      "label": "Serial N",
      "type": "serial",
      "width": 96,
      "sticky": "left",
      "selectionKey": "_selected",
      "cascadeSelection": true
    },
    {
      "key": "accountImage",
      "label": "Logo",
      "type": "image",
      "width": 92,
      "sticky": "left"
    },
    {
      "key": "account",
      "label": "Account",
      "type": "text",
      "width": 260,
      "sticky": "left",
      "sortable": true,
      "editable": false,
      "drillDownToggle": true,
      "tooltip": { "path": "details.summary" },
      "popup": {
        "type": "table",
        "title": "Recent Changes",
        "sourcePath": "details.recentChanges",
        "table": {
          "columns": [
            { "key": "field", "label": "Field" },
            { "key": "oldValue", "label": "Old" },
            { "key": "newValue", "label": "New" }
          ]
        }
      }
    },
    {
      "key": "status",
      "label": "Status",
      "type": "select",
      "width": 150,
      "sortable": true,
      "options": ["Draft", "Review", "Approved", "Blocked"]
    },
    {
      "key": "owner",
      "label": "Owner",
      "type": "text",
      "width": 170,
      "placeholder": "Owner name"
    },
    {
      "key": "forecast",
      "label": "Forecast",
      "type": "number",
      "width": 150,
      "align": "right",
      "sortable": true,
      "popup": {
        "type": "chart",
        "title": "Win Rate Trend",
        "sourcePath": "trendChart"
      }
    },
    {
      "key": "approved",
      "label": "Approved",
      "type": "checkbox",
      "width": 120,
      "trueLabel": "Yes",
      "falseLabel": "No"
    },
    {
      "key": "healthChart",
      "label": "Health Widget",
      "type": "chart",
      "width": 390,
      "chart": {
        "typeSourcePath": "healthWidgetType",
        "dataPath": "healthChart",
        "defaultType": "progress",
        "typeMap": {
          "progress": "progress",
          "bar": "bar-chart",
          "line": "line-chart",
          "donut": "donut-chart",
          "nested": "config-driven-super-table"
        },
        "typeConfigMap": {
          "bar-chart": {
            "height": "104px",
            "categoryKey": "period",
            "valueKey": "value"
          },
          "line-chart": {
            "height": "104px",
            "categoryKey": "period",
            "valueKey": "value"
          },
          "donut-chart": {
            "height": "104px",
            "categoryKey": "name",
            "valueKey": "value"
          },
          "config-driven-super-table": {
            "height": "116px",
            "tableHeight": "116px",
            "rowHeight": 28,
            "editable": false,
            "columns": [
              { "key": "metric", "label": "Metric", "width": 120 },
              { "key": "current", "label": "Current", "type": "number", "align": "right", "width": 100 },
              { "key": "target", "label": "Target", "type": "number", "align": "right", "width": 100 }
            ]
          }
        }
      }
    },
    {
      "key": "recordLink",
      "label": "Record",
      "type": "link",
      "width": 140,
      "navigation": {
        "path": "/customer-overview",
        "openInNewTab": true,
        "queryParams": {
          "account": "account",
          "region": "region"
        }
      }
    },
    {
      "key": "comments",
      "label": "Comments",
      "type": "textarea",
      "width": 280,
      "placeholder": "Add comment"
    },
    {
      "key": "rowActions",
      "label": "Actions",
      "type": "action",
      "width": 180,
      "actions": [
        { "label": "Open", "value": "open", "eventName": "superTableRowAction" },
        { "label": "Flag", "value": "flag", "eventName": "superTableRowAction", "disabledKey": "approved" }
      ]
    }
  ]
}
```

## Chart Cells

Set a column to `type: "chart"`.

Use `progress` for lightweight inline progress bars. Use any non-progress chart type to render a real chart component through `ChartRendererService`.

Important chart keys:

| Key | Use |
| --- | --- |
| `type`, `componentType`, `chartType` | Fixed chart type for all rows. |
| `typeSourcePath` | Row path that decides which chart type to render. |
| `typeMap` | Maps row values like `bar` or `nested` to renderer types. |
| `dataPath` | Row path that provides the chart payload. |
| `typeConfigMap` | Per-chart config merged into the dynamic widget config. |
| `defaultType` | Fallback chart type. |

Common aliases are normalized, so `bar`, `bar-chart`, `line`, `line-chart`, `pie`, `donut`, `stackbar`, `progress`, and `super-table` are accepted where supported by the renderer.

Inline chart payload examples:

```json
{
  "healthWidgetType": "progress",
  "healthChart": {
    "value": 72,
    "max": 100,
    "color": "#2563eb"
  }
}
```

```json
{
  "healthWidgetType": "bar",
  "healthChart": [
    { "period": "Q1", "value": 44 },
    { "period": "Q2", "value": 61 }
  ]
}
```

```json
{
  "healthWidgetType": "nested",
  "healthChart": [
    { "metric": "Quality", "current": 82, "target": 88 },
    { "metric": "Delivery", "current": 76, "target": 85 }
  ]
}
```

Chart popups use the same chart shape:

```json
{
  "key": "forecast",
  "type": "number",
  "popup": {
    "type": "chart",
    "title": "Win Rate Trend",
    "sourcePath": "trendChart"
  }
}
```

Row payload:

```json
{
  "trendChart": {
    "type": "line-chart",
    "widgetData": {
      "data": [
        { "period": "Jan", "value": 58 },
        { "period": "Feb", "value": 62 }
      ],
      "categoryKey": "period",
      "valueKey": "value",
      "height": "220px"
    }
  }
}
```

## Column Groups

Use `columnGroups` to create multi-row headers. Columns not listed in a group still render in their configured order.

```json
{
  "columnGroups": [
    {
      "label": "Account",
      "columns": ["accountImage", "account", "region", "segment"]
    },
    {
      "label": "Workflow",
      "columns": ["status", "owner", "approved"]
    },
    {
      "label": "Commercial",
      "children": [
        { "label": "Numbers", "columns": ["forecast"] },
        { "label": "Charts", "columns": ["healthChart"] }
      ]
    }
  ]
}
```

## Cell Merging

Use `mergeCells` to merge body cells like Excel. The table applies native `rowspan` and `colspan`, hides the covered cells, and keeps normal cell rendering for the top-left cell of the merged area.

Manual horizontal merge:

```json
{
  "mergeCells": {
    "enabled": true,
    "ranges": [
      {
        "rowIndex": 0,
        "columnKey": "account",
        "colSpan": 3,
        "className": "merge-demo-cell"
      }
    ]
  }
}
```

Manual merge by row data is safer when sorting, filtering, grouping, or drill-down can change row order:

```json
{
  "mergeCells": {
    "enabled": true,
    "ranges": [
      {
        "rowKey": "id",
        "rowValue": "root-na",
        "columnKey": "q1Revenue",
        "colSpan": 4,
        "className": "merge-demo-cell"
      }
    ]
  }
}
```

Vertical auto-merge for repeated values:

```json
{
  "mergeCells": {
    "enabled": true,
    "rules": [
      {
        "columns": ["region"],
        "direction": "vertical",
        "matchBy": ["region"],
        "includeGroupRows": false,
        "matchDepth": false,
        "minSpan": 2,
        "className": "merge-demo-cell"
      }
    ]
  }
}
```

Per-row cell config can also define a merge:

```json
{
  "id": "root-na",
  "_cellConfig": {
    "account": {
      "rowSpan": 2,
      "colSpan": 1,
      "className": "merge-demo-cell"
    }
  }
}
```

Supported range keys:

| Key | Meaning |
| --- | --- |
| `rowIndex`, `columnIndex` | Zero-based rendered row/column index. |
| `rowKey`, `rowValue` | Find the first rendered row where `row[rowKey]` equals `rowValue`. |
| `rowId` | Find a rendered row by generated row id. |
| `columnKey` | Start column key. |
| `rowSpan`, `colSpan` | Number of rows/columns to merge. |
| `className` | Optional CSS class applied to the merged top-left cell. |

Notes:

- Cell merging is applied after sorting, row grouping, and drill-down flattening.
- Use `rowKey`/`rowValue` instead of `rowIndex` when row order can change.
- Overlapping merge ranges are ignored after the first matching merge claims those cells.
- Header merging is handled separately through `columnGroups`; `mergeCells` is for body cells.

## Drill-Down Rows

Tree rows are enabled with `drillDown`. Add child rows under the configured `childKey`.

```json
{
  "drillDown": {
    "enabled": true,
    "childKey": "children",
    "rowIdKey": "id",
    "toggleColumnKey": "account",
    "defaultExpandedLevel": 1
  }
}
```

## Editing Rules

Editing is allowed only when all applicable checks pass:

| Check | Meaning |
| --- | --- |
| `editable` | Global table switch. Set `false` to make everything read-only. |
| `rowEditableKey` | Row field, usually `isEditable`, must be truthy. |
| `_rowConfig.editable` | Can make one row read-only. |
| `_rowConfig.disabled` | Disables a row. |
| column `editable` | Can narrow editing for one column. |
| `_cellConfig[columnKey]` | Can override type, placeholder, disabled, popup, or chart config for one cell. |

Example:

```json
{
  "id": "root-apac",
  "isEditable": false,
  "_rowConfig": {
    "editable": false,
    "className": "highlight-risk-row"
  },
  "_cellConfig": {
    "comments": {
      "placeholder": "Add next action"
    }
  }
}
```

## Toolbar Controls And Actions

Controls render above the table. Select controls can emit global filters and custom browser events.

```json
{
  "controls": [
    {
      "key": "statusFilter",
      "label": "Status",
      "type": "select",
      "defaultValue": "ALL",
      "options": [
        { "label": "All Statuses", "value": "ALL" },
        { "label": "Draft", "value": "Draft" },
        { "label": "Review", "value": "Review" }
      ],
      "filterKey": "status",
      "asQueryParam": false
    },
    {
      "key": "refresh",
      "label": "Refresh",
      "type": "button",
      "eventName": "superTableRefresh"
    }
  ],
  "tableActions": [
    { "label": "Export", "value": "export", "eventName": "superTableAction" },
    { "label": "Save", "value": "save", "eventName": "superTableAction" }
  ]
}
```

Action keys: `label`, `value`, `className`, `eventName`, `apiUrl`, `method`, `queryParams`, `requestParams`, `useQueryParams`, `responsePath`, `dataPath`, `customPayload`, `skipDefaultPayload`, `successMessage`, `errorMessage`, `disabled`, `disabledKey`, `showWhenKey`, `navigate`.

## Popups

Popups can render text, tables, or charts. A string popup is treated as text.

```json
{
  "popup": {
    "type": "table",
    "title": "Recent Changes",
    "sourcePath": "details.recentChanges",
    "table": {
      "columns": [
        { "key": "field", "label": "Field" },
        { "key": "oldValue", "label": "Old" },
        { "key": "newValue", "label": "New" }
      ]
    }
  }
}
```

Popup keys: `type`, `title`, `text`, `sourcePath`, `apiUrl`, `method`, `useQueryParams`, `responsePath`, `dataPath`, `queryParams`, `requestParams`, `customPayload`, `skipDefaultPayload`, `table`, `chart`.

## Supported Column Types

| Type | Renders |
| --- | --- |
| `text` | Plain text or editable text input. |
| `number` | Number input when editable. |
| `select` | Dropdown using `options` or `optionsPath`. |
| `textarea` | Multi-line editable text. |
| `checkbox` | Boolean checkbox with optional labels. |
| `serial` | Row number and selection checkbox. |
| `chart` | Inline progress or dynamic chart component. |
| `image` | Image from URL/path. |
| `link` | Clickable navigation link. |
| `action` | One or more row action buttons. |

## Events

Events are browser `CustomEvent`s. If `eventNamespace` is configured, the emitted name is `${eventNamespace}:${eventName}`.

Common payload actions:

| Action | Trigger |
| --- | --- |
| `cellClick` | Body cell click. |
| `rowSelection` | Serial row checkbox changed. |
| `rowSelectionAll` | Serial header checkbox changed. |
| action `value` | Cell or table action button clicked. |

## Current Demo Files

| File | Purpose |
| --- | --- |
| `projects/my-app/public/assets/dashboard-config/all-charts.json` | Dashboard widget config for the feature demo. |
| `projects/my-app/public/assets/charts-config/config-driven-super-table-config.json` | Platform-style mock response with rows and chart payloads. |
| `libs/shared/libraries/generic-shared-library/src/lib/shared-services/chart-renderer.service.ts` | Registry used for dynamic chart cells. |
