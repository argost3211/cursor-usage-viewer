# Cursor Usage Viewer

Chrome extension for the Cursor Usage dashboard. It groups usage rows by model and shows request count, tokens, and cost for a flexible date range.

![Cursor Usage Viewer promotional tile](store/promo-tile-440x280.png)

## Install

1. Open `chrome://extensions`.
2. Enable Developer mode.
3. Click Load unpacked.
4. Select this project folder: `/cursor-usage-viewer`.
5. Open `https://cursor.com/dashboard/usage`.
6. Click the extension icon and open the panel.

## Notes

- The extension reads the table rendered on the Cursor Usage page.
- Page code is injected only after clicking the extension on the active Cursor Usage tab.
- The Scan all pages button walks Cursor pagination from the first page to the last page and caches unique rows in `chrome.storage.local`.
- Cost is parsed from the cost cell tooltip/title when Cursor renders labels such as `Included`.
- Tokens are parsed from compact formats such as `452,1 тыс.`, `12.4k`, and `1.2M`.

## Store publishing

Store listing copy, privacy notes, and asset paths are in `STORE_LISTING.md`.

Regenerate icons and store images:

```sh
node scripts/generate-store-assets.mjs
```

Build the Chrome Web Store upload archive:

```sh
node scripts/package-store.mjs
```

The upload ZIP is written to `dist/cursor-usage-viewer-0.1.0.zip`. The store screenshot and promotional tile are kept in `store/`.
