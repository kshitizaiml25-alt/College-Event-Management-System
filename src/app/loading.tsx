export default function Loading() {
  return (
    <section style={{ padding: "48px 0", minHeight: "calc(100vh - 72px)" }}>
      <div className="container">
        <div
          style={{
            height: "14px",
            width: "180px",
            borderRadius: "8px",
            background: "var(--surface-alt)",
            marginBottom: "14px",
          }}
        />
        <div
          style={{
            height: "36px",
            width: "min(420px, 85%)",
            borderRadius: "10px",
            background: "var(--surface-alt)",
            marginBottom: "28px",
          }}
        />
        <div className="event-grid">
          {[1, 2, 3].map((n) => (
            <div
              key={n}
              className="glass-card"
              style={{
                height: "340px",
                background: "var(--surface)",
              }}
            />
          ))}
        </div>
      </div>
    </section>
  );
}
