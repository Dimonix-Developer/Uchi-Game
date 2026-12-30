# Uchi Cloud Save API

Authenticated cloud storage for opted-in game saves.

## Required environment variables
- `FIREBASE_SERVICE_ACCOUNT_JSON`: service-account JSON for a Firebase project (store as a private host secret; never commit it).
- `FIREBASE_STORAGE_BUCKET`: Storage bucket name for that same Firebase project.
- `PORT`: optional; defaults to 8080.

The Firebase project must have Authentication and Cloud Storage configured. Enable an appropriate billing plan if Firebase requires it for your chosen Storage setup; ask a parent/guardian before enabling billing. Do not paste credentials into chat or GitHub.

## API
All endpoints except `GET /health` require `Authorization: Bearer <Firebase ID token>`.

- `PUT /v1/saves/:gameId/:slot`: multipart form field `save` containing a ZIP archive. Also requires `X-Uchi-Save-Consent: true`.
- `GET /v1/saves/:gameId`: list the signed-in user's save slots.
- `GET /v1/saves/:gameId/:slot`: download one ZIP archive.
- `DELETE /v1/saves/:gameId/:slot`: delete a slot; also requires explicit consent header.

Files are stored under `uchi-saves/{Firebase-uid}/{gameId}/{slot}.zip`; users cannot address another user's UID. Game and slot identifiers are restricted to safe characters. Upload limit is 50 MiB.

## Important integration requirements
The server verifies Firebase ID tokens and scopes every operation to the verified UID. A game must still integrate the Uchi Save SDK or an explicit adapter to package only its own approved save files into a ZIP. Never scan arbitrary folders. The developer must enable saves in the game's Uchi manifest, and the player must approve sync before upload or deletion. Restore should create a local backup before replacing local files.

This is an API starter, not a deployed service. Deploy it to a trusted HTTPS host and configure the two required secrets before enabling cloud sync in a launcher.
