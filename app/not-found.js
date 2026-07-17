export default function NotFound() {
  return (
    <main
      style={{
        minHeight: "100dvh",
        display: "grid",
        placeItems: "center",
        background: "#a889e8",
        fontFamily:
          '-apple-system, BlinkMacSystemFont, "SF Pro Display", "Helvetica Neue", Arial, sans-serif',
        padding: 24
      }}
    >
      <div
        style={{
          background: "#f7f3ea",
          border: "4px solid #101010",
          borderRadius: 28,
          boxShadow: "10px 10px 0 #101010",
          padding: "32px 28px",
          textAlign: "center",
          maxWidth: 420
        }}
      >
        <h1 style={{ margin: "0 0 8px", fontWeight: 900, letterSpacing: "-0.04em" }}>
          SECTOR NOT FOUND
        </h1>
        <p style={{ margin: "0 0 18px", fontWeight: 600 }}>
          This route is outside the vault. Return to the heist.
        </p>
        <a
          href="/"
          style={{
            display: "inline-block",
            padding: "12px 18px",
            background: "#c8f27c",
            border: "3px solid #101010",
            borderRadius: 14,
            boxShadow: "4px 4px 0 #101010",
            fontWeight: 800,
            textDecoration: "none",
            color: "#101010"
          }}
        >
          Back to NEON HEIST
        </a>
      </div>
    </main>
  );
}
