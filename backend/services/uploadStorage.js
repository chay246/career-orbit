const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const mongoose = require("mongoose");

const localUploadDir =
  process.env.UPLOADS_DIR || path.join(__dirname, "..", "uploads");

function getGridFSBucket() {
  if (mongoose.connection.readyState !== 1) {
    throw new Error("Upload storage database is unavailable.");
  }

  return new mongoose.mongo.GridFSBucket(mongoose.connection.db, {
    bucketName: "careerorbit_uploads",
  });
}

function safeFilename(filename) {
  return path.basename(String(filename || "upload").replace(/[^\w.-]/g, "_"));
}

async function storeUpload(file, folder) {
  if (!file || !Buffer.isBuffer(file.buffer)) {
    throw new Error("Uploaded file data is missing.");
  }

  const originalName = safeFilename(file.originalname);
  const metadata = {
    originalName,
    contentType: file.mimetype || "application/octet-stream",
    folder,
  };

  if (process.env.MONGODB_URI) {
    const bucket = getGridFSBucket();
    return new Promise((resolve, reject) => {
      const uploadStream = bucket.openUploadStream(
        `${folder}/${crypto.randomUUID()}-${originalName}`,
        { metadata }
      );
      uploadStream.once("error", reject);
      uploadStream.once("finish", () =>
        resolve({
          storage: "gridfs",
          id: String(uploadStream.id),
          originalName,
          contentType: metadata.contentType,
        })
      );
      uploadStream.end(file.buffer);
    });
  }

  fs.mkdirSync(localUploadDir, { recursive: true });
  const filename = `${crypto.randomUUID()}-${originalName}`;
  const filePath = path.join(localUploadDir, filename);
  await fs.promises.writeFile(filePath, file.buffer, { flag: "wx" });
  return {
    storage: "local",
    path: filename,
    originalName,
    contentType: metadata.contentType,
  };
}

function openUpload(ref) {
  if (typeof ref === "string") {
    const filePath = path.resolve(ref);
    const root = path.resolve(localUploadDir) + path.sep;
    if (!filePath.startsWith(root)) {
      throw new Error("Stored file reference is invalid.");
    }
    return fs.createReadStream(filePath);
  }

  if (!ref || typeof ref !== "object") {
    throw new Error("Stored file reference is invalid.");
  }

  if (ref.storage === "gridfs") {
    return getGridFSBucket().openDownloadStream(
      new mongoose.Types.ObjectId(ref.id)
    );
  }

  if (ref.storage === "local") {
    const filePath = path.resolve(localUploadDir, ref.path);
    const root = path.resolve(localUploadDir) + path.sep;
    if (!filePath.startsWith(root)) {
      throw new Error("Stored file reference is invalid.");
    }
    return fs.createReadStream(filePath);
  }

  throw new Error("Unsupported stored file type.");
}

async function deleteUpload(ref) {
  if (ref?.storage === "gridfs") {
    await getGridFSBucket().delete(new mongoose.Types.ObjectId(ref.id));
    return;
  }
  if (ref?.storage === "local") {
    const filePath = path.resolve(localUploadDir, ref.path);
    const root = path.resolve(localUploadDir) + path.sep;
    if (filePath.startsWith(root)) {
      await fs.promises.rm(filePath, { force: true });
    }
  }
}

module.exports = { deleteUpload, openUpload, storeUpload };
