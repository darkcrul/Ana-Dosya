# Security Specification — Zindan Yükselişi V2.5

## 1. Data Invariants
1. **PII Isolation**: `users/{userId}` holds `email` and is readable/writable strictly by `request.auth.uid == userId`. `leaderboards/{entryId}` NEVER contains `email` or private fields.
2. **Ownership Sync (Master Gate)**: `users/{userId}/saves/{slotId}` requires both `request.auth.uid == userId` AND the parent `users/{userId}` document to exist, with `incoming().ownerId == request.auth.uid`.
3. **Leaderboard Self-Write Only**: `leaderboards/{entryId}` allows create/update only when `entryId == request.auth.uid`, `incoming().userId == request.auth.uid`, and `incoming().isPublic == true`.
4. **Immutable Fields**: `ownerId`, `userId`, and `createdAt` can never change on update.
5. **Server Timestamps**: `createdAt == request.time` on create; `updatedAt == request.time` on create and update.
6. **Strict Keys & Types**: All documents reject shadow/ghost keys via `hasAll` + `hasOnly` on create and `affectedKeys().hasOnly(...)` on update, with explicit type and size bounds.

## 2. Dirty Dozen Malicious Payloads (All Must Fail with PERMISSION_DENIED)
1. Unauthenticated read on `/users/u1`.
2. User `u2` reading `/users/u1` (cross-user PII leak).
3. User `u2` creating `/users/u1/saves/slot_0` (cross-user save overwrite).
4. Shadow field injection on `/leaderboards/u1`: `{ ..., isAdmin: true }`.
5. Spoofed `userId` on `/leaderboards/u1`: `{ userId: "victim", ... }`.
6. Oversized `displayName` (1000 chars) on `/leaderboards/u1`.
7. Invalid `heroClass: "hacker"` on `/leaderboards/u1`.
8. Negative `worldBossBestDmg: -500` on `/leaderboards/u1`.
9. Client-forged `createdAt` timestamp on create.
10. Modifying immutable `createdAt` or `ownerId` on update.
11. Unverified email trying to write `/leaderboards/u1`.
12. Poisoned document ID `slot_id_with_special_chars$$$...` (>128 chars).
