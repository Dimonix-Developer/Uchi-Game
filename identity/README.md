# Uchi ID — powered by Chatly ID

Uchi ID uses the existing Chatly ID identity from Firebase project `chatly-19613`. There is no separate Uchi password or second account database.

## User experience
- The launchers display **Sign in with Uchi ID**.
- The launcher creates a short-lived device session and shows a one-time code.
- The user opens Chatly ID in the browser, signs in with their existing Chatly ID, checks the code and explicitly approves the Uchi Game sign-in.
- The launcher polls the device session, receives a one-time Firebase custom token, exchanges it for a Firebase ID token and uses that token for Uchi Cloud API requests.

## Security
- Passwords are entered only on the official Chatly ID page, never in the launcher.
- Device codes expire after five minutes and are single-use.
- Device secrets are held by the launcher and stored only as SHA-256 hashes by the API.
- The API creates Firebase custom tokens only after verifying a Chatly ID Firebase ID token.
- The API derives the account UID from the verified token. Clients cannot select another UID.
- The launcher must not log or publish ID tokens, refresh tokens, device secrets or service-account credentials.
- The current preview keeps tokens in memory only. Persistent sign-in should use Windows Credential Manager/DPAPI and Android Keystore-backed encrypted storage before public release.

## Deployment required
The API code is in `cloud-api/`, but the URL `https://uchi-game-cloud.onrender.com` is a reserved configuration placeholder until the service is deployed. Set `UCHI_CLOUD_API_URL` in the clients and `UCHI_CLOUD_API` in the Chatly ID page to the exact deployed URL.

The API requires:
- `FIREBASE_SERVICE_ACCOUNT_JSON`: service account JSON for the same Firebase project `chatly-19613`.
- `FIREBASE_STORAGE_BUCKET`: the Firebase Storage bucket name.

Keep the service-account JSON in Render's secret environment variables only. Never commit it to GitHub or paste it into chat. Firebase Storage must be enabled and configured in the project.

## Current implementation state
The device authorization endpoints, Chatly ID approval UI and native client flows have been added. They cannot complete a real sign-in until the API is deployed and its two Firebase environment variables are configured.
