const DAY = 24 * 60 * 60 * 1000;

export const fmtDate = (d) =>
  d ? new Date(d).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" }) : "–";

export const fmtShort = (d) =>
  d ? new Date(d).toLocaleDateString("en-GB", { day: "numeric", month: "short" }) : "–";

export function countdown(deadline) {
  if (!deadline) return { text: "No deadline", tone: "plain" };
  // registration stays open until the end of the deadline day
  const startOf = (d) => { const x = new Date(d); x.setHours(0, 0, 0, 0); return x; };
  const days = Math.round((startOf(deadline) - startOf(Date.now())) / DAY);
  if (days < 0) return { text: "Registration closed", tone: "plain" };
  if (days === 0) return { text: "Closes today", tone: "red" };
  if (days === 1) return { text: "Closes tomorrow", tone: "red" };
  if (days <= 3) return { text: `Closes in ${days} days`, tone: "red" };
  if (days <= 7) return { text: `Closes in ${days} days`, tone: "yellow" };
  return { text: `Closes in ${days} days`, tone: "plain" };
}

export const STATUS_TONE = { upcoming: "green", ongoing: "yellow", completed: "plain" };
export const READY_TONE = { Ready: "green", "Almost Ready": "yellow", "Not Ready": "red" };

export const initials = (name = "") =>
  name.trim().split(/\s+/).slice(0, 2).map((w) => w[0]?.toUpperCase()).join("") || "?";

export function greeting() {
  const h = new Date().getHours();
  return h < 12 ? "Good morning" : h < 17 ? "Good afternoon" : "Good evening";
}

export function profileCompletion(user) {
  const fields = [
    ["College", user.college], ["Course / year", user.courseYear], ["Bio", user.bio], ["Location", user.location],
    ["GitHub", user.github], ["LinkedIn", user.linkedin], ["Skills", user.skills?.length],
    ["Roles", user.roles?.length], ["Domains", user.domains?.length],
  ];
  const missing = fields.filter(([, v]) => !v).map(([k]) => k);
  return { percent: Math.round(((fields.length - missing.length) / fields.length) * 100), missing };
}

export const hostOf = (url) => {
  try { return new URL(url).hostname.replace(/^www\./, ""); } catch { return "website"; }
};

export const isUrl = (s) => /^https?:\/\/[^\s.]+\.\S+$/i.test(s);
