# Mine Assessment Drill-Down Dashboard

Reusable component type:

```json
"type": "mine-assessment-drilldown-dashboard"
```

Supported aliases:

```json
"type": "mine-assessment-dashboard"
"type": "tree-driven-donut-analysis-chart"
```

This component renders a left assessment summary, a center donut chart, contextual insight cards, and an optional tree drill-down panel. The chart is donut-only and does not switch to other chart types from backend metadata.

## Widget Config

```json
{
  "widgetId": "widget-mine-assessment-drilldown-dashboard",
  "type": "mine-assessment-drilldown-dashboard",
  "title": "Mine Assessment",
  "class": "col-12",
  "apiUrl": "assets/charts-config/mine-assessment-drilldown-dashboard.json",
  "method": "get",
  "dataKey": "mineAssessment",
  "height": "720px",
  "filterKey": "parameter",
  "filterListener": ["widget-bar", "widget-donut"],
  "dashboardConfig": {}
}
```

| Key | Type | Description |
| --- | --- | --- |
| `widgetId` | string | Unique dashboard widget id. |
| `type` | string | Component type or alias. |
| `title` | string | Header text. Falls back to `dashboardConfig.title`. |
| `apiUrl` | string | API or asset URL. Inline `data`, `widgetData`, or `dashboardData` also work. |
| `method` | string | Request method for `ConfigService`. |
| `dataKey` | string | Payload path after response unwrapping. |
| `height` | string | CSS height for the component. |
| `filterKey` | string or string[] | Keys emitted when nodes are selected. |
| `filterListener` | string or string[] | Widgets that should reload after selection. |
| `dashboardConfig` | object | Component-specific configuration. |

## Response Shape

For platform responses, the payload normally sits inside `responseList[0].data[0]`. With `dataKey: "mineAssessment"`, the component reads:

```json
{
  "responseList": [
    {
      "data": [
        {
          "mineAssessment": {
            "summary": [],
            "parameters": []
          }
        }
      ]
    }
  ]
}
```

The response should contain business data only. UI settings such as colors, labels, formats, card positions, and donut behavior belong in `dashboardConfig`.

## dashboardConfig

```json
{
  "title": "Mine Assessment",
  "dataPath": "mineAssessment",
  "treePath": "parameters",
  "summaryPath": "summary",
  "thresholds": [],
  "colors": [],
  "colorMap": {},
  "nodeMapping": {},
  "summary": {},
  "selection": {},
  "tree": {},
  "donut": {},
  "infoCards": {},
  "messages": {}
}
```

| Key | Type | Description |
| --- | --- | --- |
| `title` | string | Fallback title. |
| `dataPath` | string | Main payload path after API unwrapping. |
| `treePath` | string | Fallback tree path. Overridden by `tree.sourcePath`. |
| `summaryPath` | string | Fallback summary path. Overridden by `summary.sourcePath`. |
| `thresholds` | array | Score-to-color rules for summary badges. |
| `colors` | string[] | Donut palette fallback. |
| `colorMap` | object | Maps node id or label to a donut/card accent color. |
| `nodeMapping` | object | Maps backend node fields into the normalized model. |
| `summary` | object | Configures the left score list. |
| `selection` | object | Configures selection, deselection, cascade, and initial expansion. |
| `tree` | object | Configures drill-down display. |
| `donut` | object | Configures the center donut chart. |
| `infoCards` | object | Configures contextual cards. |
| `messages.empty` | string | Empty state text. |
| `messages.loadError` | string | Load failure text. |

## nodeMapping

```json
"nodeMapping": {
  "id": "id",
  "label": "parameter",
  "value": "weightage",
  "score": "score",
  "color": "color",
  "status": "status",
  "children": "children"
}
```

If `id` is missing in the backend response, the component generates stable ids from the parent path, label, and index.

## summary

```json
"summary": {
  "sourcePath": "summary",
  "nodeLinkKey": "parameter",
  "scoreFormat": { "type": "number", "decimals": 1 },
  "mapping": {
    "label": "parameter",
    "score": "score",
    "color": "color",
    "textColor": "textColor",
    "nodeId": "nodeId"
  }
}
```

`nodeLinkKey` links a summary row to a tree node by label or mapped value. In `summary-dropdown` mode this lets child rows open under the left summary item.

## selection

```json
"selection": {
  "mode": "multi",
  "cascade": true,
  "initialExpandDepth": 1,
  "updateChartOnExpand": true,
  "defaultSelectedIds": []
}
```

| Key | Description |
| --- | --- |
| `mode` | `multi` or `single`. |
| `cascade` | Selecting or deselecting a parent also affects descendants. |
| `initialExpandDepth` | Tree depth expanded on first load. |
| `updateChartOnExpand` | Expanding a parent focuses the donut on that parent children. |
| `defaultSelectedIds` | Optional first selected nodes. If empty, the donut starts from root nodes. |

When nothing is selected, the donut returns to the default root-level view.

## tree

```json
"tree": {
  "title": "Assessment Drill Down",
  "displayMode": "summary-dropdown",
  "showPanel": false,
  "sourcePath": "parameters",
  "enableSearch": true,
  "searchPlaceholder": "Search parameters",
  "rowClickAction": "select",
  "indentSize": 18,
  "valueFormat": { "type": "percent", "decimals": 0 }
}
```

Use `displayMode: "summary-dropdown"` and `showPanel: false` to show drill-down children inside the left summary list. Set `showPanel: true` to use the right-side tree panel.

## donut

```json
"donut": {
  "rootLabel": "Mine Level Parameters Weightage",
  "radius": ["42%", "70%"],
  "center": ["50%", "50%"],
  "labelMode": "value",
  "labelFontSize": 10,
  "labelLineHeight": 12,
  "labelWidth": 74,
  "labelMaxLineLength": 10,
  "labelMaxLines": 2,
  "labelFormat": { "type": "percent", "decimals": 0 },
  "valueFormat": { "type": "percent", "decimals": 0 },
  "centerLabel": {
    "lines": ["{label}"]
  },
  "tooltip": {
    "fields": [
      { "key": "_name", "label": "Parameter" },
      { "key": "_value", "label": "Weightage", "type": "percent", "decimals": 0 },
      { "key": "score", "label": "Score", "type": "number", "decimals": 1 },
      { "key": "status", "label": "Status" }
    ]
  }
}
```

| Key | Description |
| --- | --- |
| `rootLabel` | Center label fallback for the root view. |
| `radius` | ECharts pie radius array. |
| `center` | ECharts pie center array. |
| `labelMode` | `value`, `percent`, `name`, or `none`. |
| `labelFontSize`, `labelLineHeight`, `labelWidth` | Donut slice label sizing. |
| `labelMaxLineLength`, `labelMaxLines` | Label wrapping and truncation limits. |
| `labelFormat` | Format rule for values shown inside slices. |
| `valueFormat` | Default value format for tree rows and tooltips. |
| `centerLabel.lines` | Template lines. Supports `{label}`, `{value}`, and `{count}`. |
| `tooltip.fields` | Tooltip rows. `_name`, `_value`, and `_percentage` are generated fields. Other keys read from the node data. |

## infoCards

```json
"infoCards": {
  "preferSelected": false,
  "definitions": [
    {
      "title": "Revenue",
      "nodeLabel": "Revenue",
      "position": "right",
      "items": [
        { "label": "Status", "valuePath": "status" },
        {
          "label": "2025 Revenue",
          "valuePath": "revenue2025",
          "format": { "type": "currency", "currency": "USD", "decimals": 0, "suffix": " M" }
        }
      ]
    }
  ]
}
```

Cards can be generated from `definitions` or read from backend card arrays through `sourcePath` and `selectedSourcePath`. Built-in positions are `top`, `right`, `right-bottom`, `bottom`, `left`, `left-bottom`, `top-left`, and `top-right`.

## Backend Data Example

```json
{
  "mineAssessment": {
    "summary": [
      { "parameter": "Revenue", "score": 9 }
    ],
    "parameters": [
      {
        "parameter": "Revenue",
        "weightage": 15,
        "score": 9,
        "status": "Declining",
        "revenue2025": 3854,
        "children": [
          { "parameter": "2025 Revenue", "weightage": 45, "score": 9 }
        ]
      }
    ]
  }
}
```

## Format Rules

Format rules are used by summary scores, tree values, donut labels, tooltips, and card items.

```json
{ "type": "currency", "currency": "USD", "decimals": 0, "suffix": " M" }
```

Supported `type` values are `text`, `number`, `currency`, `percent`, and `compact`. Optional keys are `decimals`, `prefix`, `suffix`, `currency`, `locale`, `scale`, and `template`.
