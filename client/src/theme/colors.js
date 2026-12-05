// Builds a full Material You palette (light or dark) from one seed colour, like Android does.
import {
  Hct, Blend, TonalPalette, MaterialDynamicColors as M,
  SchemeTonalSpot, SchemeVibrant, SchemeNeutral,
  argbFromHex, hexFromArgb, sourceColorFromImageBytes,
} from "@material/material-color-utilities";

export const PRESETS = [
  { name: "Blue", hex: "#3D6FB6" },
  { name: "Teal", hex: "#00796B" },
  { name: "Green", hex: "#4C7A34" },
  { name: "Amber", hex: "#A66F00" },
  { name: "Rose", hex: "#B4436C" },
  { name: "Purple", hex: "#6F4BB2" },
  { name: "Slate", hex: "#5E6A78" },
];

export const STYLES = { tonal: SchemeTonalSpot, vibrant: SchemeVibrant, neutral: SchemeNeutral };

const ROLES = [
  "primary", "onPrimary", "primaryContainer", "onPrimaryContainer",
  "secondary", "onSecondary", "secondaryContainer", "onSecondaryContainer",
  "tertiary", "onTertiary", "tertiaryContainer", "onTertiaryContainer",
  "error", "onError", "errorContainer", "onErrorContainer",
  "surface", "surfaceDim", "surfaceBright", "onSurface", "onSurfaceVariant",
  "surfaceContainerLowest", "surfaceContainerLow", "surfaceContainer",
  "surfaceContainerHigh", "surfaceContainerHighest",
  "outline", "outlineVariant", "inverseSurface", "inverseOnSurface", "inversePrimary", "scrim",
];

const kebab = (s) => s.replace(/[A-Z]/g, (c) => "-" + c.toLowerCase());

// success/warning colours are shifted slightly towards the seed so they match the theme
function customColor(hex, seedArgb, dark, name) {
  const palette = TonalPalette.fromInt(Blend.harmonize(argbFromHex(hex), seedArgb));
  return {
    [name]: hexFromArgb(palette.tone(dark ? 80 : 40)),
    ["on-" + name]: hexFromArgb(palette.tone(dark ? 20 : 100)),
    [name + "-container"]: hexFromArgb(palette.tone(dark ? 30 : 90)),
    ["on-" + name + "-container"]: hexFromArgb(palette.tone(dark ? 90 : 10)),
  };
}

export function buildVars(seedHex, dark, style = "tonal") {
  const seed = argbFromHex(seedHex);
  const Scheme = STYLES[style] || SchemeTonalSpot;
  const scheme = new Scheme(Hct.fromInt(seed), dark, 0);
  const vars = {};
  ROLES.forEach((r) => (vars[kebab(r)] = hexFromArgb(M[r].getArgb(scheme))));
  Object.assign(vars, customColor("#2E7D32", seed, dark, "success"), customColor("#9A6B00", seed, dark, "warning"));
  return vars;
}

export function applyVars(el, vars) {
  Object.entries(vars).forEach(([k, v]) => el.style.setProperty("--" + k, v));
}

// Picks a theme colour from an image, in the browser (shrunk to 128px first for speed)
export function seedFromImageFile(file) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      const size = 128;
      const scale = Math.min(size / img.width, size / img.height, 1);
      const w = Math.max(1, Math.round(img.width * scale));
      const h = Math.max(1, Math.round(img.height * scale));
      const canvas = document.createElement("canvas");
      canvas.width = w; canvas.height = h;
      const ctx = canvas.getContext("2d");
      ctx.drawImage(img, 0, 0, w, h);
      const bytes = ctx.getImageData(0, 0, w, h).data;
      URL.revokeObjectURL(url);
      resolve(hexFromArgb(sourceColorFromImageBytes(bytes)));
    };
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error("Could not read that image")); };
    img.src = url;
  });
}

export function avatarColors(name = "", dark) {
  let hash = 0;
  for (const ch of name) hash = (hash * 31 + ch.charCodeAt(0)) % 360;
  return {
    background: hexFromArgb(Hct.from(hash, 36, dark ? 30 : 88).toInt()),
    color: hexFromArgb(Hct.from(hash, 40, dark ? 90 : 20).toInt()),
  };
}
