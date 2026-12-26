// Where to send the shopper after a sign-in link (or Google) finishes.
// localStorage (not sessionStorage) because the email link opens in a new tab.
export type SignInDestination = "/" | "/checkout";

const KEY = "godde…tion";
const MAX_AGE_MS = 15 * 60 * 1000;

export function rememberAfterSignin(path: SignInDestination) {
  try {
    localStorage.setItem(KEY, JSON.stringify({ path, at: Date.now() }));
  } catch {
    /* storage unavailable — the shopper just lands where the link points */
  }
}

function read(): SignInDestination | null {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return null;
    const saved = JSON.parse(raw) as { path: SignInDestination; at: number };
    if (typeof saved?.at !== "number" || Date.now() - saved.at > MAX_AGE_MS) return null;
    return saved.path ?? null;
  } catch {
    return null;
  }
}

/** Look without clearing, so two listeners can't both miss the value. */
export function peekAfterSignin(): SignInDestination | null {
  return read();
}

/** Read once and clear. */
export function takeAfterSignin(): SignInDestination | null {
  const value = read();
  if (value) {
    try {
      localStorage.removeItem(KEY);
    } catch {
      /* ignore */
    }
  }
  return value;
}
