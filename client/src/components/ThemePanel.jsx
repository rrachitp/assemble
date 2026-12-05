import { useRef, useState } from "react";
import { Sun, Moon, Monitor, Check, Plus, Image as ImageIcon, RotateCcw } from "lucide-react";
import { useTheme } from "../theme/ThemeContext";
import { PRESETS } from "../theme/colors";
import { Segmented } from "./ui";
import { seedFromImageFile } from "../theme/colors";

const MODES = [
  { value: "light", label: "Light", icon: Sun },
  { value: "dark", label: "Dark", icon: Moon },
  { value: "system", label: "Auto", icon: Monitor },
];
const STYLE_OPTS = [
  { value: "tonal", label: "Tonal" },
  { value: "vibrant", label: "Vibrant" },
  { value: "neutral", label: "Muted" },
];

export default function ThemePanel() {
  const t = useTheme();
  const fileRef = useRef();
  const [imgError, setImgError] = useState("");
  const isPreset = PRESETS.some((p) => p.hex.toLowerCase() === t.seed.toLowerCase());

  const onImage = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    try { setImgError(""); t.setSeed(await seedFromImageFile(file)); }
    catch (err) { setImgError(err.message); }
  };

  return (
    <div className="theme-panel">
      <h4>Mode</h4>
      <Segmented block options={MODES} value={t.mode} onChange={t.setMode} />

      <h4>Colour</h4>
      <div className="swatches">
        {PRESETS.map((p) => {
          const on = p.hex.toLowerCase() === t.seed.toLowerCase();
          return (
            <button key={p.hex} className={"swatch" + (on ? " on" : "")} style={{ background: p.hex }}
              title={p.name} aria-label={p.name + " theme"} onClick={() => t.setSeed(p.hex)}>
              {on && <Check />}
            </button>
          );
        })}
        <label className={"swatch swatch-custom" + (!isPreset ? " on" : "")} title="Custom colour"
          style={!isPreset ? { background: t.seed, color: "#fff" } : undefined}>
          {!isPreset ? <Check /> : <Plus />}
          <input type="color" value={t.seed} onChange={(e) => t.setSeed(e.target.value)} aria-label="Custom colour" />
        </label>
      </div>

      <button className="btn tonal small block" style={{ marginTop: 12 }} onClick={() => fileRef.current.click()}>
        <ImageIcon /> Pick colour from an image
      </button>
      <input ref={fileRef} type="file" accept="image/*" hidden onChange={onImage} />
      {imgError && <div className="error">{imgError}</div>}

      <h4>Palette style</h4>
      <Segmented block options={STYLE_OPTS} value={t.style} onChange={t.setStyle} />

      <div className="palette-preview" aria-hidden="true">
        <span style={{ background: "var(--primary)" }} />
        <span style={{ background: "var(--primary-container)" }} />
        <span style={{ background: "var(--secondary-container)" }} />
        <span style={{ background: "var(--tertiary-container)" }} />
        <span style={{ background: "var(--surface-container-highest)" }} />
      </div>

      <button className="btn text small" style={{ marginTop: 10, marginLeft: -10 }} onClick={t.reset}>
        <RotateCcw /> Reset to default
      </button>
    </div>
  );
}
