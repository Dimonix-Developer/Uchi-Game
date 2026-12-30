const express = require("express");
const multer = require("multer");
const admin = require("firebase-admin");
const path = require("node:path");

const app = express();
app.use(express.json({ limit: "32kb" }));
app.use((req, res, next) => {
  const origin = req.get("origin");
  if (origin === "https://dimonix-developer.github.io") {
    res.setHeader("Access-Control-Allow-Origin", origin);
    res.setHeader("Vary", "Origin");
    res.setHeader("Access-Control-Allow-Headers", "Authorization, Content-Type, X-Uchi-Save-Consent");
    res.setHeader("Access-Control-Allow-Methods", "GET, POST, PUT, DELETE, OPTIONS");
  }
  if (req.method === "OPTIONS") return res.sendStatus(204);
  next();
});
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


const crypto = require("node:crypto");
const db = admin.firestore();
const DEVICE_SESSION_TTL_MS = 5 * 60 * 1000;

function randomCode() {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let value = "";
  for (let i = 0; i < 8; i++) value += alphabet[crypto.randomInt(alphabet.length)];
  return value.slice(0, 4) + "-" + value.slice(4);
}

function hashSecret(value) {
  return crypto.createHash("sha256").update(value).digest("hex");
}

app.post("/v1/device/start", async (_req, res) => {
  try {
    const sessionId = crypto.randomUUID();
    const deviceSecret = crypto.randomBytes(32).toString("base64url");
    const userCode = randomCode();
    const expiresAt = Date.now() + DEVICE_SESSION_TTL_MS;
    await db.collection("uchiDeviceSessions").doc(sessionId).create({
      userCode,
      deviceSecretHash: hashSecret(deviceSecret),
      status: "pending",
      createdAt: admin.firestore.FieldValue.serverTimestamp(),
      expiresAt
    });
    res.json({
      sessionId,
      deviceSecret,
      userCode,
      expiresAt,
      verificationUrl: "https://dimonix-developer.github.io/chatly-id/?uchiDeviceCode=" + encodeURIComponent(userCode)
    });
  } catch (error) {
    console.error("Device session creation failed:", error.message);
    res.status(500).json({ error: "Could not start Uchi ID sign-in." });
  }
});

app.post("/v1/device/approve", requireUser, async (req, res) => {
  try {
    const userCode = String(req.body?.userCode || "").toUpperCase();
    if (!/^[A-HJ-NP-Z2-9]{4}-[A-HJ-NP-Z2-9]{4}$/.test(userCode)) {
      return res.status(400).json({ error: "Invalid device code." });
    }
    const query = await db.collection("uchiDeviceSessions")
      .where("userCode", "==", userCode)
      .limit(1).get();
    if (query.empty) return res.status(404).json({ error: "Device code not found or already used." });
    const sessionDoc = query.docs[0];
    const session = sessionDoc.data();
    if (session.status !== "pending") return res.status(404).json({ error: "Device code not found or already used." });
    if (Number(session.expiresAt) < Date.now()) {
      await sessionDoc.ref.update({ status: "expired" });
      return res.status(410).json({ error: "Device code expired. Start again in Uchi Game." });
    }
    const customToken = await admin.auth().createCustomToken(req.user.uid, {
      uchiGame: true
    });
    await sessionDoc.ref.update({
      status: "approved",
      uid: req.user.uid,
      customToken,
      approvedAt: admin.firestore.FieldValue.serverTimestamp()
    });
    res.json({ ok: true });
  } catch (error) {
    console.error("Device approval failed:", error.message);
    res.status(500).json({ error: "Could not approve Uchi ID sign-in." });
  }
});

app.post("/v1/device/poll", async (req, res) => {
  try {
    const sessionId = String(req.body?.sessionId || "");
    const deviceSecret = String(req.body?.deviceSecret || "");
    if (!/^[0-9a-f-]{36}$/i.test(sessionId) || deviceSecret.length < 32) {
      return res.status(400).json({ error: "Invalid device session." });
    }
    const ref = db.collection("uchiDeviceSessions").doc(sessionId);
    const result = await db.runTransaction(async tx => {
      const snap = await tx.get(ref);
      if (!snap.exists) return { status: "missing" };
      const data = snap.data();
      if (data.deviceSecretHash !== hashSecret(deviceSecret)) return { status: "invalid" };
      if (Number(data.expiresAt) < Date.now()) {
        tx.update(ref, { status: "expired", customToken: admin.firestore.FieldValue.delete() });
        return { status: "expired" };
      }
      if (data.status === "pending") return { status: "pending" };
      if (data.status !== "approved" || !data.customToken) return { status: data.status || "missing" };
      tx.update(ref, {
        status: "consumed",
        customToken: admin.firestore.FieldValue.delete(),
        consumedAt: admin.firestore.FieldValue.serverTimestamp()
      });
      return { status: "approved", customToken: data.customToken };
    });
    if (result.status === "approved") return res.json({ status: "approved", customToken: result.customToken });
    if (result.status === "pending") return res.status(202).json({ status: "pending" });
    if (result.status === "expired") return res.status(410).json({ status: "expired" });
    if (result.status === "invalid") return res.status(403).json({ error: "Invalid device secret." });
    return res.status(404).json({ error: "Device session unavailable." });
  } catch (error) {
    console.error("Device polling failed:", error.message);
    res.status(500).json({ error: "Could not check Uchi ID sign-in." });
  }
});

app.listen(PORT, "0.0.0.0", () => console.log("Uchi Cloud Save API listening on " + PORT));
