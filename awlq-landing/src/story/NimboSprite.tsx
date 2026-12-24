import { reducedMotion } from "../smooth-scroll";
import { Sprite } from "../components/art";
import { useArtMetadata } from "../art";
import { anchors } from "./anchors";
import { nimboSheets, type NimboPose } from "./chapters";

const accessories = ["", "", "scarf", "glasses", "cap", "headset", "crown"];
const idle = anchors["nimbo/idle-blink"][0];

function position(sheet: string, frame: number) {
  const [x, top, , scale] = anchors[sheet]?.[frame] ?? idle;
  return [x - idle[0], top - idle[1], scale] as const;
}

export function NimboSprite({
  pose,
  level = 1,
  still = false,
  frame,
  eager = false,
}: {
  pose: NimboPose;
  level?: number;
  still?: boolean;
  frame?: number;
  eager?: boolean;
}) {
  if (reducedMotion()) pose = "idle-blink";
  const [columns, duration, once] = nimboSheets[pose];
  const v4Path = `/art/v4/nimbo/${pose}.png`;
  const metadata = useArtMetadata(v4Path);
  const sheet = metadata ? v4Path : `nimbo/${pose}`;
  return (
    <span className="nimbo-sprite" aria-hidden="true">
      <Sprite
        interruptible
        fluid
        name={sheet}
        width={metadata?.frame_width ?? 128}
        columns={metadata?.columns ?? columns}
        rows={metadata?.rows}
        frame={frame}
        duration={still ? 0 : (metadata?.duration_ms ?? duration)}
        once={metadata ? !metadata.loop : once}
        eager={eager}
        overlay={
          accessories[level]
            ? { name: `nimbo/acc/lv${level}-${accessories[level]}`, position }
            : undefined
        }
      />
    </span>
  );
}
