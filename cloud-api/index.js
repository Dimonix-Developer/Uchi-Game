const express = require("express");
const multer = require("multer");
const admin = require("firebase-admin");
const path = require("node:path");

const app = express();
app.disable("x-powered-by");

const PORT = Number(process.env.PORT || 8080);
const MAX_FILE_BYTES = 50 * 1024 * 1024;
const bucketName = process.env.FIREBASE_STORAGE_BUCKET;
const serviceAccountText = process.env.FIREBASE_SERVICE_ACCOUNT_JSON;

if (!bucketName || !serviceAccountText) {
  console.error("Missing FIREBASE_STORAGE_BUCKET or FIREBASE_SERVICE_ACCOUNT_JSON.");
  process.exit(1);
}

let serviceAccount;
try {
  serviceAccount = JSON.parse(serviceAccountText);
} catch {
  console.error("FIREBASE_SERVICE_ACCOUNT_JSON must contain valid JSON.");
  process.exit(1);
}

admin.initializeApp({
  credential: admin.credential.cert(serviceAccount),
  storageBucket: bucketName
});

const bucket = admin.storage().bucket();
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_FILE_BYTES, files: 1 }
});

function validPart(value) {
  return typeof value === "string" &&
    /^[A-Za-z0-9][A-Za-z0-9._-]{0,79}$/.test(value) &&
    !value.includes("..");
}

async function requireUser(req, res, next) {
  try {
    const header = req.get("authorization") || "";
    const match = header.match(/^Bearer\s+(.+)$/i);
    if (!match) return res.status(401).json({ error: "Missing Firebase ID token." });
    const decoded = await admin.auth().verifyIdToken(match[1], true);
    req.user = decoded;
    next();
  } catch {
    return res.status(401).json({ error: "Invalid or expired sign-in token." });
  }
}

function requireConsent(req, res, next) {
  if (req.get("x-uchi-save-consent") !== "true") {
    return res.status(403).json({ error: "Player consent is required for cloud saves." });
  }
  next();
}

function saveObject(uid, gameId, slot) {
  return bucket.file(path.posix.join("uchi-saves", uid, gameId, slot + ".zip"));
}

app.get("/health", (_req, res) => res.json({ ok: true, service: "uchi-game-cloud-save" }));

app.put("/v1/saves/:gameId/:slot", requireUser, requireConsent, upload.single("save"), async (req, res) => {
  try {
    const { gameId, slot } = req.params;
    if (!validPart(gameId) || !validPart(slot)) return res.status(400).json({ error: "Invalid gameId or slot." });
    if (!req.file) return res.status(400).json({ error: "Attach one ZIP save file in the 'save' field." });
    if (path.extname(req.file.originalname).toLowerCase() !== ".zip") {
      return res.status(415).json({ error: "Only ZIP save archives are accepted." });
    }

    const file = saveObject(req.user.uid, gameId, slot);
    await file.save(req.file.buffer, {
      resumable: false,
      contentType: "application/zip",
      metadata: {
        metadata: {
          ownerUid: req.user.uid,
          gameId,
          slot,
          uploadedAt: new Date().toISOString()
        }
      }
    });
    res.json({ ok: true, gameId, slot, size: req.file.size });
  } catch (error) {
    console.error("Save upload failed:", error.message);
    res.status(500).json({ error: "Could not store save." });
  }
});

app.get("/v1/saves/:gameId", requireUser, async (req, res) => {
  try {
    const { gameId } = req.params;
    if (!validPart(gameId)) return res.status(400).json({ error: "Invalid gameId." });
    const [files] = await bucket.getFiles({ prefix: path.posix.join("uchi-saves", req.user.uid, gameId) + "/" });
    const saves = files.map(file => ({
      slot: path.posix.basename(file.name, ".zip"),
      updated: file.metadata.updated || null,
      size: Number(file.metadata.size || 0)
    }));
    res.json({ saves });
  } catch (error) {
    console.error("Save listing failed:", error.message);
    res.status(500).json({ error: "Could not list saves." });
  }
});

app.get("/v1/saves/:gameId/:slot", requireUser, requireConsent, async (req, res) => {
  try {
    const { gameId, slot } = req.params;
    if (!validPart(gameId) || !validPart(slot)) return res.status(400).json({ error: "Invalid gameId or slot." });
    const file = saveObject(req.user.uid, gameId, slot);
    const [exists] = await file.exists();
    if (!exists) return res.status(404).json({ error: "Save not found." });
    res.setHeader("Content-Type", "application/zip");
    res.setHeader("Content-Disposition", 'attachment; filename="uchi-save.zip"');
    file.createReadStream().on("error", () => {
      if (!res.headersSent) res.status(500).end();
      else res.destroy();
    }).pipe(res);
  } catch (error) {
    console.error("Save download failed:", error.message);
    res.status(500).json({ error: "Could not download save." });
  }
});

app.delete("/v1/saves/:gameId/:slot", requireUser, requireConsent, async (req, res) => {
  try {
    const { gameId, slot } = req.params;
    if (!validPart(gameId) || !validPart(slot)) return res.status(400).json({ error: "Invalid gameId or slot." });
    await saveObject(req.user.uid, gameId, slot).delete({ ignoreNotFound: true });
    res.json({ ok: true, deleted: true });
  } catch (error) {
    console.error("Save deletion failed:", error.message);
    res.status(500).json({ error: "Could not delete save." });
  }
});

app.listen(PORT, "0.0.0.0", () => console.log("Uchi Cloud Save API listening on " + PORT));
