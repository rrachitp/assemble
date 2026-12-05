import { createContext, useContext, useEffect, useLayoutEffect, useMemo, useState } from "react";
import { PRESETS, buildVars, applyVars } from "./colors";

// Saved theme: seed colour, mode (light/dark/system) and palette style
const KEY = "hm-theme";
const DEFAULT = { seed: PRESETS[0].hex, mode: "system", style: "tonal" };

const ThemeContext = createContext();
export const useTheme = () => useContext(ThemeContext);

const systemDark = () => window.matchMedia("(prefers-color-scheme: dark)").matches;

function load() {
  try { return { ...DEFAULT, ...JSON.parse(localStorage.getItem(KEY) || "{}") }; } catch { return DEFAULT; }
}

export function ThemeProvider({ children }) {
  const [theme, setTheme] = useState(load);
  const [osDark, setOsDark] = useState(systemDark);
  // the admin console temporarily replaces the user's colours with its own fixed palette
  const [override, setOverride] = useState(null);

  useEffect(() => {
    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    const on = () => setOsDark(mq.matches);
    mq.addEventListener("change", on);
    return () => mq.removeEventListener("change", on);
  }, []);

  const dark = theme.mode === "dark" || (theme.mode === "system" && osDark);

  useLayoutEffect(() => {
    const root = document.documentElement;
    const src = override || theme;
    applyVars(root, buildVars(src.seed, dark, src.style));
    root.dataset.mode = dark ? "dark" : "light";
    root.style.colorScheme = dark ? "dark" : "light";
    localStorage.setItem(KEY, JSON.stringify(theme));
  }, [theme, dark, override]);

  const value = useMemo(() => ({
    ...theme,
    dark,
    setSeed: (seed) => setTheme((t) => ({ ...t, seed })),
    setMode: (mode) => setTheme((t) => ({ ...t, mode })),
    setStyle: (style) => setTheme((t) => ({ ...t, style })),
    reset: () => setTheme(DEFAULT),
    setOverride,
  }), [theme, dark]);

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}
