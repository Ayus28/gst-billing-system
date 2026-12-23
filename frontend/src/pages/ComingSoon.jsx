export default function ComingSoon({ title }) {
  return (
    <div className="panel" style={{ textAlign: "center", padding: 60 }}>
      <h2 style={{ margin: 0 }}>{title}</h2>
      <p className="d-muted">This page is coming soon.</p>
    </div>
  );
}