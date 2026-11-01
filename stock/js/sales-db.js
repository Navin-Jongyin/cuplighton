import { initializeApp, getApps, getApp } from "https://www.gstatic.com/firebasejs/10.12.0/firebase-app.js";
import {
  getFirestore,
  collection,
  doc,
  setDoc,
  deleteDoc,
  getDocs,
} from "https://www.gstatic.com/firebasejs/10.12.0/firebase-firestore.js";
import { getState, persist } from "./store.js";

const firebaseConfig = {
  apiKey: "AIzaSyD8JyqoRLjwn93CsL9iOkZ8w79VT2OU5VI",
  authDomain: "cuplighton-72192.firebaseapp.com",
  projectId: "cuplighton-72192",
  storageBucket: "cuplighton-72192.firebasestorage.app",
  messagingSenderId: "60391723671",
  appId: "1:60391723671:web:fc2b7b509b99b595f74fd2",
};

let db = null;
let loadPromise = null;

function getDb() {
  if (!db) {
    const app = getApps().length ? getApp() : initializeApp(firebaseConfig);
    db = getFirestore(app);
  }
  return db;
}

function stripForFirestore(record) {
  return JSON.parse(JSON.stringify(record));
}

async function uploadLocalIfCloudEmpty(colName, stateKey) {
  const s = getState();
  const snap = await getDocs(collection(getDb(), colName));
  if (!snap.empty) return;
  const rows = s[stateKey] || [];
  await Promise.all(
    rows.map((row) => setDoc(doc(getDb(), colName, row.id), stripForFirestore(row), { merge: true }))
  );
}

export function loadSalesFromFirestore() {
  if (!loadPromise) {
    loadPromise = (async () => {
      const s = getState();
      const database = getDb();

      const [qSnap, iSnap, tSnap] = await Promise.all([
        getDocs(collection(database, "quotations")),
        getDocs(collection(database, "invoices")),
        getDocs(collection(database, "taxInvoices")),
      ]);

      if (!qSnap.empty) {
        s.quotations = qSnap.docs.map((d) => ({ id: d.id, ...d.data() }));
      } else if (!Array.isArray(s.quotations)) {
        s.quotations = [];
      }

      if (!iSnap.empty) {
        s.invoices = iSnap.docs.map((d) => ({ id: d.id, ...d.data() }));
      } else if (!Array.isArray(s.invoices)) {
        s.invoices = [];
      }

      if (!tSnap.empty) {
        s.taxInvoices = tSnap.docs.map((d) => ({ id: d.id, ...d.data() }));
      } else if (!Array.isArray(s.taxInvoices)) {
        s.taxInvoices = [];
      }

      await uploadLocalIfCloudEmpty("quotations", "quotations");
      await uploadLocalIfCloudEmpty("invoices", "invoices");
      await uploadLocalIfCloudEmpty("taxInvoices", "taxInvoices");

      persist(true);
    })().catch((err) => {
      loadPromise = null;
      throw err;
    });
  }
  return loadPromise;
}

function upsertLocal(stateKey, record) {
  const s = getState();
  if (!Array.isArray(s[stateKey])) s[stateKey] = [];
  const idx = s[stateKey].findIndex((r) => r.id === record.id);
  const next = { ...record, updatedAt: new Date().toISOString() };
  if (idx >= 0) s[stateKey][idx] = next;
  else s[stateKey].push(next);
  persist(true);
  return next;
}

function removeLocal(stateKey, id) {
  const s = getState();
  if (!Array.isArray(s[stateKey])) return;
  const idx = s[stateKey].findIndex((r) => r.id === id);
  if (idx >= 0) s[stateKey].splice(idx, 1);
  persist(true);
}

export async function persistQuotation(quote) {
  const record = upsertLocal("quotations", quote);
  await setDoc(doc(getDb(), "quotations", record.id), stripForFirestore(record), { merge: true });
  return record;
}

export async function deleteQuotation(id) {
  removeLocal("quotations", id);
  await deleteDoc(doc(getDb(), "quotations", id));
}

export async function persistInvoice(invoice) {
  const record = upsertLocal("invoices", invoice);
  await setDoc(doc(getDb(), "invoices", record.id), stripForFirestore(record), { merge: true });
  return record;
}

export async function deleteInvoice(id) {
  removeLocal("invoices", id);
  await deleteDoc(doc(getDb(), "invoices", id));
}

export async function persistTaxInvoice(tax) {
  const record = upsertLocal("taxInvoices", tax);
  await setDoc(doc(getDb(), "taxInvoices", record.id), stripForFirestore(record), { merge: true });
  return record;
}

export async function deleteTaxInvoice(id) {
  removeLocal("taxInvoices", id);
  await deleteDoc(doc(getDb(), "taxInvoices", id));
}
