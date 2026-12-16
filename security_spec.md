# NutriScan AI — Security Specification (Phase 0)

## 1. Data Invariants
1. **Default Deny**: All unmatched Firestore paths are strictly denied for both read and write.
2. **Owner-Only PII Isolation**: `/users/{userId}` and `/users/{userId}/daily_logs/{logId}` contain PII (`email`, `mobileNumber`) and health data; only the authenticated owner (`request.auth.uid == userId` with `email_verified == true`) or verified Founder Admin (`nikhilbaghel656@gmail.com` or `/admins/{uid}`) may read or manage them.
3. **Immutable Identity & Timestamps**: `uid` and `createdAt` cannot be altered after creation; `createdAt` and `updatedAt` must equal `request.time`.
4. **Admin Lead Isolation**: `/registered_users/{leadId}` can only be created/updated by the authenticated owner (`leadId == request.auth.uid` and `incoming().uid == request.auth.uid`), and can only be listed or read across users by the verified Founder Admin (`nikhilbaghel656@gmail.com` with `email_verified == true`).
5. **No Client Role Escalation**: `/admins/{adminId}` is strictly read-only for the matching admin and never writable from client SDKs. Clients creating `/users/{userId}` can only assign `starter` or `trial_active`, never `plus`, `pro`, or `elite`.
6. **Strict Schema & Size Guards**: Every string has explicit `.size()` bounds, mobile numbers match `^\+91[6-9][0-9]{9}$`, document IDs match `^[a-zA-Z0-9_\-]+$`, and updates use action-based `affectedKeys().hasOnly(...)` combined with `isValid[Entity](incoming())`.
7. **Owner-Isolated Daily Usage Telemetry**: `/user_usage/{usageId}` (`{uid}_{YYYY-MM-DD}`) enforces `uid == request.auth.uid`, integer bounds (`0..10000`) on all 13 feature counters, and immutable `uid`/`dateKey`/`createdAt`.

## 2. The "Dirty Dozen" Attack Payloads (All Must Return PERMISSION_DENIED)
1. **Unauthenticated Read**: `GET /users/u1` with `auth == null`.
2. **Cross-User PII Read**: `GET /users/u2` authenticated as `u1`.
3. **Email Spoofing Admin**: `LIST /registered_users` as `email: "nikhilbaghel656@gmail.com"` with `email_verified: false`.
4. **Shadow Field Injection**: `CREATE /users/u1` including ghost field `isAdmin: true`.
5. **Identity Spoofing**: `CREATE /users/u1` with `incoming().uid = "u2"`.
6. **Resource Poisoning (ID)**: `CREATE /users/../../admin` or 200-char ID.
7. **Resource Poisoning (Field)**: `CREATE /users/u1` with 2000-char `fullName`.
8. **Invalid Mobile Format**: `CREATE /users/u1` with `mobileNumber: "12345"`.
9. **Client Timestamp Forgery**: `CREATE /users/u1` with client-supplied `createdAt != request.time`.
10. **Immortal Field Mutation**: `UPDATE /users/u1` modifying `createdAt` or `uid`.
11. **Value Poisoning on Update**: `UPDATE /users/u1` setting `planTier: "enterprise_free_hack"`.
12. **Client Admin Escalation**: `CREATE /admins/u1` with `{ email: "attacker@test.com", role: "admin" }`.
