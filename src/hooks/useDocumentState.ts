import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createDocumentFromTemplate } from '../data/templates';
import { useI18n } from '../i18n';
import {
  AwanDocument,
  DocMetadata,
  DocSection,
  PageSetupConfig,
} from '../types/document';
import {
  addSectionToTree,
  calculateSectionProgress,
  computeDocumentStats,
  computePageNumbers,
  extractCaptions,
  generateTocEntries,
  loadDocumentFromStorage,
  removeSectionFromTree,
  reorderSectionInTree,
} from '../utils/documentLogic';
import {
  deleteStoredDocument,
  duplicateStoredDocument,
  initDocumentStorage,
  listStoredDocuments,
  loadDocumentFromIndexedDB,
  renameStoredDocument,
  saveDocumentToIndexedDB,
  setActiveDocumentId,
  StoredDocumentSummary,
} from '../utils/documentStorage';
import { useUndoRedo } from './useUndoRedo';

export const AUTO_OVERRIDE_KINDS: DocSection['kind'][] = [
  'cover',
  'persetujuan',
  'pengesahan',
  'daftar_pustaka',
];

export function useDocumentState() {
  const {
    present: doc,
    setState: setDoc,
    setStateDebounced: setDocDebounced,
    resetState: resetDocHistory,
    undo: undoHistory,
    redo: redoHistory,
    canUndo,
    canRedo,
  } = useUndoRedo<AwanDocument>(() => {
    if (typeof window !== 'undefined') {
      const saved = loadDocumentFromStorage(window.localStorage);
      if (saved) return saved;
    }
    return createDocumentFromTemplate('skripsi');
  }, 80);

  const { t } = useI18n();
  const [activeSectionId, setActiveSectionId] = useState<string>(
    () => doc.sections[0]?.id || 'cover'
  );
  const [isSaving, setIsSaving] = useState<boolean>(false);
  const [lastSavedTime, setLastSavedTime] = useState<string | null>(null);
  const [storedDocuments, setStoredDocuments] = useState<StoredDocumentSummary[]>([]);
  const hydratedFromIdbRef = useRef<boolean>(false);
  const initialDocRef = useRef<AwanDocument>(doc);

  const lastSavedLabel = lastSavedTime
    ? t('save.savedAt', { time: lastSavedTime })
    : t('save.autoSaved');

  const refreshStoredDocuments = useCallback(async () => {
    try {
      const list = await listStoredDocuments();
      setStoredDocuments(list);
    } catch {
      // Ignore storage list failures
    }
  }, []);

  // Hydrate active document & recent list from IndexedDB (auto-migrating legacy localStorage if present)
  useEffect(() => {
    let active = true;
    initDocumentStorage(initialDocRef.current)
      .then(({ activeDoc, summaries }) => {
        if (!active) return;
        hydratedFromIdbRef.current = true;
        setStoredDocuments(summaries);
        if (activeDoc.id !== initialDocRef.current.id || activeDoc.updatedAt !== initialDocRef.current.updatedAt) {
          resetDocHistory(activeDoc);
          setActiveSectionId(activeDoc.sections[0]?.id || 'cover');
        }
      })
      .catch(() => {
        hydratedFromIdbRef.current = true;
      });
    return () => {
      active = false;
    };
  }, [resetDocHistory]);

  // Auto-save to IndexedDB with 500ms debounce so live typing stays 60fps even with large images
  useEffect(() => {
    setIsSaving(true);
    const timer = window.setTimeout(() => {
      saveDocumentToIndexedDB(doc)
        .then(() => refreshStoredDocuments())
        .catch(() => {
          // Best-effort save
        })
        .finally(() => {
          const now = new Date();
          const hh = String(now.getHours()).padStart(2, '0');
          const mm = String(now.getMinutes()).padStart(2, '0');
          setLastSavedTime(`${hh}:${mm}`);
          setIsSaving(false);
        });
    }, 500);
    return () => window.clearTimeout(timer);
  }, [doc, refreshStoredDocuments]);

  // Debounced document snapshot for word-count & progress metrics (60fps typing)
  const [debouncedStatsDoc, setDebouncedStatsDoc] = useState<AwanDocument>(doc);
  useEffect(() => {
    const timer = window.setTimeout(() => setDebouncedStatsDoc(doc), 250);
    return () => window.clearTimeout(timer);
  }, [doc]);

  const pageMap = useMemo(
    () => computePageNumbers(doc.sections, doc.pageSetup.pageNumberingScheme || 'academic'),
    [doc.sections, doc.pageSetup.pageNumberingScheme]
  );
  const tocEntries = useMemo(
    () => generateTocEntries(doc.sections, pageMap),
    [doc.sections, pageMap]
  );
  const { figures, tables } = useMemo(
    () => extractCaptions(doc.sections, pageMap),
    [doc.sections, pageMap]
  );
  const progress = useMemo(
    () => calculateSectionProgress(debouncedStatsDoc),
    [debouncedStatsDoc]
  );
  const docStats = useMemo(
    () => computeDocumentStats(debouncedStatsDoc),
    [debouncedStatsDoc]
  );

  const totalPages = useMemo(() => {
    const frontMax = Math.max(
      1,
      ...Object.values(pageMap)
        .filter((p) => p.region === 'front' || p.region === 'cover')
        .map((p) => p.pageNumber + p.estimatedPages - 1)
    );
    const bodyMax = Math.max(
      0,
      ...Object.values(pageMap)
        .filter((p) => p.region === 'body')
        .map((p) => p.pageNumber + p.estimatedPages - 1)
    );
    return doc.pageSetup.pageNumberingScheme === 'academic'
      ? frontMax + bodyMax
      : Math.max(frontMax, bodyMax);
  }, [pageMap, doc.pageSetup.pageNumberingScheme]);

  const activeSection = useMemo(
    () => doc.sections.find((s) => s.id === activeSectionId) || doc.sections[0],
    [doc.sections, activeSectionId]
  );

  const babList = useMemo(
    () => doc.sections.filter((s) => s.kind === 'bab'),
    [doc.sections]
  );

  const openCommentCount = useMemo(
    () => (doc.comments || []).filter((c) => !c.resolved).length,
    [doc.comments]
  );

  const updateMetadata = useCallback(
    (patch: Partial<DocMetadata>) => {
      setDoc((prev) => ({
        ...prev,
        updatedAt: new Date().toISOString(),
        metadata: { ...prev.metadata, ...patch },
      }));
    },
    [setDoc]
  );

  const updatePageSetup = useCallback(
    (patch: Partial<PageSetupConfig>) => {
      setDoc((prev) => ({
        ...prev,
        updatedAt: new Date().toISOString(),
        pageSetup: {
          ...prev.pageSetup,
          ...patch,
          ...(patch.paperSize !== undefined && patch.customWidthTwips === undefined
            ? { customWidthTwips: undefined, customHeightTwips: undefined }
            : {}),
          margins: patch.margins
            ? { ...prev.pageSetup.margins, ...patch.margins }
            : prev.pageSetup.margins,
        },
        ...(patch.columnSep !== undefined
          ? {
              sections: prev.sections.map((s) =>
                s.pageSetupOverride && (s.pageSetupOverride.columnCount ?? 1) > 1
                  ? {
                      ...s,
                      pageSetupOverride: {
                        ...s.pageSetupOverride,
                        columnSep: patch.columnSep,
                      },
                    }
                  : s
              ),
            }
          : {}),
      }));
    },
    [setDoc]
  );

  const updateSection = useCallback(
    (sectionId: string, patch: Partial<DocSection>) => {
      setDoc((prev) => ({
        ...prev,
        updatedAt: new Date().toISOString(),
        sections: prev.sections.map((s) => (s.id === sectionId ? { ...s, ...patch } : s)),
      }));
    },
    [setDoc]
  );

  const commitSurfaceHtml = useCallback(
    (sectionId: string, html: string, immediate = true) => {
      const applyUpdate = (prev: AwanDocument): AwanDocument => ({
        ...prev,
        updatedAt: new Date().toISOString(),
        sections: prev.sections.map((s) => {
          if (s.id !== sectionId) return s;
          const shouldOverride = AUTO_OVERRIDE_KINDS.includes(s.kind);
          return {
            ...s,
            contentHtml: html,
            ...(shouldOverride ? { manualOverride: true } : {}),
          };
        }),
      });
      if (immediate) setDoc(applyUpdate);
      else setDocDebounced(applyUpdate);
    },
    [setDoc, setDocDebounced]
  );

  const addSection = useCallback(
    (payload: { kind: 'bab' | 'subbab'; title: string; parentId?: string }) => {
      const { sections: nextSections, newSection } = addSectionToTree(doc.sections, payload);
      setDoc((prev) => ({
        ...prev,
        updatedAt: new Date().toISOString(),
        sections: nextSections,
      }));
      setActiveSectionId(newSection.id);
      return newSection;
    },
    [doc.sections, setDoc]
  );

  const reorderSection = useCallback(
    (id: string, dir: 'up' | 'down') => {
      setDoc((prev) => ({
        ...prev,
        updatedAt: new Date().toISOString(),
        sections: reorderSectionInTree(prev.sections, id, dir),
      }));
    },
    [setDoc]
  );

  const deleteSection = useCallback(
    (id: string) => {
      const target = doc.sections.find((s) => s.id === id);
      if (!target) return null;
      const nextSections = removeSectionFromTree(doc.sections, id);
      if (nextSections.length === doc.sections.length) return null;

      setDoc((prev) => ({
        ...prev,
        updatedAt: new Date().toISOString(),
        sections: nextSections,
      }));
      if (activeSectionId === id || target.id === activeSection?.parentId) {
        setActiveSectionId(nextSections[0]?.id || 'cover');
      }
      return target;
    },
    [activeSection?.parentId, activeSectionId, doc.sections, setDoc]
  );

  // Multi-document IndexedDB actions
  const openStoredDocument = useCallback(
    async (id: string): Promise<AwanDocument | null> => {
      const loaded = await loadDocumentFromIndexedDB(id);
      if (!loaded) return null;
      setActiveDocumentId(loaded.id);
      resetDocHistory(loaded);
      setActiveSectionId(loaded.sections[0]?.id || 'cover');
      await refreshStoredDocuments();
      return loaded;
    },
    [refreshStoredDocuments, resetDocHistory]
  );

  const duplicateDocumentById = useCallback(
    async (id: string): Promise<AwanDocument | null> => {
      const copy = await duplicateStoredDocument(id);
      if (copy) {
        await refreshStoredDocuments();
      }
      return copy;
    },
    [refreshStoredDocuments]
  );

  const renameDocumentById = useCallback(
    async (id: string, newTitle: string): Promise<AwanDocument | null> => {
      const updated = await renameStoredDocument(id, newTitle);
      if (updated) {
        if (updated.id === doc.id) {
          setDoc((prev) => ({
            ...prev,
            updatedAt: updated.updatedAt,
            metadata: {
              ...prev.metadata,
              projectTitle: updated.metadata.projectTitle,
              documentTitle: updated.metadata.documentTitle,
            },
          }));
        }
        await refreshStoredDocuments();
      }
      return updated;
    },
    [doc.id, refreshStoredDocuments, setDoc]
  );

  const deleteDocumentById = useCallback(
    async (id: string): Promise<boolean> => {
      await deleteStoredDocument(id);
      const remaining = await listStoredDocuments();
      setStoredDocuments(remaining);
      if (id === doc.id) {
        if (remaining.length > 0) {
          await openStoredDocument(remaining[0].id);
        } else {
          const fresh = createDocumentFromTemplate('kosong');
          await saveDocumentToIndexedDB(fresh);
          resetDocHistory(fresh);
          setActiveSectionId(fresh.sections[0]?.id || 'bab-1');
          await refreshStoredDocuments();
        }
      }
      return true;
    },
    [doc.id, openStoredDocument, refreshStoredDocuments, resetDocHistory]
  );

  return {
    doc,
    setDoc,
    setDocDebounced,
    resetDocHistory,
    undoHistory,
    redoHistory,
    canUndo,
    canRedo,
    activeSectionId,
    setActiveSectionId,
    isSaving,
    lastSavedLabel,
    storedDocuments,
    openStoredDocument,
    duplicateDocumentById,
    renameDocumentById,
    deleteDocumentById,
    pageMap,
    tocEntries,
    figures,
    tables,
    progress,
    docStats,
    totalPages,
    activeSection,
    babList,
    openCommentCount,
    updateMetadata,
    updatePageSetup,
    updateSection,
    commitSurfaceHtml,
    addSection,
    reorderSection,
    deleteSection,
  };
}
