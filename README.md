# BlackOps Browser Toolkit

A dependency-free static website with a black 3D background and browser-side utilities.

## Tools included

- Local card format validator using brand patterns, expected lengths, and the Luhn checksum.
- Proxy list checker for `host:port` and `user:pass@host:port` formats with dedupe/export.
- Password generator.
- SHA-256 text hashing.
- Base64 encode/decode.
- JSON formatter.
- UUID generator.
- Unix timestamp converter.

## Run locally

Open `index.html` in a browser, or serve the folder with any static file server:

```bash
python3 -m http.server 8000
```

Then visit `http://localhost:8000`.

## Safety note

The card tool is intentionally limited to local format validation. It does not check
whether a card is live, authorize transactions, verify ownership, or send card data
to any server.
