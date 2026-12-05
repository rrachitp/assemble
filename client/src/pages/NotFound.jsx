import { Link } from "react-router-dom";

export default function NotFound() {
  return (
    <div className="notfound">
      <div className="code">404</div>
      <h1 style={{ marginTop: 8 }}>Page not found</h1>
      <p className="muted" style={{ margin: "8px 0 24px" }}>The link may be broken, or the page may have been removed.</p>
      <Link to="/" className="btn tonal">Back to home</Link>
    </div>
  );
}
