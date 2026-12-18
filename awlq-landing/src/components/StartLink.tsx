import { useState, type ComponentProps } from "react";
import { Sprite } from "./art";
import { resetTilt, tilt } from "./tilt";

export function StartLink({ children, className = "", ...props }: ComponentProps<"a">) {
  const [hover, setHover] = useState(false);
  const [focus, setFocus] = useState(false);
  const [pressed, setPressed] = useState(false);
  return (
    <a {...props} className={`start-link ${className}`} data-cursor="pointer"
      onPointerEnter={(event) => { setHover(event.pointerType !== "touch"); props.onPointerEnter?.(event); }}
      onPointerLeave={(event) => { resetTilt(event); setHover(false); setPressed(false); props.onPointerLeave?.(event); }}
      onPointerMove={(event) => { tilt(event); props.onPointerMove?.(event); }}
      onPointerDown={(event) => { setPressed(true); props.onPointerDown?.(event); }}
      onPointerUp={(event) => { setPressed(false); props.onPointerUp?.(event); }}
      onPointerCancel={(event) => { setPressed(false); props.onPointerCancel?.(event); }}
      onFocus={(event) => { setFocus(true); props.onFocus?.(event); }}
      onBlur={(event) => { setFocus(false); props.onBlur?.(event); }}>
      <span className="start-face">
        <Sprite name="hero/press-start" width={192} height={64} columns={3} frame={pressed ? 2 : hover || focus ? 1 : 0} eager />
        <span className="start-text">{children}</span><i aria-hidden="true" />
      </span>
    </a>
  );
}
