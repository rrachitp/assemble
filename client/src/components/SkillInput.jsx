import { useEffect, useState } from "react";
import { X } from "lucide-react";
import api from "../api";

let cache = null; // skills list is fetched once per page load

// Tag-style skill picker. Type and press Enter or comma; existing spellings are suggested.
export default function SkillInput({ value, onChange, placeholder = "Type a skill and press Enter" }) {
  const [text, setText] = useState("");
  const [all, setAll] = useState(cache || []);

  useEffect(() => {
    if (!cache) api.get("/users/skills").then((r) => { cache = r.data; setAll(r.data); }).catch(() => {});
  }, []);

  const has = (s) => value.some((v) => v.toLowerCase() === s.toLowerCase());
  const add = (s) => {
    const skill = s.trim().replace(/,$/, "");
    if (skill && !has(skill)) onChange([...value, skill]);
    setText("");
  };
  const remove = (s) => onChange(value.filter((v) => v !== s));

  const q = text.trim().toLowerCase();
  const suggestions = all.filter((s) => !has(s) && (!q || s.toLowerCase().includes(q))).slice(0, 8);

  return (
    <div>
      <div className="tag-input">
        {value.map((s) => (
          <span key={s} className="badge outline">
            {s}
            <button type="button" aria-label={"Remove " + s} onClick={() => remove(s)}><X /></button>
          </span>
        ))}
        <input
          value={text}
          placeholder={value.length ? "" : placeholder}
          onChange={(e) => (e.target.value.endsWith(",") ? add(e.target.value) : setText(e.target.value))}
          onKeyDown={(e) => {
            if (e.key === "Enter") { e.preventDefault(); add(text); }
            if (e.key === "Backspace" && !text && value.length) remove(value[value.length - 1]);
          }}
          onBlur={() => text && add(text)}
        />
      </div>
      {suggestions.length > 0 && (
        <div className="suggestions">
          <span className="muted">Suggestions:</span>
          {suggestions.map((s) => <button type="button" key={s} className="chip small" onMouseDown={(e) => e.preventDefault()} onClick={() => add(s)}>+ {s}</button>)}
        </div>
      )}
    </div>
  );
}
