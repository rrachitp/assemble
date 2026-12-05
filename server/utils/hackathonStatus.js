// upcoming / ongoing / completed is worked out from the dates, never stored
exports.getStatus = (h) => {
  const now = new Date();
  if (h.endDate && now > h.endDate) return "completed";
  if (h.startDate && now >= h.startDate) return "ongoing";
  return "upcoming";
};

// Registration stays open until the end of the deadline day (and never after the event ends)
exports.registrationOpen = (h) => {
  if (exports.getStatus(h) === "completed") return false;
  if (!h.deadline) return true;
  const end = new Date(h.deadline);
  end.setHours(23, 59, 59, 999);
  return new Date() <= end;
};
