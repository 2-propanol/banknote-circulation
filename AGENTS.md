# Repository guidance

- The public repository and GitHub Pages deployment must contain demo data only.
- Never commit acquisition cost, sale history, seller/buyer identity, storage location, shipping details, private notes, or real banknote photos unless the user explicitly confirms they are public and publication-safe.
- Keep public catalog fields separate from private ledger fields. `data/schema.json` describes the local export, not data intended for publication.
- URL obscurity is not authentication. Do not describe the randomized Pages URL as secure or private.
- AI/OCR identification, catalog attribution, condition grading, and market pricing must remain suggestions until the user confirms them.
- Preserve the core purpose: collecting is primary; selling is limited to surplus management.
- Banknote Lifecycle Ledger registers public accessions in the single shared collection served from `https://rune-markar.github.io/folio-7c4e19a2/data/collection.json`; join records by `items[].id`. Both sites derive automatic exhibits from that published collection with the archive's `achievements.mjs`.
- Keep the two-layer boundary: World Banknote Archive fields may be public, while acquisition cost, seller/buyer identity, storage, shipping, and sale accounting remain private overlays.
- Use the registration preview, public field allowlist and SHA-conditional update in Banknote Lifecycle Ledger. World Banknote Archive consumes the resulting public collection. Do not create bidirectional writes or two competing canonical datasets.

## Multiple computers and remote hosts

- Treat GitHub as the source of truth for code and Notion as the source of truth for operating decisions and handoffs.
- Use Node.js 22 and the commands declared in `remote-environment.json` from every local computer or VPS checkout.
- Never copy browser profiles, credential stores, private keys, or private ledger exports between hosts as part of source synchronization.
- VPS development checkouts may test code and serve a localhost preview, but must not receive real acquisition, storage, buyer, seller, shipping, or sale data unless a separate encrypted transfer is explicitly authorized.
- Only a `static-publisher` host may pass the deployment guard. A successful GitHub push and a successful GitHub Pages deployment are separate states.
- Device migration must use the application's explicit JSON export/import flow. Do not treat active `localStorage` as synchronized or backed up.
