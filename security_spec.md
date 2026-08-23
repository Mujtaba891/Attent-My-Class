# Security Specification: Geology Student Attendance App

## Data Invariants
1. **Student Isolation**: A student can only access and query their own attendance records (`attendance.studentUid == request.auth.uid`), correction requests (`correction_requests.studentUid == request.auth.uid`), notifications (`notifications.studentUid == request.auth.uid`), and user profile (`users/{userId}` where `userId == request.auth.uid`).
2. **Single-Device Immutability**: Students cannot overwrite `boundDeviceId` or `accountStatus` directly once registered. Device tampering or mismatched access triggers security lock.
3. **Immutable Attendance**: Students cannot arbitrarily write or update existing attendance documents without going through the authoritative QR scan or correction workflow.
4. **Correction Request Limit**: Max 2 requests per calendar month enforced by server-side query filtering and validation.
5. **No Admin Privileges**: The student client has zero administrative write capabilities over roster, sessions, or approval status.

## The Dirty Dozen Payloads
1. **Payload 1 (Identity Spoofing)**: Trying to create/read another student's profile by querying `/users/{otherUid}`. Must return `PERMISSION_DENIED`.
2. **Payload 2 (Ghost Field Injection)**: Sending arbitrary extra fields in `users/{uid}`. Must fail key count/schema checks.
3. **Payload 3 (Device Binding Overwrite)**: Attempting to update `boundDeviceId` from a second device after initialization. Must return `PERMISSION_DENIED`.
4. **Payload 4 (Direct Status Tampering)**: Attempting to directly update an attendance record from `Absent` to `Present` without an admin approval. Must be rejected.
5. **Payload 5 (Unbound Roster Claiming)**: Attempting to claim an already-claimed student roster entry. Must be rejected.
6. **Payload 6 (Arbitrary Session Creation)**: Attempting to write into `/sessions/{sessionId}` as a student. Must be rejected.
7. **Payload 7 (Spoofed Timestamp)**: Providing a client-forged timestamp in the past or future. Must adhere to strict timestamp validation.
8. **Payload 8 (Username Hijacking)**: Writing to `/usernames/{username}` when the entry is already occupied by another UID. Must be rejected.
9. **Payload 9 (Blanket Read Attack)**: Attempting an unbounded collection query on `/users` or `/attendance` without filtering by `studentUid`. Must return `PERMISSION_DENIED`.
10. **Payload 10 (Self-Approval of Correction)**: Creating a correction request with `requestStatus: "Approved"`. Must be rejected (only "Pending" allowed on create).
11. **Payload 11 (Oversized Payload / Denial of Wallet)**: Submitting a 500KB string in `reasonDetails`. Must fail `maxLength` / `.size()` check.
12. **Payload 12 (Cross-User Notification Read)**: Listening to another user's notifications. Must return `PERMISSION_DENIED`.
