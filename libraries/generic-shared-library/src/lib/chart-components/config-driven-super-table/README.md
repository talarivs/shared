# Config-Driven Super Table

`ConfigDrivenSuperTableComponent` renders a table from JSON. It supports grouped headers, frozen rows and columns, drill-down rows, editable cells, row selection, toolbar controls, table actions, popups, inline/dynamic chart cells, images, links, and row grouping.

## Minimal Config

```json
{
  "widgetId": "widget-config-driven-super-table",
  "type": "config-driven-super-table",
  "apiUrl": "assets/charts-config/config-driven-super-table-config.json",
  "method": "get",
  "rowsPath": "data",
  "tableHeight": "70vh",
  "columns": [
    {
      "key": "__serial",
      "label": "Serial N",
      "type": "serial",
      "width": 92,
      "sticky": "left",
      "selectionKey": "_selected",
      "cascadeSelection": true
    },
    {
      "key": "account",
      "label": "Account",
      "width": 220,
      "drillDownToggle": true
    }
  ],
  "rows": [
    {
      "id": "row-1",
      "account": "Apex Industrial",
      "_selected": true
    }
  ]
}
```

## Top-Level Keys

| Key | Type | Use |
| --- | --- | --- |
| `widgetId` | string | Unique id used in emitted events and generated nested chart ids. |
| `type` | string | Use `config-driven-super-table` when rendered by the chart renderer. |
| `title`, `class` | string | Dashboard wrapper metadata, used outside this component. |
| `columns` | array | Primary column definitions. |
| `headerColumns` | array | Legacy alias for `columns`. Used only when `columns` is missing. |
| `columnGroups` | array | Multi-row grouped headers. |
| `headerGroups` | array | Legacy alias for `columnGroups`. |
| `rows`, `tableData`, `data` | array | Inline row data. First non-empty source wins. |
| `apiUrl`, `mockDataUrl` | string | Remote or asset URL for row data. |
| `method` | string | Request method. Defaults to `get` for `.json`, otherwise `post`. |
| `rowsPath` | string | Dot path to rows inside the API response, for example `data.items`. |
| `responseKey`, `dataKey`, `key` | string | Fallback response paths for rows. |
| `tableHeight`, `height` | string or number | Max scroll height. Numbers become pixels. |
| `rowHeight` | string or number | Body row height. |
| `headerRowHeight` | string or number | Header row height. |
| `emptyStateMessage` | string | Message shown when no rows are available. |
| `errorMessage` | string | Message shown when remote data fails to load. |
| `editable` | boolean | Global edit switch. Column and row config can narrow this. |
| `defaultSort` | object | Initial sort: `{ "key": "forecast", "direction": "desc" }`. |
| `sort.enabled` | boolean | Set `false` to disable all column sorting. |
| `freezePane` | object | Frozen rows/columns: `topRows`, `leftColumns`, `topRowHeight`. |
| `drillDown` | object | Tree row settings. See below. |
| `rowGrouping` | object | Generates grouped parent rows from flat data. See below. |
| `rowConfigKey` | string | Row-level config key. Defaults to `_rowConfig`. |
| `cellConfigKey` | string | Cell-level config key. Defaults to `_cellConfig`. |
| `rowEditableKey` | string | Row field used to decide whether a row can be edited. |
| `rowEditableWhen` | array | Allowed values for `rowEditableKey`. |
| `controls`, `tableControls` | array | Toolbar controls above the table. |
| `tableActions` | array | Action buttons above the table. |
| `eventNamespace` | string | Prefix for emitted browser events. |
| `editEventName` | string | Event emitted on editable cell changes. |
| `controlEventName` | string | Event emitted by toolbar controls. |
| `actionEventName` | string | Event emitted by cell/table actions and cell clicks. |
| `selectionEventName` | string | Event emitted by serial row selection. Falls back to `actionEventName`. |
| `dependsOnFilters` | array | Filter keys that trigger remote reloads. |
| `reloadOnAnyFilterChange` | boolean | Reload remote rows on every filter change when no dependencies are listed. |

## Columns

Each column needs a `key`. Most behavior is driven by the column `type`.

| Key | Type | Use |
| --- | --- | --- |
| `key` | string | Row field path or synthetic column id. |
| `label` | string | Header label. Serial columns default to `Serial N`. |
| `type` | string | `text`, `number`, `input`, `select`, `textarea`, `checkbox`, `action`, `chart`, `link`, `image`, or `serial`. |
| `width`, `minWidth` | string or number | Column width. Numbers become pixels. |
| `align` | string | `left`, `center`, or `right`. |
| `editable` | boolean | Allows editing when the row is also editable. |
| `sortable` | boolean | Enables header click sorting. |
| `hidden` | boolean | Removes the column from rendering. |
| `sticky` | string | Use `left` to freeze a column. |
| `selectionKey` | string | Serial column row field for initial selected state. Defaults to `_selected`. |
| `cascadeSelection` | boolean | Serial column only. Selecting a parent row also selects descendants. |
| `placeholder` | string | Placeholder for input/textarea cells. |
| `inputType` | string | Input type for `input` cells, for example `number` or `date`. |
| `disabled` | boolean | Disables editing for the column. |
| `trueLabel`, `falseLabel` | string | Display labels for checkbox cells. |
| `options` | array | Static options for select cells. Strings or `{ "label", "value" }`. |
| `optionsPath` | string | Row path that provides select options. |
| `className` | string | Body cell class. |
| `headerClassName` | string | Header cell class. |
| `tooltip` | string or object | Tooltip text, or `{ "path": "details.summary" }`. |
| `popup` | string or object | Popup content/config. See below. |
| `chart` | object | Chart config for chart cells. |
| `actions` | array | Button definitions for `action` cells. |
| `navigation` | object | Link navigation config. |
| `drillDownToggle` | boolean | Places the expand/collapse button in this column. |

## Serial Column

Add a first column with `type: "serial"` to show row numbers and checkboxes. The header renders the label and a select-all checkbox. Clicking the header checkbox selects or clears all row checkboxes, including collapsed child rows.

```json
{
  "key": "__serial",
  "label": "Serial N",
  "type": "serial",
  "width": 92,
  "sticky": "left",
  "selectionKey": "_selected",
  "cascadeSelection": true
}
```

Rows can start selected by including the configured selection key:

```json
{ "id": "row-1", "account": "Apex Industrial", "_selected": true }
```

Selection events include:

```json
{
  "widgetId": "widget-config-driven-super-table",
  "action": "rowSelectionAll",
  "selected": true,
  "selectedRowIds": ["row-1", "row-1::child-1"]
}
```

## Header Groups

Use `columnGroups` to create grouped headers. Columns not listed in a group still render in their configured column order, so the serial column can remain first without being included in a group.

```json
{
  "columnGroups": [
    {
      "label": "Hierarchy",
      "columns": ["accountImage", "account", "region", "segment"]
    },
    {
      "label": "Performance",
      "children": [
        { "label": "Revenue", "columns": ["q1Revenue", "q2Revenue"] },
        { "label": "Health", "columns": ["forecast", "winRate"] }
      ]
    }
  ]
}
```

Group keys:

| Key | Type | Use |
| --- | --- | --- |
| `key` | string | Single column key when `columns` and `children` are omitted. |
| `label` | string | Header group label. |
| `columns` | array | Column keys in this group. |
| `children` | array | Nested header groups. |
| `className` | string | Header group class. |

## Drill-Down Rows

```json
{
  "drillDown": {
    "enabled": true,
    "childKey": "children",
    "rowIdKey": "id",
    "toggleColumnKey": "account",
    "expandedKey": "expanded",
    "defaultExpandedLevel": 1
  }
}
```

| Key | Use |
| --- | --- |
| `enabled` | Enables tree behavior. Tree behavior is also inferred when rows contain children. |
| `childKey` | Child rows array key. Defaults to `children`. |
| `rowIdKey` | Stable row id key. Defaults to `id`. |
| `toggleColumnKey` | Column that hosts expand/collapse buttons. |
| `expandedKey` | Row field that controls initial expansion. |
| `defaultExpandedLevel` | Number of tree levels expanded by default. |

## Row Grouping

`rowGrouping` converts flat rows into generated parent rows.

```json
{
  "rowGrouping": {
    "enabled": true,
    "groupBy": [
      {
        "key": "fiscalYear",
        "label": "Fiscal Year",
        "labelTemplate": "{label}: {value}",
        "sort": "asc"
      }
    ],
    "labelColumnKey": "account",
    "idPrefix": "grp",
    "groupRowConfig": {
      "editable": false,
      "className": "row-group"
    }
  }
}
```

Use `levels` as an alias for `groupBy`.

## Row And Cell Config

Use `_rowConfig` and `_cellConfig` by default. Rename them with `rowConfigKey` and `cellConfigKey`.

```json
{
  "id": "row-1",
  "account": "Apex Industrial",
  "_rowConfig": {
    "editable": false,
    "disabled": true,
    "className": "row-locked",
    "backgroundColor": "#f8fafc"
  },
  "_cellConfig": {
    "comments": {
      "editable": true,
      "placeholder": "Add comment"
    },
    "healthChart": {
      "type": "chart",
      "chart": { "defaultType": "line-chart" }
    }
  }
}
```

## Toolbar Controls

Controls can update global filters, emit events, navigate, and load options remotely.

```json
{
  "controls": [
    {
      "key": "regionSelector",
      "label": "Region",
      "type": "select",
      "defaultValue": "ALL",
      "options": [
        { "label": "All Regions", "value": "ALL" },
        { "label": "APAC", "value": "APAC" }
      ],
      "filterKey": "region",
      "asQueryParam": false
    }
  ]
}
```

Control keys: `key`, `label`, `type`, `className`, `value`, `defaultValue`, `options`, `optionsApiUrl`, `optionsMethod`, `optionsResponsePath`, `optionsLabelKey`, `optionsValueKey`, `optionsQueryParams`, `optionsRequestParams`, `optionsCustomPayload`, `optionsSkipDefaultPayload`, `optionsUseQueryParams`, `reloadOptionsOnFilterChange`, `filterKey`, `asQueryParam`, `filterListener`, `eventName`, `navigate`.

## Actions

Table actions and cell actions share the same shape.

```json
{
  "label": "Save",
  "value": "save",
  "eventName": "superTableAction",
  "apiUrl": "assets/charts-config/super-table-action-save.json",
  "method": "get",
  "responsePath": "data",
  "requestParams": {
    "action": "$action.value",
    "region": "$controls.regionSelector"
  }
}
```

Action keys: `label`, `value`, `className`, `eventName`, `apiUrl`, `method`, `queryParams`, `requestParams`, `useQueryParams`, `useQueryParam`, `responsePath`, `dataPath`, `customPayload`, `skipDefaultPayload`, `successMessage`, `errorMessage`, `disabled`, `disabledKey`, `showWhenKey`, `navigate`.

## Popups

Popups can be text, table, or chart content. A string popup is treated as text.

```json
{
  "key": "account",
  "label": "Account",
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

Popup keys: `type`, `title`, `text`, `sourcePath`, `apiUrl`, `method`, `useQueryParams`, `useQueryParam`, `responsePath`, `dataPath`, `queryParams`, `requestParams`, `customPayload`, `skipDefaultPayload`, `table`, `chart`.

## Chart Cells

Set a column to `type: "chart"`. The component can render mini progress bars inline or delegate full charts through `ChartRendererService`.

```json
{
  "key": "healthChart",
  "label": "Health",
  "type": "chart",
  "chart": {
    "typeSourcePath": "healthType",
    "typeMap": {
      "bar": "bar-chart",
      "nested": "config-driven-super-table"
    },
    "dataPath": "healthChart",
    "typeConfigMap": {
      "bar-chart": {
        "height": "150px"
      },
      "config-driven-super-table": {
        "tableHeight": "180px",
        "columns": [
          { "key": "metric", "label": "Metric" },
          { "key": "current", "label": "Current", "type": "number" }
        ]
      }
    },
    "defaultType": "line-chart"
  }
}
```

Chart config keys: `type`, `componentType`, `chartType`, `data`, `widgetData`, `series`, `value`, `max`, `color`, `lineColor`, `barColor`, `height`, `typePath`, `componentTypePath`, `chartTypePath`, `typeSourcePath`, `typeMapPath`, `typeKeyPath`, `typeMap`, `defaultType`, `dataPath`, `payloadPath`, `widgetDataPath`, `chartDataPath`, `typeConfigMap`, `chartConfigMap`, `widgetConfigMap`, `typeConfigPath`, `chartConfigPath`, `widgetConfigPath`.

## Link And Image Cells

Link cells use `navigation`:

```json
{
  "key": "recordLink",
  "type": "link",
  "navigation": {
    "path": "/customer-overview",
    "openInNewTab": true,
    "queryParams": {
      "account": "account",
      "region": "region"
    }
  }
}
```

Navigation keys: `path`, `url`, `openInNewTab`, `queryParams`, `pathParams`.

Image cells read the cell value as an image URL/path. Supported values include `http`, `https`, `data:`, `blob:`, root-relative paths, `assets/...`, relative paths, and Windows absolute paths.

## Events

Events are browser `CustomEvent`s. If `eventNamespace` is configured, the emitted name is `${eventNamespace}:${eventName}`.

Common payload actions:

| Action | Trigger |
| --- | --- |
| `cellClick` | Any body cell click. |
| `rowSelection` | A serial row checkbox changes. |
| `rowSelectionAll` | The serial header checkbox changes. |
| action `value` | Cell or table action buttons. |

