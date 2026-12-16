# Changelog

All notable changes to the Handwrytten TypeScript SDK will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

## [1.10.0] - 2026-12-16

### Added

- **Box wraps**: `client.boxWraps.list({ bundleId })` returns the wraps your gift boxes can ship in, from `GET /box-wraps`. The result is `{ wraps, defaults }`: `wraps` are `BoxWrap` objects (`id`, `name`, `description`, `previewUrl`, `bundleIds`), and `defaults` maps each gift box ID to the wrap used when you don't pick one. `BoxWrap`, `BoxWrapCatalog` and `parseBoxWrap()` are exported from the package.
- `boxWrapId` option on `client.orders.send()`, `client.orders.sendSingle()` and `client.basket.addOrder()`. It requires `bundleId`; without it, the gift box's default wrap is used.

## [1.9.1] - 2026-10-30

### Fixed

- `client.orders.get()` called `orders/get/{id}`, which does not exist. It now calls `GET orders/details?id=` and returns the order from its `order` envelope; the full API order (`card_name`, `address_from`, `price`, `childs`, etc.) is in `raw`. It also accepts a numeric ID, such as the `order_id` from `sendSingle()`.

## [1.9.0] - 2026-10-30

### Added

- `client.orders.sendSingle()` creates and pays for one order in a single call (`POST orders/singleStepOrder`) without using the account's shared basket. It takes `fontLabel` (the font's `label`) and one inline recipient.
- `HttpClient.postNonIdempotent()` for POSTs that must not be repeated.

### Changed

- **Order-creating calls are no longer retried after an ambiguous failure.** `orders.send()`, `orders.sendSingle()`, `basket.addOrder()` and `basket.send()` now throw on the first 5xx, timeout or network error instead of retrying up to `maxRetries` times. The server may already have created or paid the order, and a retry could mail a duplicate card. A 429 is still retried. Other requests are unchanged.

## [1.8.0] - 2026-10-27

### Added

- **Gift boxes (bundles)**: `client.bundles.list()` returns the gift boxes (cookie boxes, etc.) available to your account, from `GET /bundles/list`. It returns an empty array if your account cannot purchase gift boxes.
- **Bundle model**: new `Bundle` type (`id`, `name`, `description`, `price`, `deliveryCost`, `imageUrl`) and `parseBundle()` exported from the package.
- `bundleId` option on `client.orders.send()` and `client.basket.addOrder()`. Gift boxes are US-only and cannot be combined with `insertId` or `denominationId`; the API rejects those orders.

## [1.7.0] - 2026-09-23

### Added

- `DeliveryConfirmation.CONFIRMATION` and `DeliveryConfirmation.CASS_ONLY` aliases matching the Python SDK names.
- `deliveryConfirmation` accepts booleans again (`false` maps to 0, `true` to 1).
- Updated `User-Agent` string to `handwrytten-ts/1.7.0`.

### Fixed

- Include the requested image type in multipart uploads without modifying caller-owned FormData.
- Expand shared regression fixtures to cover all 12 resources / 44 public methods and numeric response fields.
- Fix country-list envelope parsing and replace the nonexistent states endpoint with the selected country’s nested states.
- Match Python basket validation and per-row return-address handling without mutating caller input.
- Accept `options` stamp envelopes and `label` names in stamp-option responses.
- Reject invalid scalar recipients before sending and preserve non-JSON HTTP error bodies.

See [SDK-PARITY.md](SDK-PARITY.md) for the cross-SDK review and validation scope.

## [1.6.0] - 2026-04-27

### Added

- **Country delivery cost and aliases** — `client.addressBook.countries()` now returns enriched `Country` objects with the postage rate and alternate-name list typed at the SDK boundary
  - `Country.id` (number) — numeric identifier; pass as `countryId` when adding addresses
  - `Country.deliveryCost` (number) — first-class postage in USD (e.g. `0.78`), parsed from the API's string-decimal `delivery_cost`
  - `Country.aliases` (`string[]`) — alternative names and codes the API matches against this country, parsed from the API's pipe-delimited `aliases` field
  - The original payload remains accessible via `Country.raw`
- Updated `User-Agent` string to `handwrytten-ts/1.6.0`

### Fixed

- `Country.code` now correctly returns the two-letter country code (e.g. `"US"`, `"CA"`) sourced from the API's `ups_code` field. Previously the parser read a non-existent `code` field and fell through to `id`, returning the stringified numeric ID instead. Callers that relied on the old behavior should switch to `Country.id` for the numeric identifier.

## [1.5.0] - 2026-04-26

### Added

- **Card categories typed model** — `client.cards.categories()` now returns `Category[]` instead of `ApiRecord[]`
  - New `Category` interface and `parseCategory()` helper exported from the package, following the existing tier-1 pattern (`Card`, `Font`, etc.) — `id` as number, snake_case fields converted to camelCase (e.g. `meta_title` → `metaTitle`), original payload preserved on `.raw`

### Fixed

- `client.cards.categories()` now correctly unwraps the API response envelope. The `categories/list` endpoint returns `{ httpCode, status, categories: [...] }`, but the previous implementation only accepted a bare array and silently returned `[]` for every real call. Now routes through the same array-extraction helper as `cards.list()`.

## [1.4.0] - 2026-04-22

### Added

- **Stamp options** — select first-class vs. presorted mail for US orders
  - `client.shipping.stampOptions()` — list available stamp options from `GET /shipping/stampOptions`
  - `stampOptionId` option on `client.orders.send()` and `client.basket.addOrder()` — maps to `stamp_option_id` on the API (ignored for international orders)
  - New `StampOption` type and `parseStampOption()` exported from the package
- **`DeliveryConfirmation` constant** — readable values (`NONE`, `DELIVERY_CONFIRMATION`, `CASS_VALIDATION`) for the new integer-valued delivery-confirmation field
- Updated `User-Agent` string to `handwrytten-ts/1.4.0`

### Changed

- `deliveryConfirmation` on `client.orders.send()` and `client.basket.addOrder()` is now `number` (0/1/2) instead of `boolean`, matching the API's new tri-state field: `0` = none, `1` = USPS delivery confirmation, `2` = CASS address validation only. The API still casts `true`/`false` to `1`/`0` server-side, so prior runtime behavior is preserved — but TypeScript callers passing a `boolean` will now see a type error and should switch to `1`/`0` or the `DeliveryConfirmation` constant.

### Fixed

- `client.orders.send()` now forwards top-level `message` and `wishes` to `orders/placeBasket` so saved-address recipients (numeric IDs via `recipient: 12345` or `recipient: [1, 2, 3]`) receive the message. Previously these fields only reached inline dict recipients, and saved-address recipients were mailed with an empty message. Inline dict recipients continue to carry their own per-row overrides.
- `client.orders.send()` now rejects a `recipient` array that mixes saved-address IDs with inline address objects — callers must pick one form. The behavior of `orders/placeBasket` on mixed input is undefined; failing fast at the SDK layer is safer than silently sending partial data.

## [1.3.0] - 2026-03-13

### Added

- **OAuth2 access token authentication** — the `Handwrytten` client now accepts an `accessToken` option as an alternative to `apiKey`. When used, the SDK sends `Authorization: Bearer {token}` headers, enabling OAuth2 workflows.
  - `new Handwrytten({ accessToken: "oauth_token" })` — create a client using an OAuth2 access token
  - `new Handwrytten("api_key")` — existing API key auth continues to work unchanged
  - Both `apiKey` and `accessToken` are exported in the `HandwryttenOptions` type
- Updated `User-Agent` string to `handwrytten-ts/1.3.0`

## [1.2.0] - 2026-02-20

### Added

- **Gift card denominations** — `GiftCard` now includes a `denominations` array with price points (id, nominal value, price)
- **Denomination type** — new `Denomination` interface and `parseDenomination()` exported from the package
- **Signature type** — new `Signature` interface and `parseSignature()` for saved handwriting signatures
- `client.auth.listSignatures()` — list the user's saved handwriting signatures
- `client.customCards.get(cardId)` — get details of a custom card
- `client.orders.listPastBaskets(options)` — list previously submitted baskets
- `client.addressBook.deleteRecipient({ addressId, addressIds })` — delete saved recipient addresses (single or batch)
- `client.addressBook.deleteSender({ addressId, addressIds })` — delete saved sender addresses (single or batch)
- `client.inserts.list({ includeHistorical })` — optional flag to include historical inserts

### Fixed

- Gift card list now correctly extracts items from `gcards` key in API response
- Inserts list now correctly extracts items from `inserts` key in API response

## [1.1.0] - 2026-02-18

### Added

- Initial release of the Handwrytten TypeScript SDK
- Full Handwrytten API v2 coverage matching the Python SDK
  - Authentication (`client.auth`)
  - Cards and custom cards (`client.cards`, `client.customCards`)
  - Handwriting fonts (`client.fonts`)
  - Orders with single-step and batch sending (`client.orders`)
  - Gift cards, inserts, QR codes (`client.giftCards`, `client.inserts`, `client.qrCodes`)
  - Address book with countries and states (`client.addressBook`)
  - Basket workflow (`client.basket`)
  - Prospecting (`client.prospecting`)
- Dual ESM/CJS output with full TypeScript declarations
- Typed data models with `raw` property for unmapped fields
- Automatic retries with exponential backoff for 429s, 5xx, and connection errors
- Structured error hierarchy: `AuthenticationError`, `BadRequestError`, `NotFoundError`, `RateLimitError`, `ServerError`
- Zero runtime dependencies (uses native `fetch`)
