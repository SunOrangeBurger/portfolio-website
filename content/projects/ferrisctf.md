---
title: FerrisCTF
summary: self-hosted Capture The Flag platform
order: 1
---
*Rust, Axum, Tokio, SQLite. 2026.*

- **size:** 11,000 lines, shipped as one self-contained binary
- **access:** 4-tier roles and live scoreboards
- **security:** Argon2id, HMAC flag checks, CSRF protection, per-IP rate limiting, strict CSP
- **load test:** 14,800+ requests, up to 200 concurrent, zero 5xx errors
- **found on the way:** a hint/solve race condition, now fixed
- **source:** [github.com/SunOrangeBurger/ferri-ctf](https://github.com/SunOrangeBurger/ferri-ctf)
