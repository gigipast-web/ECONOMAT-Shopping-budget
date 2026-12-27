# Security Specification — Économat Firestore Rules

## Data Invariants
1. **Strict Ownership & PII Isolation**: Every user document `/users/{userId}` and its subcollections (`/recipes/{recipeId}`, `/pantry/{itemId}`) belong exclusively to `request.auth.uid == userId` with verified email (`request.auth.token.email_verified == true`).
2. **No Enumeration**: `allow list` on `/users` is denied. `allow list` on `/users/{userId}/recipes` and `/users/{userId}/pantry` explicitly checks `resource.data.uid == request.auth.uid`.
3. **Immutable Ownership & Timestamps**: `uid` and `createdAt` cannot be modified after creation. `createdAt == request.time` on create; `updatedAt == request.time` on create and update.
4. **No Self-Granted Paid Subscription**: On user profile creation, `subscription.tier` must be `'free'`, `subscription.pricePaid == 0`, and `subscription.autoRenew == false`. Client updates cannot upgrade `subscription.tier` or alter `pricePaid`.
5. **Bounded Inputs & ID Hardening**: Document IDs must match `^[a-zA-Z0-9_\-]+$` and be at most 128 characters. All strings and arrays have explicit max sizes.
6. **Master Gate**: Subcollection creates and updates verify the parent `/users/{userId}` document exists.

## Dirty Dozen Adversarial Payloads (all must return PERMISSION_DENIED)
1. Unauthenticated read of `/users/alice`.
2. Authenticated user `bob` reading `/users/alice` (PII leak).
3. Authenticated user `alice` with `email_verified: false` writing `/users/alice` (email spoofing).
4. Authenticated user `bob` listing `/users` (user enumeration).
5. Creating `/users/alice` with `uid: "bob"` (identity spoofing).
6. Creating `/users/alice` with `subscription.tier: "club_premium"` (privilege escalation).
7. Updating `/users/alice` with an undeclared ghost field `isAdmin: true` (shadow update).
8. Updating `/users/alice` with `createdAt` modified (immortal field tampering).
9. Creating `/users/alice/pantry/item1` with `uid: "bob"` (cross-tenant write).
10. Creating `/users/alice/pantry/<150-char-invalid-id>` (ID poisoning).
11. Updating `/users/alice/recipes/r1` with a 5,000-character `title` (value poisoning / Denial of Wallet).
12. Creating `/users/alice/pantry/item1` with a spoofed past `createdAt` timestamp instead of `request.time`.
