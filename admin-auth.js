/**
 * Admin login, shared by login.html, showprod.html and the stock tools.
 *
 * Checks the Admin ID and password against the "adminID" collection in Firestore.
 *
 * This only hides the admin pages; it does not protect the data. The check runs in the visitor's
 * browser, so that collection has to be readable by everyone, and so does the data behind it.
 * Real protection needs Firebase Authentication together with Firestore rules.
 */
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.0/firebase-app.js";
import { getFirestore, collection, getDocs } from "https://www.gstatic.com/firebasejs/10.12.0/firebase-firestore-lite.js";

export const app = initializeApp({
  apiKey: "AIzaSyD8JyqoRLjwn93CsL9iOkZ8w79VT2OU5VI",
  authDomain: "cuplighton-72192.firebaseapp.com",
  projectId: "cuplighton-72192",
  storageBucket: "cuplighton-72192.firebasestorage.app",
  messagingSenderId: "60391723671",
  appId: "1:60391723671:web:fc2b7b509b99b595f74fd2",
});

// Kept in sessionStorage: closing the tab logs out, and the embedded stock tools share the login.
const SESSION_KEY = "adminLoggedInAt";
const MAX_SESSION_MS = 8 * 60 * 60 * 1000;

export function isLoggedIn() {
  const age = Date.now() - Number(sessionStorage.getItem(SESSION_KEY) || NaN);
  return age >= 0 && age < MAX_SESSION_MS;
}

/** Resolves only when logged in. Anyone else is sent to the login page and never continues. */
export async function requireAdmin(loginUrl) {
  if (isLoggedIn()) return;
  // From the embedded stock tools, replace the whole page and not only the frame.
  window.top.location.replace(new URL(loginUrl, window.location.href).href);
  await new Promise(() => {});
}

/** True when the Admin ID and password match a document in "adminID". Throws if it cannot be read. */
export async function logIn(adminId, password) {
  const id = adminId.trim().toLowerCase();
  const snap = await getDocs(collection(getFirestore(app), "adminID"));
  const matches = snap.docs.some((d) => {
    const admin = d.data();
    return Boolean(admin.username && admin.password)
      && String(admin.username).toLowerCase() === id
      && String(admin.password) === password;
  });
  if (matches) sessionStorage.setItem(SESSION_KEY, String(Date.now()));
  return matches;
}

export function logOut() {
  sessionStorage.removeItem(SESSION_KEY);
}
