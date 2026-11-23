/**
 * 360° support for loose gemstones.
 *
 * The admin uploads a short "turntable" video of the stone rotating once.
 * We cut it into evenly spaced JPEG frames in the browser and upload each
 * frame to Google Drive (same bucket as the other images). The storefront
 * then scrubs through the frames while the customer drags — this is far
 * smoother and more reliable than seeking a video streamed from Drive.
 */
import { uploadImageToDrive, deleteFileFromDrive } from "./googleDrive";

export const SPIN_FRAME_COUNT = 36;
const MAX_FRAME_WIDTH = 720;
const UPLOAD_CONCURRENCY = 3;

const waitFor = (el, event) =>
  new Promise((resolve, reject) => {
    const ok = () => { cleanup(); resolve(); };
    const bad = () => { cleanup(); reject(new Error("No se pudo leer el video.")); };
    const cleanup = () => {
      el.removeEventListener(event, ok);
      el.removeEventListener("error", bad);
    };
    el.addEventListener(event, ok);
    el.addEventListener("error", bad);
  });

/** Cuts `file` (a video) into `count` JPEG File objects. */
export const extractSpinFrames = async (file, count = SPIN_FRAME_COUNT, onProgress) => {
  if (typeof document === "undefined") throw new Error("Solo disponible en la web.");
  const url = URL.createObjectURL(file);
  const video = document.createElement("video");
  video.muted = true;
  video.playsInline = true;
  video.preload = "auto";
  video.src = url;
  try {
    if (video.readyState < 1) await waitFor(video, "loadedmetadata");
    const duration = video.duration;
    if (!Number.isFinite(duration) || duration <= 0) {
      throw new Error("El video no tiene una duración válida.");
    }
    const scale = Math.min(1, MAX_FRAME_WIDTH / video.videoWidth);
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(video.videoWidth * scale);
    canvas.height = Math.round(video.videoHeight * scale);
    const ctx = canvas.getContext("2d");

    const frames = [];
    for (let i = 0; i < count; i++) {
      // Stay slightly inside the clip so the last frame isn't a duplicate of the first.
      video.currentTime = Math.min((i / count) * duration, duration - 0.05);
      await waitFor(video, "seeked");
      ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
      const blob = await new Promise((res) => canvas.toBlob(res, "image/jpeg", 0.82));
      if (!blob) throw new Error("No se pudo generar un cuadro del video.");
      frames.push(new File([blob], `spin-${String(i).padStart(2, "0")}.jpg`, { type: "image/jpeg" }));
      if (onProgress) onProgress(((i + 1) / count) * 100, "extract");
    }
    return frames;
  } finally {
    URL.revokeObjectURL(url);
    video.removeAttribute("src");
    video.load();
  }
};

/**
 * Extracts frames from a turntable video and uploads them to Drive.
 * Returns [{ fileId, imageUrl }] in frame order. On failure, frames that were
 * already uploaded are removed so we don't leave orphans in Drive.
 */
export const buildSpinFromVideo = async (file, onProgress) => {
  const frames = await extractSpinFrames(file, SPIN_FRAME_COUNT, (p) => onProgress && onProgress(p * 0.3, "extract"));
  const results = new Array(frames.length);
  let next = 0;
  let done = 0;
  let failure = null;

  const worker = async () => {
    while (!failure) {
      const i = next++;
      if (i >= frames.length) return;
      try {
        const r = await uploadImageToDrive(frames[i]);
        results[i] = { fileId: r.fileId, imageUrl: r.imageUrl };
        done += 1;
        if (onProgress) onProgress(30 + (done / frames.length) * 70, "upload");
      } catch (e) {
        failure = e;
      }
    }
  };
  await Promise.all(Array.from({ length: UPLOAD_CONCURRENCY }, worker));

  if (failure) {
    await Promise.all(
      results.filter(Boolean).map((r) => deleteFileFromDrive(r.fileId).catch(() => {}))
    );
    throw failure;
  }
  return results;
};
