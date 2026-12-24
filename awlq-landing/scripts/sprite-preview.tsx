import { createRoot } from "react-dom/client";
import { NimboSprite } from "../src/story/NimboSprite";
import { Sprite } from "../src/components/Sprite";

const poses = location.search.includes("nimbo=d3")
  ? (["idle-blink", "read", "type", "jump"] as const)
  : (["idle-blink", "jump", "attack", "cheer"] as const);
const root = document.createElement("div");
root.id = "sprite-preview";
root.style.cssText = "background:#202030;color:white;padding:16px;min-width:800px";
document.body.replaceChildren(root);
createRoot(root).render(
  <>
    <style>{".check-loop { width: 256px; }"}</style>
    <div id="sprite-loop" style={{ width: 256, height: 256, background: "#202030" }}>
      <Sprite
        name="nimbo/idle-blink"
        width={128}
        columns={6}
        duration={2400}
        className="check-loop"
        eager
      />
    </div>
    <div
      id="anchor-matrix"
      style={{ display: "grid", gridTemplateColumns: "repeat(6,128px)", gap: 0 }}
    >
      {poses.flatMap((pose) =>
        Array.from({ length: 6 }, (_, index) => {
          const level = index + 1;
          return (
            <figure key={`${pose}-${level}`}>
              <NimboSprite pose={pose} level={level} frame={3} still eager />
              <figcaption>
                {pose} · {level}
              </figcaption>
            </figure>
          );
        }),
      )}
    </div>
  </>,
);
