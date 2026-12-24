const CLOUDS = [
  { art: "a", top: 12, size: 260, time: 150, lag: 40 },
  { art: "b", top: 38, size: 200, time: 190, lag: 130 },
  { art: "c", top: 62, size: 150, time: 170, lag: 80 },
  { art: "a", top: 80, size: 320, time: 210, lag: 175 },
];

/** Céu da cidade atrás das telas. As cores vêm do fundo do body, que segue o tema. */
export function AppSky() {
  return (
    <div className="app-sky" aria-hidden="true">
      <span className="app-stars" />
      {CLOUDS.map(({ art, top, size, time, lag }) => (
        <span
          key={top}
          className="app-cloud"
          data-art={art}
          style={{
            top: `${top}%`,
            width: size,
            animationDuration: `${time}s`,
            animationDelay: `${-lag}s`,
          }}
        />
      ))}
    </div>
  );
}
