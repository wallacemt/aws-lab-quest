const icons = [
  "questions",
  "mock-exams",
  "players",
  "certifications",
  "xp",
  "streak",
  "flashcards",
  "mentor",
  "library",
  "arena",
  "ranking",
  "achievements",
  "level",
  "lightning",
  "chest",
  "portal",
] as const;

const poses = [
  "idle",
  "blink",
  "walk1",
  "walk2",
  "point",
  "cheer",
  "read",
  "think",
  "sleep",
  "surprise",
  "wave",
  "trophy",
] as const;

export type IconName = (typeof icons)[number];
type Pose = (typeof poses)[number];
type SpriteProps = { size: number; label?: string };

function Cell({
  size,
  label,
  columns,
  index,
  sheet,
  motion,
}: SpriteProps & {
  columns: number;
  index: number;
  sheet: string;
  motion?: "walk" | "blink";
}) {
  return (
    <span
      className="act-sprite"
      data-sprite-motion={motion}
      aria-hidden={label === undefined ? true : undefined}
      aria-label={label}
      role={label === undefined ? undefined : "img"}
      style={{
        width: size,
        height: size,
        backgroundImage: `url("/art/v9/sprites/${sheet}.webp")`,
        backgroundSize: `${columns * 100}% 200%`,
        backgroundPosition: `${((index % columns) / (columns - 1)) * 100}% ${Math.floor(index / columns) * 100}%`,
      }}
    />
  );
}

export function Icon({ name, ...props }: SpriteProps & { name: IconName }) {
  return <Cell {...props} columns={8} index={icons.indexOf(name)} sheet="icons-metrics" />;
}

export function Nimbo({
  pose,
  walking,
  blink,
  ...props
}: SpriteProps & {
  pose: Pose;
  walking?: boolean;
  blink?: boolean;
}) {
  return (
    <Cell
      {...props}
      columns={6}
      index={poses.indexOf(walking ? "walk1" : pose)}
      sheet="nimbo-poses"
      motion={walking ? "walk" : blink && pose === "idle" ? "blink" : undefined}
    />
  );
}
