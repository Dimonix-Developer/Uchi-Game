# Uchi ID

Uchi ID is the planned account and identity layer for Uchi Game.

## Planned features
- One account profile for the Windows and Android launchers.
- Account display name and stable Uchi ID.
- Sign-in and sign-out.
- Token-based access to Uchi Cloud Saves.
- Account privacy controls and a way to revoke cloud-save consent.

## Important implementation decision
The launchers currently show the Uchi ID entry point, but authentication is not yet connected. Before implementing account creation, choose one identity model:

1. **Independent Uchi ID accounts** — a separate Firebase Authentication project and Uchi ID sign-in page.
2. **Existing Chatly ID accounts** — reuse the user's existing Chatly ID login, clearly labelled as "Uchi ID powered by Chatly ID".

Do not silently merge accounts or reuse a Chatly ID token as a Uchi ID token without explicit product decision and user-facing disclosure.

## Security requirements
- Never store passwords in the launcher.
- Use a supported OAuth/OIDC or Firebase Authentication flow.
- Keep service-account keys on the server only.
- Cloud Save API must derive the account UID from a verified ID token, never from a client-supplied UID.
- Provide account deletion/export and consent revocation before public launch.

Until the identity model and Firebase project configuration are selected, the launcher button is an informational placeholder, not a working sign-in.
