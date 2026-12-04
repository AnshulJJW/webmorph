/**
 * A thin, safe wrapper around localStorage.
 *
 * localStorage can throw (private browsing, blocked cookies, full quota) and it
 * only stores strings. Every read and write in the app goes through here so no
 * component has to deal with try/catch or JSON.parse failures.
 */

const PREFIX = 'webmorph.';

/** Read a JSON value. Returns fallback if the key is missing or unreadable. */
export function readStore(key, fallback) {
  try {
    const raw = window.localStorage.getItem(PREFIX + key);
    if (raw === null) return fallback;
    return JSON.parse(raw);
  } catch {
    return fallback;
  }
}

/** Write a JSON value. Returns true if it was saved. */
export function writeStore(key, value) {
  try {
    window.localStorage.setItem(PREFIX + key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

/** The keys the app uses, in one place so they are easy to find and clear. */
export const STORE_KEYS = {
  preferences: 'preferences.v1',
  history: 'history.v1',
  feedback: 'feedback.v1',
  accessibility: 'accessibility.v1',
  checklist: 'checklist.v1',
};
