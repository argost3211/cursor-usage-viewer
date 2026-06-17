# Chrome Web Store Listing

## Product details

- Name: Cursor Usage Viewer
- Category: Productivity
- Language: English
- Single purpose: Summarize Cursor dashboard usage by model for a selected period.
- Short description: Group Cursor usage by model and see request count, tokens, and cost for a selected period.

## Full description

Cursor Usage Viewer adds a focused usage summary to the Cursor dashboard after you open the extension on the active usage tab.

It reads the usage table already rendered in your active Cursor dashboard tab and groups rows by model, request count, token volume, and cost. Use it to quickly understand where usage is going across a selected date range without exporting or copying dashboard rows by hand.

Key features:

- Group usage rows by model.
- Summarize requests, tokens, and estimated cost.
- Scan Cursor dashboard pagination and cache unique rows locally.
- Parse compact token formats such as `12.4k`, `1.2M`, and localized thousands labels.
- Store scanned rows only in local Chrome extension storage.

## Privacy

The extension injects its page code only after the user clicks the extension on an active Cursor Usage tab. It reads the rendered usage table in that tab and stores scan results in `chrome.storage.local` on the user's device. It does not send usage data to any external server.

Suggested Chrome Web Store privacy answers:

- Single purpose: Yes
- Data sale: No
- Data transfer: No external transfer
- Remote code: No
- User data collected: Website content, limited to rendered Cursor usage rows
- Data usage: Extension functionality only

## Store assets

- Extension icons: `assets/icons/icon-16.png`, `assets/icons/icon-32.png`, `assets/icons/icon-48.png`, `assets/icons/icon-128.png`
- Screenshot: `store/screenshot-1280x800.png`
- Promotional tile: `store/promo-tile-440x280.png`

Regenerate assets:

```sh
node scripts/generate-store-assets.mjs
```

Build upload ZIP:

```sh
node scripts/package-store.mjs
```

Upload the generated file from `dist/`.
