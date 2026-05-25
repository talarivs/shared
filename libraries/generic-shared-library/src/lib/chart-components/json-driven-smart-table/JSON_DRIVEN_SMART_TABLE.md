# JSON-Driven Smart Table

This widget is rendered with:

- `type: "json-driven-smart-table"`
- `type: "scenario-planner-table"`

The current contract is fully config-driven:

- visible columns come from the widget JSON
- row data comes from `apiUrl` or inline `rows`
- dropdown behavior comes from `columnBindings`
- popup table behavior comes from `columnBindings[*].popup`
- row-level popup behavior comes from `rowPopup`
- submit behavior comes from `submitAction`
- progress/status/sync colors come from JSON only

## Dashboard Widget Keys

These keys live in a dashboard file such as `projects/my-app/public/assets/dashboard-config/all-chart-1.json`.

| Key | Type | What it does |
| --- | --- | --- |
| `widgetId` | `string` | Widget identifier. |
| `type` | `string` | Must be `json-driven-smart-table` or `scenario-planner-table`. |
| `title` | `string` | Card title. |
| `class` | `string` | Grid layout classes. |
| `heightSm` / `heightMd` / `heightLg` | `string \| number` | Widget height hints for dashboard layout. |
| `tableHeight` | `string \| number` | Vertical scroll height for the table area. |
| `emptyStateMessage` | `string` | Message shown when no rows exist. |
| `apiUrl` | `string` | Main row-data URL. Use this for local dummy files or API endpoints. |
| `method` | `string` | Request method for `apiUrl`. |
| `rows` | `any[]` | Optional inline rows instead of `apiUrl`. |
| `rowsPath` | `string` | Optional path used to extract rows from a loaded payload. |
| `dataKey` | `string` | Alternate path used to extract rows from a loaded payload. |
| `columns` | `array` | Visible columns in final order. Header text, width, and alignment are defined here. |
| `columnBindings` | `object` | Per-column behavior keyed by `bindingKey`. |
| `rowPopup` | `object` | Optional popup config triggered by row click. |
| `recalculation` | `object` | Derived-column rule config. |
| `submitAction` | `object` | Footer submit button config. |
| `themeOverrides` | `object` | Widget theme overrides. |

## Visible `columns[]` Keys

`columns[]` defines what the user sees.

| Key | Type | What it does |
| --- | --- | --- |
| `key` | `string` | Final row field used by the column. |
| `bindingKey` | `string` | Key used to look up `columnBindings`. Usually the same as `key`. |
| `header` | `string` | Visible column label. |
| `headerKey` | `string` | Optional lookup key into `headerValues`. |
| `width` | `string` | Column width such as `180px`. |
| `align` | `left \| center \| right` | Cell alignment. |
| `type` | `string` | Optional direct renderer override. |

The response does not control:

- column order
- header names
- widths
- table height

## `columnBindings` Keys

`columnBindings` controls behavior and mapping for each visible column.

### Shared Keys

| Key | Type | What it does |
| --- | --- | --- |
| `key` | `string` | Row field used by the binding. |
| `type` | `text \| number \| currency \| slider \| progress \| status \| dropdown \| action` | Cell renderer type. |
| `editable` | `boolean` | Enables input tracking for the column. |
| `placeholder` | `string` | Placeholder for editable text/number inputs. |
| `decimals` | `number` | Numeric precision for display and stored rounding. |
| `prefix` | `string` | Display prefix. |
| `suffix` | `string` | Display suffix. |

### Supported `type` Values

| Type | Behavior |
| --- | --- |
| `text` | Plain display text. |
| `number` | Numeric text with `decimals`, `prefix`, `suffix`. |
| `currency` | Currency-like number formatting. |
| `slider` | Range input inside the row. |
| `progress` | In-cell progress bar. |
| `status` | Colored status pill. |
| `dropdown` | Config-driven select input. |
| `action` | Action button/cell, usually used with `popup`. |

## Slider Keys

Used with `type: "slider"`.

| Key | Type | What it does |
| --- | --- | --- |
| `min` | `number` | Static slider minimum. |
| `max` | `number` | Static slider maximum. |
| `step` | `number` | Static slider step. |
| `minKey` | `string` | Row field containing slider min. |
| `maxKey` | `string` | Row field containing slider max. |
| `stepKey` | `string` | Row field containing slider step. |
| `decimals` | `number` | Decimal precision for slider value display and stored value. |

Notes:

- slider values are rounded using `decimals`
- if `step` is omitted, it is derived from `decimals`

## Progress Keys

Used with `type: "progress"`.

| Key | Type | What it does |
| --- | --- | --- |
| `progressValueKey` | `string` | Row field used as progress value. Defaults to `key`. |
| `progressMax` | `number` | Static max for percentage calculation. |
| `progressMaxKey` | `string` | Row field containing the max value. |
| `progressColor` | `string` | Static progress-bar color from JSON. |
| `progressColorKey` | `string` | Row field containing progress-bar color. |

## Status Keys

Used with `type: "status"`.

| Key | Type | What it does |
| --- | --- | --- |
| `statusColor` | `string` | Static status color from JSON. |
| `statusColorKey` | `string` | Row field containing status color. |

## Dropdown Keys

Used with `type: "dropdown"`.

### Static dropdown

Use `options` directly:

```json
"accountType": {
  "key": "accountType",
  "type": "dropdown",
  "options": [
    { "label": "Star", "value": "Star" },
    { "label": "Hold", "value": "Hold" }
  ]
}
```

### Dynamic dropdown

Load options from an API or local JSON:

```json
"planningStatus": {
  "key": "planningStatus",
  "type": "dropdown",
  "dropdownApiUrl": "assets/chart-mock-data/json-driven-smart-table-planning-status-options.json",
  "dropdownMethod": "get",
  "dropdownResponsePath": "options",
  "dropdownLabelKey": "label",
  "dropdownValueKey": "value"
}
```

### Dropdown keys

| Key | Type | What it does |
| --- | --- | --- |
| `options` | `array` | Static dropdown options. Accepts primitives or `{ label, value, disabled }`. |
| `dropdownApiUrl` | `string` | Dynamic options URL. |
| `dropdownMethod` | `string` | Request method for the dropdown options call. |
| `dropdownResponsePath` | `string` | Path used to extract the options array from the response. |
| `dropdownLabelKey` | `string` | Object field used for option label. |
| `dropdownValueKey` | `string` | Object field used for option value. |
| `dropdownDisabledKey` | `string` | Object field used for option disabled state. |
| `dropdownPlaceholder` | `string` | First placeholder option text. |
| `dropdownRequestPayload` | `object` | Optional payload for option loading. Supports templates. |
| `dropdownQueryParams` | `object` | Optional query params for option loading. Supports templates. |

## Popup / Modal Table Keys

Any column can open a popup table by defining `popup`.

If `type` is `action`, the column renders as a button. If `popup` is present on another type, that cell becomes the popup trigger.

Example:

```json
"detailsAction": {
  "key": "detailsAction",
  "type": "action",
  "actionLabel": "&#9998;",
  "popup": {
    "title": "{{row.initiative}} Details",
    "apiUrl": "assets/chart-mock-data/json-driven-smart-table-popup-{{row.id}}.json",
    "method": "get",
    "tableHeight": "18rem",
    "columns": [],
    "columnBindings": {}
  }
}
```

### Popup keys

| Key | Type | What it does |
| --- | --- | --- |
| `title` | `string` | Popup title. Supports templates. |
| `apiUrl` | `string` | Popup row-data URL. Supports templates. |
| `method` | `string` | Popup request method. |
| `rows` | `array` | Optional inline popup rows. |
| `rowsPath` | `string` | Row extraction path for popup response. |
| `dataKey` | `string` | Alternate row extraction path for popup response. |
| `responsePath` | `string` | Extracts a nested popup payload before row extraction. |
| `columns` | `array` | Popup visible columns. Same structure as the main table. |
| `columnBindings` | `object` | Popup column behavior. Same structure as the main table. |
| `headerValues` | `object` | Optional popup header lookup map. |
| `tableHeight` | `string \| number` | Popup scroll height. |
| `emptyStateMessage` | `string` | Popup empty-state message. |
| `requestPayloadMode` | `auto \| custom \| merge \| none` | Controls how popup request payload is built. |
| `requestPayload` | `object` | Optional popup request payload. Supports templates. |
| `queryParams` | `object` | Optional popup query params. Supports templates. |

The popup table reuses the same renderers:

- text
- number
- currency
- slider
- progress
- status
- dropdown
- action

Popup payload behavior is configurable from JSON.

### `requestPayloadMode`

| Mode | Behavior |
| --- | --- |
| `auto` | Send the default clicked-row payload. |
| `custom` | Send only `requestPayload`. |
| `merge` | Merge the default clicked-row payload with `requestPayload`. |
| `none` | Send no popup payload. |

If `requestPayloadMode` is not set:

- `requestPayload` is used when provided
- otherwise the component falls back to the default clicked-row payload for non-asset popup URLs

If `popup.apiUrl` points to a real API endpoint instead of a local asset path, and no explicit custom mode overrides it, the component can automatically send the clicked row in `requestParams`.

Default popup request payload:

```json
{
  "...allClickedRowFields": "...",
  "clickedRow": { "...full row object..." },
  "clickedRowId": "row-id"
}
```

If the popup is opened from a column action, these are also added:

```json
{
  "clickedColumnKey": "someColumnKey",
  "clickedColumnValue": "the clicked cell value",
  "someColumnKey": "the clicked cell value"
}
```

Note:

- this default payload is only auto-added for non-asset popup URLs
- if you define `popup.requestPayloadMode: "custom"`, that explicit payload fully wins
- if you define `popup.requestPayloadMode: "merge"`, your payload is merged on top of the default clicked-row payload
- for actual request bodies, use `method: "post"` on the popup config

## Row Click Popup Keys

If you want popup behavior without adding a separate action column, use `rowPopup` at widget level.

Example:

```json
"rowPopup": {
  "rowIndexes": [0, "n"],
  "title": "{{row.initiative}} Details",
  "apiUrl": "assets/chart-mock-data/json-driven-smart-table-popup-{{row.id}}.json",
  "method": "get",
  "columns": [],
  "columnBindings": {}
}
```

This makes rows `0` through `n` clickable, inclusive. `n` means the last row index.

### Row popup selector keys

| Key | Type | What it does |
| --- | --- | --- |
| `enabled` | `boolean` | Enables or disables row popup behavior. |
| `rowIndexes` | `Array<number \| "n">` | Zero-based row indexes or an inclusive range. `[0, "n"]` means all rows. `[1, 3]` means rows 1 through 3, inclusive. |
| `rowIds` | `array` | Row ids that should open the popup. |
| `rowIdKey` | `string` | Row field used when matching `rowIds`. Defaults to `id`. |
| `matchKey` | `string` | Row field used for value matching. |
| `matchValue` | `any` | Single row value that should match. |
| `matchValues` | `array` | Multiple row values that should match. |

All popup-table keys from the normal `popup` config are also supported inside `rowPopup`.

## Recalculation Keys

The component supports both the older direct keys and the newer grouped alias format.

### Trigger keys

| Key | Type | What it does |
| --- | --- | --- |
| `enabled` | `boolean` | Enables recalculation. |
| `triggerAfterChanges` | `number \| string \| string[] \| object` | Original trigger format. |
| `watchColumns` | `string[]` | New alias for watched editable column keys. |
| `apiUrl` | `string` | Rules URL. |
| `method` | `string` | Rules request method. |
| `responsePath` | `string` | Path used to extract the rules object. |

### Input mapping

Use either:

- `formula`
- `inputKeys`

`inputKeys` example:

```json
"inputKeys": {
  "confidence": "confidence",
  "priceLift": "priceLift",
  "risk": "risk",
  "resourceLoad": "resourceLoad",
  "baseRevenue": "baseRevenue"
}
```

### Output mapping

Use either:

- `scoreKey`, `statusKey`, `syncKey`, etc.
- or grouped `outputKeys`

`outputKeys` example:

```json
"outputKeys": {
  "score": "healthScore",
  "scoreColor": "healthColor",
  "projection": "projectedRevenue",
  "status": "autoStatus",
  "statusColor": "autoStatusColor",
  "syncState": "syncState",
  "syncColor": "syncColor"
}
```

### Sync colors

| Key | Type | What it does |
| --- | --- | --- |
| `syncStateColors.pending` | `string` | Color used during sync. |
| `syncStateColors.success` | `string` | Color used after success. |
| `syncStateColors.error` | `string` | Color used after failure. |

Recalculation trigger behavior:

- text and number inputs are counted on committed change, not on every keystroke
- slider edits are counted on committed change, not on every drag tick
- dropdown changes are counted immediately when the selection changes

## Submit Button Keys

The footer submit button is controlled by `submitAction`.

| Key | Type | What it does |
| --- | --- | --- |
| `label` | `string` | Button label. |
| `align` | `start \| center \| end` | Footer alignment for the button. |
| `apiUrl` | `string` | Submit API URL or local JSON path. |
| `method` | `string` | Submit request method. |
| `requestPayload` | `object` | Submit payload. Supports templates. |
| `queryParams` | `object` | Submit query params. Supports templates. |
| `responseMessagePath` | `string` | Reads success message from the response. |
| `successMessage` | `string` | Fallback success message. |
| `errorMessage` | `string` | Fallback error message. |

## Supported Templates

These can be used in:

- `popup.title`
- `popup.apiUrl`
- `popup.requestPayload`
- `popup.queryParams`
- `dropdownApiUrl`
- `dropdownRequestPayload`
- `dropdownQueryParams`
- `submitAction.requestPayload`
- `submitAction.queryParams`

Supported tokens:

| Template | Resolves to |
| --- | --- |
| `{{row}}` | Current row object |
| `{{row.someKey}}` | Current row field |
| `{{column}}` | Current column config |
| `{{column.someKey}}` | Current column field |
| `{{widget}}` | Widget config |
| `{{widget.someKey}}` | Widget config field |
| `{{rows}}` | Current main table rows |
| `{{editedCellCount}}` | Count of tracked edited cells |

Legacy short forms also work:

- `$row`
- `$row.someKey`
- `$column`
- `$column.someKey`
- `$rows`
- `$editedCellCount`

## Row Response Contract

The response should contain row values only. It should not contain:

- visible header names
- column widths
- UI color defaults that belong in config
- table layout metadata

Supported row extraction order:

1. `rowsPath`
2. `dataKey`
3. `tableRows`
4. `rows`
5. `data`
6. `tableData`

For wrapped API responses, `ConfigService` already unwraps `responseList[0].data[0]`.

Popup table responses should follow the same structure as the main table response. The recommended shape is:

```json
{
  "requestData": {},
  "responseList": [
    {
      "data": [
        {
          "tableRows": []
        }
      ]
    }
  ]
}
```

## Color Resolution Rules

### Progress color

1. `row[column.progressColorKey]`
2. `column.progressColor`
3. no TypeScript fallback

### Status color

1. `row[column.statusColorKey]`
2. `column.statusColor`
3. no TypeScript fallback

### Sync-state color

1. `recalculation.syncStateColors.*`
2. no TypeScript fallback

### Recalculated status/progress band color

1. `statusBands[].color`
2. no TypeScript fallback

## Current Demo Files

- Widget config: `projects/my-app/public/assets/dashboard-config/all-chart-1.json`
- Main table rows: `projects/my-app/public/assets/chart-mock-data/json-driven-smart-table-data.json`
- Dynamic dropdown options: `projects/my-app/public/assets/chart-mock-data/json-driven-smart-table-planning-status-options.json`
- Recalculation rules: `projects/my-app/public/assets/chart-mock-data/json-driven-smart-table-recalc.json`
- Submit response: `projects/my-app/public/assets/chart-mock-data/json-driven-smart-table-submit.json`
- Popup row files: `projects/my-app/public/assets/chart-mock-data/json-driven-smart-table-popup-*.json`
