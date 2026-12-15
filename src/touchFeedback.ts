import type { PointerEvent } from "react";

export const touchFeedback = {
  onPointerDown(event: PointerEvent<HTMLElement>) {
    if (event.pointerType === "touch")
      event.currentTarget.dataset.pressed = "true";
  },
  onPointerUp(event: PointerEvent<HTMLElement>) {
    delete event.currentTarget.dataset.pressed;
  },
  onPointerCancel(event: PointerEvent<HTMLElement>) {
    delete event.currentTarget.dataset.pressed;
  },
  onPointerLeave(event: PointerEvent<HTMLElement>) {
    delete event.currentTarget.dataset.pressed;
  },
};
