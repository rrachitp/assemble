import { useState } from "react";
import { Star } from "lucide-react";
import api, { errMsg } from "../api";
import { Modal, useToast } from "./Feedback";

export const MIN_RATINGS = 2; // an average from a single rating says too little, so it is hidden

// Props: rating = { avg, count, completed } from the API
export function RatingBadge({ rating, showCompleted }) {
  if (!rating) return null;
  const done = showCompleted && rating.completed > 0 ? ` · ${rating.completed} hackathon${rating.completed > 1 ? "s" : ""}` : "";
  if (rating.count < MIN_RATINGS)
    return <span className="rating new" title="Not enough ratings yet">New{rating.count ? " · 1 rating" : ""}{done}</span>;
  return (
    <span className="rating" title={`${rating.avg} out of 5 from ${rating.count} teammates`}>
      <Star className="star-filled" />{rating.avg.toFixed(1)} <span className="muted">({rating.count}){done}</span>
    </span>
  );
}

export function Stars({ value, size = 16 }) {
  return (
    <span className="stars" aria-label={value + " out of 5"}>
      {[1, 2, 3, 4, 5].map((n) => <Star key={n} width={size} height={size} className={n <= value ? "star-filled" : "star-empty"} />)}
    </span>
  );
}

function StarInput({ value, onChange }) {
  const [hover, setHover] = useState(0);
  const labels = ["", "Poor", "Below average", "Good", "Very good", "Excellent"];
  return (
    <div>
      <div className="star-input" onMouseLeave={() => setHover(0)}>
        {[1, 2, 3, 4, 5].map((n) => (
          <button type="button" key={n} aria-label={n + " stars"} onMouseEnter={() => setHover(n)} onClick={() => onChange(n)}>
            <Star className={n <= (hover || value) ? "star-filled" : "star-empty"} />
          </button>
        ))}
      </div>
      <div className="muted" style={{ minHeight: 18 }}>{labels[hover || value]}</div>
    </div>
  );
}

// Props: team {_id, name}, person {_id, name, role}
export function RateDialog({ team, person, onClose }) {
  const toast = useToast();
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    if (!rating) return setError("Choose 1 to 5 stars");
    setBusy(true);
    try {
      await api.post("/reviews", { teamId: team._id, revieweeId: person._id, rating, comment });
      toast("Thanks! Your rating for " + person.name + " is saved");
      onClose(true);
    } catch (err) { setError(errMsg(err)); }
    finally { setBusy(false); }
  };

  return (
    <Modal open onClose={() => onClose(false)} title={"Rate " + person.name}>
      <form onSubmit={submit}>
        <p className="dialog-body">How was working with {person.name.split(" ")[0]}{person.role ? ` (${person.role})` : ""} in {team.name}? Your name is not shown with the review.</p>
        {error && <div className="alert" style={{ marginTop: 12 }}>{error}</div>}
        <label>Rating</label>
        <StarInput value={rating} onChange={setRating} />
        <label>Review (optional)</label>
        <textarea rows="3" maxLength={300} value={comment} onChange={(e) => setComment(e.target.value)} placeholder="What were they good at? Keep it fair and specific." />
        <div className="field-hint">{comment.length}/300 · You can rate each teammate once per team</div>
        <div className="form-actions">
          <button type="button" className="btn text" onClick={() => onClose(false)}>Cancel</button>
          <button className="btn" disabled={busy}>{busy ? "Saving…" : "Submit rating"}</button>
        </div>
      </form>
    </Modal>
  );
}
