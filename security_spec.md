# Krillion 1v1 Firestore Security Specification (Phase 0 TDD)

## 1. Data Invariants
1. **Verified Identity**: Every read/write requires an authenticated Google user with `request.auth.token.email_verified == true`.
2. **Zero PII**: No email, phone, or personal identity fields are stored in `versusRooms` or `rounds`.
3. **Immutable Ownership & Timestamps**: `roomCode`, `hostUid`, `isPublicQueue`, and `createdAt` can never change after creation; `createdAt` and `updatedAt` must equal `request.time`.
4. **Strict Room Isolation**: Private rooms (`isPublicQueue == false`) can never be listed via collection queries. Only open Quick Match lobbies (`phase == 'LOBBY' && isPublicQueue == true && guestUid == ''`) are listable.
5. **Action-Based Updates & Tiered Identity**:
   - Guests joining an open lobby can only set their own `guestUid`, `guestName`, `guestSkin`, `guestBuddy`, `notice`, `opponentLeft`, and `updatedAt`.
   - During `PLAYING`, the host can only write `hostSubmission`/`hostLockedIn` and the guest can only write `guestSubmission`/`guestLockedIn`.
   - During `ROUND_REVEAL`, each diver can only toggle their own `*Ready` flag.
   - Only the host orchestrates phase transitions (`LOBBY -> GENERATING -> PLAYING -> ROUND_REVEAL -> MATCH_OVER`).
   - Either participant can cleanly forfeit/surface early, transitioning the room to terminal `MATCH_OVER`.
6. **Terminal State Locking**: Once `phase == 'MATCH_OVER'`, NO further updates to the room document are permitted.
7. **Master Gate & Atomicity on Rounds Subcollection**: `versusRooms/{roomCode}/rounds/{roundId}` requires parent room membership via `get()` and atomic phase transition (`getAfter(...).data.phase == 'ROUND_REVEAL'`). Round history docs are immutable (no updates/deletes).

## 2. The "Dirty Dozen" Adversarial Payloads (Must All Return PERMISSION_DENIED)
1. **Unauthenticated Create**: Creating `/versusRooms/K7M4P` with `request.auth == null`.
2. **Unverified Email Spoof**: Creating `/versusRooms/K7M4P` with `email_verified: false`.
3. **Host Identity Spoofing**: Creating `/versusRooms/K7M4P` with `hostUid: "other_user_uid"`.
4. **Shadow Ghost Field**: Creating `/versusRooms/K7M4P` with an extra undeclared field `{ isAdmin: true }`.
5. **ID Poisoning**: Creating `/versusRooms/INVALID_1KB_ROOM_CODE...` that fails `^[A-Z0-9]{4,8}$`.
6. **Client Timestamp Forgery**: Creating `/versusRooms/K7M4P` with a backdated `createdAt` instead of `request.time`.
7. **Private Room Listing Scrape**: Listing `/versusRooms` without filtering `isPublicQueue == true && phase == 'LOBBY' && guestUid == ''`.
8. **Guest Hijacking Full Room**: A third user attempting to overwrite `guestUid` when `existing().guestUid != ''`.
9. **Cross-Player Submission Tampering**: Guest trying to overwrite `hostSubmission` or `hostScore`.
10. **Terminal State Resurrection**: Attempting to update `phase` or `hostScore` after `existing().phase == 'MATCH_OVER'`.
11. **Value Poisoning**: Updating `hostName` or `notice` with a 5KB string or wrong type (number/boolean).
12. **Orphan / Non-Atomic Round Creation**: Creating `/versusRooms/K7M4P/rounds/round_1` as a non-participant or without transitioning parent room to `ROUND_REVEAL`.
