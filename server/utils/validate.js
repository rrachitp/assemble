// Escape user text before putting it in a RegExp, so "(" or "*" in a search box can't crash the query
exports.escapeRegex = (s) => String(s).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

exports.isUrl = (s) => /^https?:\/\/[^\s.]+\.\S+$/i.test(s);

// Trim, drop empty entries and remove case-insensitive duplicates ("React", "react " -> "React")
exports.cleanList = (list) => {
  const seen = new Set();
  return (list || []).map((s) => String(s).trim()).filter((s) => {
    const key = s.toLowerCase();
    if (!s || seen.has(key)) return false;
    seen.add(key);
    return true;
  });
};
