# Coderview archive

- Preserve the original 2013 source and UI. The old PHP/MySQL code is historical; never deploy the API or database credentials.
- `python3 build-archive.py` generates `public/`. `archive/demo.js` adapts the original UI to browser-only storage.
- Deploy with Node 22: `npx -y firebase-tools@15.38.1 deploy --project firebase-mismith --config firebase.archive.json --only hosting`.
- Site: `mismith-coderview`. No production database has been recovered; sample documents are explicitly demo content.
- Keep imports, notes, save/reload, deletion and crawler exclusions working. Never send imported code to an external service.
- Login, sharing, remote URL import, passwords and replies are unavailable in the demo. The original unfinished implementation remains preserved.
