// Admin-only: uploads photos to Firebase Storage together with resized copies,
// and adds those copies to photos that were uploaded before this existed.
//
// Resizing happens in the admin's browser (canvas), so it needs no Cloud
// Functions, Firebase extension or paid plan. Originals are never changed,
// deleted or overwritten; the copies go next to them in the same folder, so
// the existing Storage security rules apply to them unchanged.

import { ref, uploadBytes, getDownloadURL, getBlob, updateMetadata }
  from "https://www.gstatic.com/firebasejs/10.12.0/firebase-storage.js";
import { VARIANT_SIZES, variantKey, variantsOf } from "./image-variants.js";

// Every copy and every new original gets a new, unique file name and is never
// replaced, so browsers may cache it for good: a changed photo is a new URL.
const CACHE_VARIANT = "public, max-age=31536000, immutable";
// Originals are only fetched on request; a week is enough and stays safe if
// someone ever replaces a file by hand in the Firebase console.
const CACHE_ORIGINAL = "public, max-age=604800";

const WEBP_QUALITY = 0.82;

async function decode(blob) {
  try {
    // Honour the camera's EXIF rotation so portrait phone photos stay upright.
    return await createImageBitmap(blob, { imageOrientation: "from-image" });
  } catch (e) {
    return await createImageBitmap(blob);
  }
}

// Downscale in halving steps: one big jump from a 4000 px photo to 400 px
// looks jagged in some browsers, halving keeps it smooth.
function resize(source, width, height) {
  let current = source;
  let w = source.width;
  let h = source.height;
  while (w / 2 >= width && h / 2 >= height) {
    w = Math.round(w / 2);
    h = Math.round(h / 2);
    current = draw(current, w, h);
  }
  return draw(current, width, height);
}

function draw(source, width, height) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(source, 0, 0, width, height);
  return canvas;
}

function toBlob(canvas, type, quality) {
  return new Promise((resolve, reject) =>
    canvas.toBlob(b => (b ? resolve(b) : reject(new Error("Could not encode image"))), type, quality));
}

function hasTransparency(canvas) {
  const sample = draw(canvas, Math.min(64, canvas.width), Math.min(64, canvas.height));
  const data = sample.getContext("2d").getImageData(0, 0, sample.width, sample.height).data;
  for (let i = 3; i < data.length; i += 4) if (data[i] < 255) return true;
  return false;
}

// WebP where the browser can encode it (Chrome, Edge, Firefox). Elsewhere fall
// back to PNG for transparent images and JPEG for the rest.
async function encode(canvas) {
  const webp = await toBlob(canvas, "image/webp", WEBP_QUALITY);
  if (webp.type === "image/webp") return { blob: webp, ext: "webp" };
  if (hasTransparency(canvas)) return { blob: await toBlob(canvas, "image/png"), ext: "png" };
  return { blob: await toBlob(canvas, "image/jpeg", 0.85), ext: "jpg" };
}

// Makes and uploads the 400/800/1920 copies of one image.
// `basePath` is the original's storage path without its extension.
async function uploadVariants(storage, blob, basePath) {
  const bitmap = await decode(blob);
  try {
    const longest = Math.max(bitmap.width, bitmap.height);
    const variants = {};
    let previous = null;
    for (const size of VARIANT_SIZES) {
      const scale = Math.min(1, size / longest); // never upscale
      const w = Math.max(1, Math.round(bitmap.width * scale));
      const h = Math.max(1, Math.round(bitmap.height * scale));
      if (previous && previous.w === w) {
        variants[size] = previous; // small original: larger sizes reuse the same file
        continue;
      }
      const { blob: out, ext } = await encode(resize(bitmap, w, h));
      const r = ref(storage, `${basePath}__${size}.${ext}`);
      await uploadBytes(r, out, { contentType: out.type, cacheControl: CACHE_VARIANT });
      previous = variants[size] = { url: await getDownloadURL(r), w, h };
    }
    return variants;
  } finally {
    bitmap.close?.();
  }
}

function withoutExtension(path) {
  return path.replace(/\.[^./]+$/, "");
}

// Uploads one photo the admin picked. Returns { url, variants }.
// If the copies cannot be made (for example a HEIC photo the browser cannot
// read), the original is still saved and `variants` is null: the website then
// shows the original, exactly as before.
export async function uploadPhoto(storage, folder, file) {
  const path = `${folder}/${Date.now()}_${file.name}`;
  const r = ref(storage, path);
  await uploadBytes(r, file, { contentType: file.type || undefined, cacheControl: CACHE_ORIGINAL });
  const url = await getDownloadURL(r);
  let variants = null;
  try {
    variants = await uploadVariants(storage, file, withoutExtension(path));
  } catch (err) {
    console.warn("Could not make resized copies of", file.name, err);
  }
  return { url, variants };
}

// Uploads several photos in order. Returns { urls, variantMap } where
// variantMap is ready to merge into the document's `imageVariants`.
export async function uploadPhotos(storage, folder, files) {
  const urls = [];
  const variantMap = {};
  for (const file of files) {
    const { url, variants } = await uploadPhoto(storage, folder, file);
    urls.push(url);
    if (variants) variantMap[variantKey(url)] = variants;
  }
  return { urls, variantMap };
}

// The `imageVariants` to save for a document whose photos are `urls`:
// keeps entries for photos still in use, drops removed ones, adds new ones.
export function mergeVariants(previous, urls, added = {}) {
  const all = { ...(previous || {}), ...added };
  const kept = {};
  urls.forEach(url => {
    const key = variantKey(url);
    if (all[key]) kept[key] = all[key];
  });
  return kept;
}

// True when one of the document's photos has no resized copies yet.
export function needsOptimizing(item) {
  const urls = item.images?.length ? item.images : (item.image ? [item.image] : []);
  return urls.some(url => isStorageUrl(url) && !variantsOf(item, url).length);
}

function isStorageUrl(url) {
  return typeof url === "string" && url.startsWith("https://firebasestorage.googleapis.com/");
}

// Adds resized copies to every photo of one document that lacks them, and
// gives its original a Cache-Control header. Returns the new `imageVariants`
// map (or null when nothing changed) plus the photos that failed.
//
// Downloading an existing original from the browser needs the bucket's CORS
// setting (see firebase/storage-cors.json); without it getBlob fails and the
// photo is reported in `failed` with stage "download", and nothing changes.
export async function optimizeExisting(storage, item, onPhotoDone = () => {}) {
  const urls = item.images?.length ? item.images : (item.image ? [item.image] : []);
  const map = { ...(item.imageVariants || {}) };
  const failed = [];
  let changed = false;

  for (const url of urls) {
    if (!isStorageUrl(url) || variantsOf(item, url).length) continue;
    let stage = "download";
    try {
      const r = ref(storage, url);
      const blob = await getBlob(r);
      stage = "resize";
      map[variantKey(url)] = await uploadVariants(storage, blob, withoutExtension(r.fullPath));
      changed = true;
      // Only the caching header changes; the file itself is left alone.
      await updateMetadata(r, { cacheControl: CACHE_ORIGINAL }).catch(err =>
        console.warn("Could not set Cache-Control on", r.fullPath, err));
    } catch (err) {
      failed.push({ url, stage, error: err });
    }
    onPhotoDone();
  }
  return { imageVariants: changed ? mergeVariants(map, urls) : null, failed };
}
