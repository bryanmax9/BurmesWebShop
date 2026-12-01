/**
 * Google Drive “bucket” integration via Google Apps Script.
 *
 * Why Apps Script?
 * - No OAuth consent / “test users”
 * - Runs as the Drive owner (product owner / burner account)
 * - Your app calls a simple HTTPS endpoint to upload/delete files in a folder
 *
 * Uses Netlify Functions to avoid browser CORS to script.google.com.
 */

const UPLOAD_FN = "/.netlify/functions/drive-upload";
const DELETE_FN = "/.netlify/functions/drive-delete";

// Netlify functions accept ~6 MB per request and base64 makes a file ~33% bigger. Files up to
// SINGLE_UPLOAD_BYTES go in one request; bigger ones (videos) are sent in CHUNK_BYTES pieces that
// Drive's resumable upload stitches together (its ranges must be multiples of 256 KiB).
export const MAX_UPLOAD_BYTES = 150 * 1024 * 1024;
const SINGLE_UPLOAD_BYTES = 2.5 * 1024 * 1024;
const CHUNK_BYTES = 6 * 256 * 1024; // 1.5 MiB → ~2 MB of base64 per request, fast enough for the function timeout
const SHRINK_ABOVE_BYTES = SINGLE_UPLOAD_BYTES;
const mb = (n) => (n / (1024 * 1024)).toFixed(1);

const loadBitmap = async (file) => {
  if (typeof createImageBitmap === "function") {
    try {
      return await createImageBitmap(file);
    } catch (_) {
      /* fall through to <img> */
    }
  }
  const url = URL.createObjectURL(file);
  try {
    return await new Promise((resolve, reject) => {
      const img = new window.Image();
      img.onload = () => resolve(img);
      img.onerror = () => reject(new Error("No se pudo leer la imagen."));
      img.src = url;
    });
  } finally {
    URL.revokeObjectURL(url);
  }
};

/** Resizes/re-encodes a big photo as JPEG until it is comfortably under the upload limit. */
const shrinkImage = async (file) => {
  const bmp = await loadBitmap(file);
  const w0 = bmp.width || bmp.naturalWidth;
  const h0 = bmp.height || bmp.naturalHeight;
  let maxSide = 2400;
  let quality = 0.9;
  for (let attempt = 0; attempt < 6; attempt++) {
    const k = Math.min(1, maxSide / Math.max(w0, h0));
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(w0 * k));
    canvas.height = Math.max(1, Math.round(h0 * k));
    const ctx = canvas.getContext("2d");
    ctx.fillStyle = "#fff"; // JPEG has no transparency
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(bmp, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise((res) => canvas.toBlob(res, "image/jpeg", quality));
    if (blob && blob.size <= SHRINK_ABOVE_BYTES) {
      const base = (file.name || "foto").replace(/\.[^.]+$/, "");
      return new File([blob], `${base}.jpg`, { type: "image/jpeg" });
    }
    maxSide = Math.round(maxSide * 0.8);
    quality = Math.max(0.7, quality - 0.05);
  }
  throw new Error("No se pudo reducir la imagen lo suficiente. Prueba con una foto más pequeña.");
};

const readAsBase64 = (blob, onProgress) =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("Could not read file"));
    reader.onprogress = (e) => {
      if (onProgress && e.lengthComputable) onProgress((e.loaded / e.total) * 100);
    };
    reader.onload = () => {
      const str = typeof reader.result === "string" ? reader.result : ""; // data:<mime>;base64,XXXX
      const idx = str.indexOf("base64,");
      if (idx === -1) return reject(new Error("Invalid file encoding"));
      resolve(str.slice(idx + "base64,".length));
    };
    reader.readAsDataURL(blob);
  });

const REQUEST_TIMEOUT_MS = 60000;

const callUpload = async (payload) => {
  // A request that never answers must fail (and be retried) instead of freezing the form forever.
  const ctrl = typeof AbortController !== "undefined" ? new AbortController() : null;
  const timer = ctrl ? setTimeout(() => ctrl.abort(), REQUEST_TIMEOUT_MS) : null;
  let res;
  try {
    res = await fetch(UPLOAD_FN, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
      signal: ctrl ? ctrl.signal : undefined,
    });
  } catch (e) {
    throw new Error(e && e.name === "AbortError" ? "El servidor tardó demasiado en responder." : "No hay conexión con el servidor.");
  } finally {
    if (timer) clearTimeout(timer);
  }
  let json = null;
  try {
    json = await res.json();
  } catch (_) {
    // ignore
  }
  if (res.status === 413) {
    throw new Error("El archivo es demasiado grande para el servidor. Inténtalo de nuevo.");
  }
  if (!res.ok || !json?.success) {
    throw new Error(json?.error || `Upload failed (${res.status})`);
  }
  return json;
};

const withRetry = async (fn, tries = 3) => {
  let last;
  for (let i = 0; i < tries; i++) {
    try {
      return await fn();
    } catch (e) {
      last = e;
      await new Promise((r) => setTimeout(r, 600 * (i + 1)));
    }
  }
  throw last;
};

const toResult = (json) => ({
  fileId: json.fileId,
  // Prefer Apps Script URL, otherwise build a thumbnail URL that browsers display as an image.
  imageUrl: json.imageUrl || `https://drive.google.com/thumbnail?id=${json.fileId}&sz=w1000`,
});

/** Big files (videos): create an upload session, then send the file piece by piece, in order. */
const uploadInChunks = async (file, onProgress) => {
  const fileName = file.name || `video-${Date.now()}.mp4`;
  const mimeType = file.type || "application/octet-stream";
  let session;
  try {
    session = await callUpload({ action: "chunk-init", fileName, mimeType, totalSize: file.size });
  } catch (e) {
    throw new Error(
      `No se pudo iniciar la subida de un archivo grande (${e.message}). ` +
        "Si es la primera vez, falta actualizar el script de Google Drive."
    );
  }
  if (!session.uploadId) throw new Error("El servidor no devolvió un identificador de subida.");
  if (onProgress) onProgress(2); // show movement right away; the first piece can take a few seconds

  let last = null;
  for (let start = 0; start < file.size; start += CHUNK_BYTES) {
    const end = Math.min(start + CHUNK_BYTES, file.size);
    const base64 = await readAsBase64(file.slice(start, end));
    last = await withRetry(() =>
      callUpload({ action: "chunk", uploadId: session.uploadId, start, end, totalSize: file.size, base64 })
    );
    if (onProgress) onProgress((end / file.size) * 100);
  }
  if (!last?.fileId) throw new Error("La subida no terminó correctamente. Inténtalo de nuevo.");
  return toResult(last);
};

export const uploadImageToDrive = async (inputFile, onProgress) => {
  if (typeof window === "undefined") throw new Error("Upload only works in browser");
  if (!inputFile) throw new Error("No file provided");

  let file = inputFile;
  if (file.type && file.type.startsWith("image/") && file.size > SHRINK_ABOVE_BYTES) {
    file = await shrinkImage(file);
  }
  if (file.size > MAX_UPLOAD_BYTES) {
    throw new Error(`El archivo pesa ${mb(file.size)} MB y el límite es ${mb(MAX_UPLOAD_BYTES)} MB.`);
  }
  if (file.size > SINGLE_UPLOAD_BYTES) return uploadInChunks(file, onProgress);

  // Small file: one request (no multipart parsing needed in Apps Script)
  const base64 = await readAsBase64(file, onProgress);
  const json = await callUpload({
    base64,
    fileName: file.name || `product-${Date.now()}.jpg`,
    mimeType: file.type || "application/octet-stream",
  });
  if (onProgress) onProgress(100);
  return toResult(json);
};

export const deleteFileFromDrive = async (fileId) => {
  if (!fileId) throw new Error("Missing fileId");

  const res = await fetch(DELETE_FN, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ fileId }),
  });

  let json = null;
  try {
    json = await res.json();
  } catch (_) {
    // ignore
  }

  if (!res.ok || !json?.success) {
    throw new Error(json?.error || `Delete failed (${res.status})`);
  }
  return true;
};

/**
 * Extract file ID from Google Drive URL
 */
export const extractDriveFileId = (url) => {
  if (!url) return null;
  if (typeof url !== "string") return null;
  
  if (!url.includes("/") && !url.includes("?")) return url;
  
  const patterns = [
    /\/file\/d\/([a-zA-Z0-9_-]+)/,
    /[?&]id=([a-zA-Z0-9_-]+)/,
    /\/d\/([a-zA-Z0-9_-]+)/,
  ];
  
  for (const pattern of patterns) {
    const match = url.match(pattern);
    if (match && match[1]) return match[1];
  }
  
  return null;
};

/**
 * Convert Google Drive file ID to direct image URL
 */
export const getDriveImageUrl = (fileIdOrUrl) => {
  const fileId = extractDriveFileId(fileIdOrUrl);
  if (!fileId) return null;
  // Use thumbnail endpoint instead of `uc?export=view` to avoid
  // some browsers blocking opaque cross-site responses.
  return `https://drive.google.com/thumbnail?id=${fileId}&sz=w1000`;
};
