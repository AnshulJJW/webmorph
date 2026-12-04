import { useEffect, useState } from 'react';
import { readStore, writeStore } from '../utils/storage';

/**
 * useState, but the value is also kept in localStorage.
 *
 * - The initial value is read from storage once, lazily (the function form of
 *   useState means we do not touch localStorage on every render).
 * - A useEffect writes the value back whenever it changes.
 *
 * Every remembered thing in WebMorph - pins, hidden widgets, click history,
 * accessibility mode, checklist ticks, layout feedback - uses this one hook.
 */
export default function usePersistentState(key, initialValue) {
  const [value, setValue] = useState(() => readStore(key, initialValue));

  useEffect(() => {
    writeStore(key, value);
  }, [key, value]);

  return [value, setValue];
}
