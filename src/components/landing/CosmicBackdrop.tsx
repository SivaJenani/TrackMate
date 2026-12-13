export default function CosmicBackdrop() {
  return (
    <div aria-hidden="true" className="dashboard-cosmos pointer-events-none absolute">
      <div className="cosmic-art">
        <div className="cosmic-spiral">
          <video autoPlay muted loop playsInline preload="none" tabIndex={-1}>
            <source src="/landing/cosmic-flow.mp4" type="video/mp4" media="(prefers-reduced-motion: no-preference)" />
          </video>
        </div>
      </div>
      {Array.from({ length: 44 }, (_, i) => (
        <i key={i} className="cosmic-particle" style={{
          left: `${(i * 37 + 7) % 101}%`,
          top: `${(i * 53 + 11) % 97}%`,
          width: 1 + i % 3,
          height: 1 + i % 3,
          animationDelay: `-${i * 3}s`,
          animationDuration: `${16 + i % 13}s`,
        }} />
      ))}
    </div>
  );
}
