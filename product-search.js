/**
 * Product search, shared by the navbar search (script.js) and the product
 * grid (products.html).
 *
 * A product matches when every word typed appears in its name or its
 * category (category or subcategory). Products are fetched from Firestore
 * once per page and kept in memory.
 */
import { app } from "./admin-auth.js";
import { getFirestore, collection, getDocs } from "https://www.gstatic.com/firebasejs/10.12.0/firebase-firestore-lite.js";
import { pickVariant } from "./image-variants.js";

let pending = null;

export function loadProducts() {
  if (!pending) {
    pending = getDocs(collection(getFirestore(app), "products"))
      .then(snapshot => snapshot.docs.map(docSnap => ({ ...docSnap.data(), id: docSnap.id })))
      .catch(error => {
        pending = null; // let the next call try again
        throw error;
      });
  }
  return pending;
}

function words(query) {
  return String(query || "").toLowerCase().split(/\s+/).filter(Boolean);
}

export function productMatches(product, query) {
  const searchWords = words(query);
  if (!searchWords.length) return true;
  const haystack = [product.name, product.category, product.subcategory]
    .filter(Boolean).join(" ").toLowerCase();
  return searchWords.every(word => haystack.includes(word));
}

// Matches for the suggestions list, best first: name starts with the
// search, then name contains it, then category matches.
export function rankMatches(products, query) {
  const q = String(query || "").trim().toLowerCase();
  if (!q) return [];
  const score = product => {
    const name = String(product.name || "").toLowerCase();
    if (name.startsWith(q)) return 0;
    if (name.includes(q)) return 1;
    return 2;
  };
  return products
    .filter(product => productMatches(product, q))
    .map(product => ({ product, rank: score(product) }))
    .sort((a, b) => a.rank - b.rank ||
      String(a.product.name || "").localeCompare(String(b.product.name || ""), undefined, { sensitivity: "base", numeric: true }))
    .map(entry => entry.product);
}

export function categoryLabel(product) {
  return [product.category, product.subcategory].filter(Boolean).join(" · ");
}

export function thumbnailUrl(product) {
  const url = product.image || product.images?.[0];
  if (!url) return "";
  try {
    const parsed = new URL(pickVariant(product, url, 400), window.location.origin);
    return parsed.protocol === "http:" || parsed.protocol === "https:" ? parsed.href : "";
  } catch (e) {
    return "";
  }
}
