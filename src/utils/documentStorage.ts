import { AwanDocument, TemplateKind } from '../types/document';
import {
  computeDocumentStats,
  loadDocumentFromStorage,
  saveDocumentToStorage,
} from './documentLogic';

const DB_NAME = 'awandocs_db';
const DB_VERSION = 1;
const STORE_NAME = 'documents';
const ACTIVE_ID_KEY = 'awandocs_active_doc_id_v2';

export interface StoredDocumentSummary {
  id: string;
  title: string;
  templateKind: TemplateKind;
  updatedAt: string;
  sectionCount: number;
  wordCount: number;
}

function summarizeDoc(doc: AwanDocument): StoredDocumentSummary {
  const stats = computeDocumentStats(doc);
  return {
    id: doc.id,
    title: doc.metadata.projectTitle || doc.metadata.documentTitle || 'Dokumen Tanpa Judul',
    templateKind: doc.templateKind,
    updatedAt: doc.updatedAt || new Date().toISOString(),
    sectionCount: doc.sections.length,
    wordCount: stats.words,
  };
}

function hasIndexedDb(): boolean {
  return typeof window !== 'undefined' && typeof window.indexedDB !== 'undefined';
}

function openDocumentsDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (!hasIndexedDb()) {
      reject(new Error('IndexedDB tidak tersedia pada lingkungan ini.'));
      return;
    }
    const req = window.indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        const store = db.createObjectStore(STORE_NAME, { keyPath: 'id' });
        store.createIndex('updatedAt', 'updatedAt', { unique: false });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error || new Error('Gagal membuka IndexedDB.'));
  });
}

export function getActiveDocumentId(): string | null {
  try {
    return typeof window !== 'undefined' ? window.localStorage.getItem(ACTIVE_ID_KEY) : null;
  } catch {
    return null;
  }
}

export function setActiveDocumentId(id: string): void {
  try {
    if (typeof window !== 'undefined') {
      window.localStorage.setItem(ACTIVE_ID_KEY, id);
    }
  } catch {
    // Ignore private-mode storage errors
  }
}

export async function saveDocumentToIndexedDB(doc: AwanDocument): Promise<void> {
  setActiveDocumentId(doc.id);
  // Best-effort lightweight mirror to localStorage for instant first-paint hydration; silently skip if >5MB quota.
  try {
    if (typeof window !== 'undefined') {
      saveDocumentToStorage(window.localStorage, doc);
    }
  } catch {
    // Large documents with embedded images are stored safely in IndexedDB.
  }

  if (!hasIndexedDb()) return;
  const db = await openDocumentsDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    tx.objectStore(STORE_NAME).put(doc);
    tx.oncomplete = () => {
      db.close();
      resolve();
    };
    tx.onerror = () => {
      db.close();
      reject(tx.error || new Error('Gagal menyimpan dokumen ke IndexedDB.'));
    };
  });
}

export async function loadDocumentFromIndexedDB(id: string): Promise<AwanDocument | null> {
  if (!hasIndexedDb()) return null;
  const db = await openDocumentsDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readonly');
    const req = tx.objectStore(STORE_NAME).get(id);
    req.onsuccess = () => {
      db.close();
      resolve((req.result as AwanDocument | undefined) || null);
    };
    req.onerror = () => {
      db.close();
      reject(req.error || new Error('Gagal memuat dokumen dari IndexedDB.'));
    };
  });
}

export async function getAllDocumentsFromIndexedDB(): Promise<AwanDocument[]> {
  if (!hasIndexedDb()) return [];
  const db = await openDocumentsDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readonly');
    const req = tx.objectStore(STORE_NAME).getAll();
    req.onsuccess = () => {
      db.close();
      const items = ((req.result as AwanDocument[]) || []).sort(
        (a, b) => new Date(b.updatedAt || 0).getTime() - new Date(a.updatedAt || 0).getTime()
      );
      resolve(items);
    };
    req.onerror = () => {
      db.close();
      reject(req.error || new Error('Gagal membaca daftar dokumen dari IndexedDB.'));
    };
  });
}

export async function listStoredDocuments(): Promise<StoredDocumentSummary[]> {
  const docs = await getAllDocumentsFromIndexedDB();
  return docs.map(summarizeDoc);
}

export async function deleteStoredDocument(id: string): Promise<void> {
  if (!hasIndexedDb()) return;
  const db = await openDocumentsDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    tx.objectStore(STORE_NAME).delete(id);
    tx.oncomplete = () => {
      db.close();
      resolve();
    };
    tx.onerror = () => {
      db.close();
      reject(tx.error || new Error('Gagal menghapus dokumen dari IndexedDB.'));
    };
  });
}

export async function duplicateStoredDocument(id: string): Promise<AwanDocument | null> {
  const orig = await loadDocumentFromIndexedDB(id);
  if (!orig) return null;
  const nowIso = new Date().toISOString();
  const baseTitle = orig.metadata.projectTitle || orig.metadata.documentTitle || 'Dokumen';
  const copyTitle = baseTitle.endsWith('(Salinan)') ? `${baseTitle} 2` : `${baseTitle} (Salinan)`;
  const cloned: AwanDocument = {
    ...structuredClone(orig),
    id: `doc-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    updatedAt: nowIso,
    metadata: {
      ...orig.metadata,
      projectTitle: copyTitle,
      documentTitle: copyTitle,
    },
  };
  await saveDocumentToIndexedDB(cloned);
  return cloned;
}

export async function renameStoredDocument(id: string, newTitle: string): Promise<AwanDocument | null> {
  const trimmed = newTitle.trim();
  if (!trimmed) return null;
  const orig = await loadDocumentFromIndexedDB(id);
  if (!orig) return null;
  const updated: AwanDocument = {
    ...orig,
    updatedAt: new Date().toISOString(),
    metadata: {
      ...orig.metadata,
      projectTitle: trimmed,
      documentTitle: trimmed,
    },
  };
  await saveDocumentToIndexedDB(updated);
  return updated;
}

/**
 * Initializes IndexedDB storage, migrating any legacy localStorage document on first run,
 * and returns the active document along with the list of all saved documents.
 */
export async function initDocumentStorage(
  fallbackDoc: AwanDocument
): Promise<{ activeDoc: AwanDocument; summaries: StoredDocumentSummary[]; migrated: boolean }> {
  if (!hasIndexedDb()) {
    return {
      activeDoc: fallbackDoc,
      summaries: [summarizeDoc(fallbackDoc)],
      migrated: false,
    };
  }

  let docs = await getAllDocumentsFromIndexedDB();
  let migrated = false;

  if (docs.length === 0) {
    const legacyDoc =
      typeof window !== 'undefined' ? loadDocumentFromStorage(window.localStorage) : null;
    const seedDoc = legacyDoc || fallbackDoc;
    migrated = Boolean(legacyDoc);
    await saveDocumentToIndexedDB(seedDoc);
    docs = [seedDoc];
  }

  const preferredId = getActiveDocumentId();
  const activeDoc =
    (preferredId ? docs.find((d) => d.id === preferredId) : undefined) || docs[0] || fallbackDoc;
  setActiveDocumentId(activeDoc.id);

  return {
    activeDoc,
    summaries: docs.map(summarizeDoc),
    migrated,
  };
}

const PINNED_DOCS_KEY = 'awandocs_pinned_doc_ids_v1';

export function getPinnedDocumentIds(): string[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(PINNED_DOCS_KEY);
    const parsed = raw ? (JSON.parse(raw) as unknown) : [];
    return Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === 'string') : [];
  } catch {
    return [];
  }
}

export function togglePinDocumentId(id: string): string[] {
  const current = getPinnedDocumentIds();
  const next = current.includes(id) ? current.filter((x) => x !== id) : [id, ...current];
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(PINNED_DOCS_KEY, JSON.stringify(next));
    } catch {
      // ignore
    }
  }
  return next;
}

export async function estimateStorageUsage(): Promise<{
  docCount: number;
  usedBytes: number;
  quotaBytes: number | null;
}> {
  const docs = await getAllDocumentsFromIndexedDB();
  const serializedBytes = docs.reduce((sum, d) => {
    try {
      return sum + new Blob([JSON.stringify(d)]).size;
    } catch {
      return sum;
    }
  }, 0);
  let quotaBytes: number | null = null;
  try {
    if (typeof navigator !== 'undefined' && navigator.storage?.estimate) {
      const est = await navigator.storage.estimate();
      if (typeof est.quota === 'number') quotaBytes = est.quota;
    }
  } catch {
    // ignore
  }
  return {
    docCount: docs.length,
    usedBytes: serializedBytes,
    quotaBytes,
  };
}

export async function clearAllLocalDocumentData(): Promise<void> {
  if (hasIndexedDb()) {
    const db = await openDocumentsDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).clear();
      tx.oncomplete = () => {
        db.close();
        resolve();
      };
      tx.onerror = () => {
        db.close();
        reject(tx.error || new Error('Gagal menghapus IndexedDB.'));
      };
    });
  }
  if (typeof window !== 'undefined') {
    const keysToRemove: string[] = [];
    for (let i = 0; i < window.localStorage.length; i++) {
      const k = window.localStorage.key(i);
      if (k && k.startsWith('awandocs_')) keysToRemove.push(k);
    }
    keysToRemove.forEach((k) => window.localStorage.removeItem(k));
  }
}
