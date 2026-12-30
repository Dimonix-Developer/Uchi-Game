# Uchi Save: opt-in cloud storage

## Developer opt-in
Set `saves.enabled` to true and list only relative save directories in `saves.allowedPaths`. If disabled or omitted, the launcher must not collect or upload save data.

## Player consent
Before the first upload, restore, or deletion, show what game and save slot are involved and ask the player. Remember consent only according to a clear, revocable setting. Never silently upload.

## Archive format
The initial API accepts one ZIP archive per save slot. The game integration creates that archive from explicitly allowlisted paths. Reject absolute paths, parent traversal, symlinks escaping the save root, and unexpected files. Enforce size limits and validate archive entries before restore.

## Restore safety
Download to a temporary file, validate its contents against the allowlist, create a local backup, then restore. Do not overwrite executable files or launcher files.

## API contract
See `cloud-api/README.md`. Every request uses a Firebase ID token. The API derives the user identity from the verified token; never accept a UID supplied by the client as an authority.
