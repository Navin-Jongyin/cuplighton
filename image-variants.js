// Picks the right-sized copy of a photo stored in Firebase Storage.
//
// Photos uploaded through the admin page (showprod.html) are stored as the
// untouched original plus resized WebP copies whose longest edge is at most
// 400, 800 and 1920 px. The copies are recorded on the Firestore document:
//
//   imageVariants: { "<key of original URL>": { "400": { url, w, h }, "800": {...}, "1920": {...} } }
//
// Documents and photos without copies (older uploads, the local fallback
// images) keep working: every helper falls back to the original URL.

export const VARIANT_SIZES = [400, 800, 1920];

// Firebase download URLs carry a unique token, which makes a short, stable key
// that is safe to use as a Firestore map key. Other URLs use their path.
export function variantKey(url) {
  try {
    const parsed = new URL(url, window.location.href);
    return parsed.searchParams.get("token") || parsed.pathname;
  } catch (e) {
    return String(url || "");
  }
}

// The copies of one photo, smallest first: [{ size, url, w, h }].
export function variantsOf(item, url) {
  const entry = item?.imageVariants?.[variantKey(url)];
  if (!entry || typeof entry !== "object") return [];
  return VARIANT_SIZES
    .map(size => ({ size, ...entry[size] }))
    .filter(v => typeof v.url === "string" && /^https:\/\//.test(v.url) && v.w > 0);
}

// The smallest copy at least `minWidth` px wide (else the largest copy),
// or the original when the photo has no copies.
export function pickVariant(item, url, minWidth) {
  const list = variantsOf(item, url);
  if (!list.length) return url;
  return (list.find(v => v.w >= minWidth) || list[list.length - 1]).url;
}

// Sets up an <img> for a gallery card:
//  - srcset/sizes so the browser downloads only the copy the layout needs,
//    never the original (`maxSize` caps which copies are offered);
//  - lazy loading and async decoding, except for `priority` images that are
//    visible straight away, which load first;
//  - a placeholder on `placeholder` (default: the image's parent) until the
//    photo has loaded. The containers have a fixed aspect ratio, so nothing
//    shifts when the photo arrives.
export function setResponsiveImage(img, item, url, { sizes = "100vw", maxSize = 800, priority = false, placeholder } = {}) {
  const list = variantsOf(item, url).filter(v => v.size <= maxSize);
  if (list.length) {
    // Several sizes can share one file when the original is small.
    const seen = new Set();
    const candidates = list.filter(v => !seen.has(v.url) && seen.add(v.url));
    img.srcset = candidates.map(v => `${v.url} ${v.w}w`).join(", ");
    img.sizes = sizes;
    img.src = candidates[candidates.length - 1].url;
  } else {
    img.removeAttribute("srcset");
    img.src = url;
  }

  img.decoding = "async";
  img.loading = priority ? "eager" : "lazy";
  if (priority) img.fetchPriority = "high";

  const holder = placeholder === undefined ? img.parentElement : placeholder;
  if (holder) {
    const done = () => holder.classList.remove("img-placeholder");
    if (img.complete && img.naturalWidth) {
      done();
    } else {
      holder.classList.add("img-placeholder");
      img.addEventListener("load", done, { once: true });
      img.addEventListener("error", done, { once: true });
    }
  }
  return img;
}
