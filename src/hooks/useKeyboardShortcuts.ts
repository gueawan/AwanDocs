import { useEffect, useRef } from 'react';

export interface KeyboardShortcutsConfig {
  enabled: boolean;
  isEditorFocused: () => boolean;
  onSave: () => void;
  onPrint: () => void;
  onOpenFind: () => void;
  onOpenReplace: () => void;
  onOpenGoTo: () => void;
  onUndo: () => void;
  onRedo: () => void;
  onPastePlainText: () => void;
  onExecCommand: (cmd: string, value?: string) => void;
  onStepFontSize: (dir: 'up' | 'down') => void;
  onOpenHyperlink: () => void;
  onFocusQuickSearch: () => void;
  onEscape: () => void;
}

/**
 * Global Microsoft Word Desktop keyboard shortcuts handler.
 * Calls e.preventDefault() so browser defaults (Save Page, Print, Find, Go To, etc.) do not hijack editor actions.
 */
export function useKeyboardShortcuts(config: KeyboardShortcutsConfig) {
  const latestRef = useRef(config);
  latestRef.current = config;

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const cfg = latestRef.current;
      if (!cfg.enabled) return;

      const targetEl = e.target as HTMLElement | null;
      const isFormInput =
        Boolean(targetEl) &&
        (targetEl!.tagName === 'INPUT' ||
          targetEl!.tagName === 'TEXTAREA' ||
          targetEl!.tagName === 'SELECT') &&
        !targetEl!.isContentEditable;
      const isMod = e.ctrlKey || e.metaKey;
      const lower = e.key.toLowerCase();

      // Alt+Q: Quick Command Search (Tell Me)
      if (e.altKey && !isMod && lower === 'q') {
        e.preventDefault();
        cfg.onFocusQuickSearch();
        return;
      }

      if (e.key === 'Escape') {
        cfg.onEscape();
        return;
      }

      if (!isMod || e.altKey) return;

      // Always intercept document-level MS Word shortcuts
      if (lower === 's' && !e.shiftKey) {
        e.preventDefault();
        cfg.onSave();
        return;
      }
      if (lower === 'p' && !e.shiftKey) {
        e.preventDefault();
        cfg.onPrint();
        return;
      }
      if (lower === 'f' && !e.shiftKey) {
        e.preventDefault();
        cfg.onOpenFind();
        return;
      }
      if (lower === 'h' && !e.shiftKey) {
        e.preventDefault();
        cfg.onOpenReplace();
        return;
      }
      if (lower === 'g' && !e.shiftKey) {
        e.preventDefault();
        cfg.onOpenGoTo();
        return;
      }
      if (lower === 'k' && !e.shiftKey) {
        e.preventDefault();
        cfg.onOpenHyperlink();
        return;
      }

      // Do not hijack native text input shortcuts inside form inputs/modals
      if (isFormInput) return;

      if (lower === 'z' && !e.shiftKey) {
        e.preventDefault();
        cfg.onUndo();
        return;
      }
      if (lower === 'y' || (lower === 'z' && e.shiftKey)) {
        e.preventDefault();
        cfg.onRedo();
        return;
      }
      if (lower === 'v' && e.shiftKey) {
        e.preventDefault();
        cfg.onPastePlainText();
        return;
      }

      // Formatting & paragraph shortcuts when cursor is inside the A4 paper editor
      if (!cfg.isEditorFocused()) return;

      if (lower === 'b' && !e.shiftKey) {
        e.preventDefault();
        cfg.onExecCommand('bold');
        return;
      }
      if (lower === 'i' && !e.shiftKey) {
        e.preventDefault();
        cfg.onExecCommand('italic');
        return;
      }
      if (lower === 'u' && !e.shiftKey) {
        e.preventDefault();
        cfg.onExecCommand('underline');
        return;
      }
      if (lower === 'l' && !e.shiftKey) {
        e.preventDefault();
        cfg.onExecCommand('justifyLeft');
        return;
      }
      if (lower === 'e' && !e.shiftKey) {
        e.preventDefault();
        cfg.onExecCommand('justifyCenter');
        return;
      }
      if (lower === 'r' && !e.shiftKey) {
        e.preventDefault();
        cfg.onExecCommand('justifyRight');
        return;
      }
      if (lower === 'j' && !e.shiftKey) {
        e.preventDefault();
        cfg.onExecCommand('justifyFull');
        return;
      }
      if (e.key === '[' && !e.shiftKey) {
        e.preventDefault();
        cfg.onStepFontSize('down');
        return;
      }
      if (e.key === ']' && !e.shiftKey) {
        e.preventDefault();
        cfg.onStepFontSize('up');
        return;
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);
}
