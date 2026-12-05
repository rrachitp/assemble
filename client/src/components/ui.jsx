import { Check } from "lucide-react";
import { useTheme } from "../theme/ThemeContext";
import { avatarColors } from "../theme/colors";
import { initials } from "../utils";

export function Avatar({ name, size = 36 }) {
  const { dark } = useTheme();
  const c = avatarColors(name, dark);
  return (
    <span className="avatar" style={{ width: size, height: size, fontSize: size * 0.38, ...c }} aria-hidden="true">
      {initials(name)}
    </span>
  );
}

export function Empty({ icon: Icon, title, children, action }) {
  return (
    <div className="empty">
      {Icon && <div className="empty-icon"><Icon /></div>}
      {title && <h3>{title}</h3>}
      {children && <p className="muted">{children}</p>}
      {action}
    </div>
  );
}

export function ChipSelect({ options, value, onChange }) {
  const toggle = (o) => onChange(value.includes(o) ? value.filter((x) => x !== o) : [...value, o]);
  return (
    <div className="chip-select">
      {options.map((o) => {
        const on = value.includes(o);
        return (
          <button type="button" key={o} className={"chip" + (on ? " on" : "")} aria-pressed={on} onClick={() => toggle(o)}>
            {on && <Check />}{o}
          </button>
        );
      })}
    </div>
  );
}

export function Segmented({ options, value, onChange, block }) {
  return (
    <div className={"segmented" + (block ? " block" : "")} role="group">
      {options.map((o) => (
        <button type="button" key={o.value} className={value === o.value ? "on" : ""} aria-pressed={value === o.value} onClick={() => onChange(o.value)}>
          {o.icon && <o.icon />}{o.label}
        </button>
      ))}
    </div>
  );
}

export function ProgressRing({ percent, size = 72, stroke = 7, color = "var(--primary)" }) {
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  return (
    <div className="ring-wrap" style={{ width: size, height: size }}>
      <svg width={size} height={size} style={{ transform: "rotate(-90deg)" }}>
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--surface-container-highest)" strokeWidth={stroke} />
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={color} strokeWidth={stroke}
          strokeDasharray={c} strokeDashoffset={c - (percent / 100) * c} strokeLinecap="round" />
      </svg>
      <span className="ring-label" style={{ fontSize: size * 0.24 }}>{percent}%</span>
    </div>
  );
}

export function LogoMark() {
  return (
    <span className="brand-mark">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
        <circle cx="7" cy="12" r="3.2" />
        <circle cx="17" cy="12" r="3.2" />
        <path d="M10.2 12h3.6" />
      </svg>
    </span>
  );
}
