# Security Specification — Noël D'Or (Christmas Card Online)

## 1. Data Invariants

1. **No Enumeration (Anti-Scraping):** Clients cannot `list` or query `/cards`. Only exact `get` requests targeting a valid 12–64 character `cardId` matching `^[a-zA-Z0-9_\-]+$` are allowed.
2. **Immutable Cards:** Once created, a card document cannot be modified (`allow update: if false`) or deleted (`allow delete: if false`) by clients, preventing tampering or vandalism of shared greeting links.
3. **Strict Schema Enforcement:** Every `create` payload must contain exact required keys via `keys().hasAll(...)` and `keys().hasOnly(...)` with strict type, length, enum, and timestamp (`request.time`) validation.
4. **Safe Media Reference:** `imageUrl` must either be empty `""` or start with `https://firebasestorage.googleapis.com/` or `https://storage.googleapis.com/`, blocking `javascript:`, `data:`, and arbitrary untrusted redirects. `imageStoragePath` must either be empty `""` or start with `cards/<cardId>/`.
5. **Storage Boundaries:** Uploaded photos in `/cards/{cardId}/{fileName}` are restricted to `image/jpeg`, `image/png`, `image/webp`, capped at 5 MB, and are create-only (no overwrite/delete).
6. **Zero PII Collection:** No emails, phone numbers, addresses, or account records are stored.

## 2. The "Dirty Dozen" Adversarial Payloads

1. **Shadow Field Injection:** Valid card payload plus `"isAdmin": true` -> DENIED by `hasOnly`.
2. **Missing Required Field:** Payload omitting `message` or `createdAt` -> DENIED by `hasAll`.
3. **ID Poisoning (Path Too Long / Bad Chars):** Document path `/cards/../../secret` or 150-char ID -> DENIED by `isValidId(cardId)`.
4. **ID Mismatch:** Path `/cards/abc123def4567890` with `data.id = "different_id_1234"` -> DENIED by `data.id == cardId`.
5. **Oversized Message (Denial of Wallet):** `message` length 5,000 chars -> DENIED by `data.message.size() <= 1500`.
6. **Invalid Template Enum:** `templateId = "malicious-theme"` -> DENIED by enum allowlist.
7. **Invalid Music Enum:** `musicTrack = "http://evil.com/song.mp3"` -> DENIED by enum allowlist.
8. **XSS Protocol in `imageUrl`:** `imageUrl = "javascript:alert(1)"` -> DENIED by HTTPS Firebase Storage prefix regex.
9. **Arbitrary External Image Tracking URL:** `imageUrl = "https://tracker.evil.example/pixel.png"` -> DENIED by Firebase Storage regex.
10. **Mismatched Storage Path:** `imageStoragePath = "cards/OTHER_CARD_ID/photo.jpg"` -> DENIED by `startsWith` card ID check.
11. **Client-Spoofed Timestamp:** `createdAt = "2020-01-01T00:00:00Z"` instead of `request.time` -> DENIED by `data.createdAt == request.time`.
12. **Tampering / Enumeration:** Attempting `list` on `/cards` or `update`/`delete` on an existing card -> DENIED by `if false`.
