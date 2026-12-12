# Banknote Lifecycle Ledger (BLL) — Remote environment operations

This repository can be developed from local computers or a shared VPS without copying an active working directory between machines.

## Sources of truth

- GitHub is the source of truth for code and history.
- The Cosmic ATLAS child page in Notion is the source of truth for operating decisions, handoffs, and verification records.
- The public collection projection is read-only input. Private acquisition, storage, buyer, seller, shipping, and sale data remain in user-controlled browser storage and explicit JSON exports.
- A VPS checkout is reproducible infrastructure. It is not a backup of the private ledger.

## Host roles

Set `REMOTE_HOST_ROLE` when a host performs a specialized role. Available roles are declared in `remote-environment.json`; the default is `development`.

- `development`: code, tests, and localhost preview.
- `static-publisher`: the only role allowed to pass the publication guard.
- `browser-device`: mobile layout, localStorage, and JSON migration checks.

Never copy OAuth tokens, browser profiles, private keys, credential stores, or live browser storage between computers. Use the application's explicit JSON export/import flow for a deliberate private-ledger migration.

## Commands

```text
npm run remote:check
npm run remote:setup
npm run remote:verify
npm run remote:guard-deploy
```

The deployment guard verifies the host role only; it does not deploy. A GitHub push and a GitHub Pages deployment must be recorded separately.

## VPS workflow

1. Connect with a dedicated non-root SSH account and a separate SSH key for each client computer.
2. Clone the GitHub repository; do not synchronize `node_modules`, caches, active Git working trees, browser profiles, or private JSON exports.
3. Use Node.js 22, set `REMOTE_HOST_ROLE=development`, then run `npm run remote:setup` and `npm run remote:verify`.
4. Serve previews on localhost. Use SSH forwarding or a private authenticated network if a remote browser is required.
5. Commit and push completed code, then record the commit and verification result in Notion.
6. Verify private JSON export/import, localStorage persistence, and mobile behavior on a designated browser device.

Do not expose an unauthenticated development server or private-ledger data directly to the internet.
