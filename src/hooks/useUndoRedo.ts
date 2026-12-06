import { useCallback, useEffect, useRef, useState } from 'react';

interface HistoryState<T> {
  past: T[];
  present: T;
  future: T[];
}

export interface UseUndoRedoResult<T> {
  present: T;
  setState: (updater: T | ((prev: T) => T)) => void;
  setStateDebounced: (updater: (prev: T) => T, delayMs?: number) => void;
  resetState: (nextPresent: T) => void;
  undo: () => T | null;
  redo: () => T | null;
  canUndo: boolean;
  canRedo: boolean;
}

export function useUndoRedo<T>(
  initialValue: T | (() => T),
  maxSteps = 80
): UseUndoRedoResult<T> {
  const [history, setHistory] = useState<HistoryState<T>>(() => ({
    past: [],
    present: typeof initialValue === 'function' ? (initialValue as () => T)() : initialValue,
    future: [],
  }));

  const historyRef = useRef<HistoryState<T>>(history);
  historyRef.current = history;

  const typingBaseRef = useRef<T | null>(null);
  const typingTimerRef = useRef<number | null>(null);

  const clearTypingTimer = useCallback(() => {
    if (typingTimerRef.current !== null) {
      window.clearTimeout(typingTimerRef.current);
      typingTimerRef.current = null;
    }
  }, []);

  useEffect(() => () => clearTypingTimer(), [clearTypingTimer]);

  const setState = useCallback(
    (updater: T | ((prev: T) => T)) => {
      clearTypingTimer();
      const pendingBase = typingBaseRef.current;
      typingBaseRef.current = null;
      setHistory((prev) => {
        const nextVal =
          typeof updater === 'function' ? (updater as (prev: T) => T)(prev.present) : updater;
        if (nextVal === prev.present) return prev;
        const baseSnap = pendingBase !== null ? pendingBase : prev.present;
        return {
          past: [...prev.past, baseSnap].slice(-maxSteps),
          present: nextVal,
          future: [],
        };
      });
    },
    [clearTypingTimer, maxSteps]
  );

  const setStateDebounced = useCallback(
    (updater: (prev: T) => T, delayMs = 420) => {
      if (typingBaseRef.current === null) {
        typingBaseRef.current = historyRef.current.present;
      }
      setHistory((prev) => {
        const nextVal = updater(prev.present);
        if (nextVal === prev.present) return prev;
        return {
          ...prev,
          present: nextVal,
          future: [],
        };
      });
      clearTypingTimer();
      typingTimerRef.current = window.setTimeout(() => {
        typingTimerRef.current = null;
        const base = typingBaseRef.current;
        if (base === null) return;
        typingBaseRef.current = null;
        setHistory((prev) => ({
          ...prev,
          past: [...prev.past, base].slice(-maxSteps),
        }));
      }, delayMs);
    },
    [clearTypingTimer, maxSteps]
  );

  const resetState = useCallback(
    (nextPresent: T) => {
      clearTypingTimer();
      typingBaseRef.current = null;
      setHistory({
        past: [],
        present: nextPresent,
        future: [],
      });
    },
    [clearTypingTimer]
  );

  const undo = useCallback((): T | null => {
    clearTypingTimer();
    const cur = historyRef.current;
    const baseTyping = typingBaseRef.current;
    if (baseTyping === null && cur.past.length === 0) return null;

    const target = baseTyping !== null ? baseTyping : cur.past[cur.past.length - 1];
    typingBaseRef.current = null;

    setHistory((prev) => {
      if (baseTyping !== null) {
        return {
          past: prev.past,
          present: baseTyping,
          future: [prev.present, ...prev.future].slice(0, maxSteps),
        };
      }
      if (prev.past.length === 0) return prev;
      const previous = prev.past[prev.past.length - 1];
      return {
        past: prev.past.slice(0, -1),
        present: previous,
        future: [prev.present, ...prev.future].slice(0, maxSteps),
      };
    });

    return target;
  }, [clearTypingTimer, maxSteps]);

  const redo = useCallback((): T | null => {
    clearTypingTimer();
    typingBaseRef.current = null;
    const cur = historyRef.current;
    if (cur.future.length === 0) return null;

    const target = cur.future[0];
    setHistory((prev) => {
      if (prev.future.length === 0) return prev;
      const next = prev.future[0];
      return {
        past: [...prev.past, prev.present].slice(-maxSteps),
        present: next,
        future: prev.future.slice(1),
      };
    });

    return target;
  }, [clearTypingTimer, maxSteps]);

  return {
    present: history.present,
    setState,
    setStateDebounced,
    resetState,
    undo,
    redo,
    canUndo: history.past.length > 0 || typingBaseRef.current !== null,
    canRedo: history.future.length > 0,
  };
}
