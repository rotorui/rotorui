const GAP = 4;
const EDGE = 8;
const ENOUGH = 200;

export interface Placement {
  /** Next to the anchor, towards the end of the line, instead of below it. */
  beside?: boolean;
  /** Line up with the end of the anchor instead of its start. */
  end?: boolean;
  /** At least as wide as the anchor, and at most this high. */
  fill?: number;
  /** The part that scrolls, if it is not the panel itself. */
  scroller?: HTMLElement;
}

/** Whether an event comes from scrolling inside the panel itself. */
const isInside = (panel: HTMLElement, event: Event): boolean => event.target instanceof Node && event.target !== document && panel.contains(event.target);

/** Puts an open panel next to its anchor, inside the screen, following the panel's own direction. */
export function place(panel: HTMLElement, anchor: HTMLElement, { beside, end, fill, scroller = panel }: Placement): void {
  const button = anchor.getBoundingClientRect();
  Object.assign(panel.style, { position: 'fixed', inset: 'auto', margin: '0', left: '0px', top: '0px' });
  if (fill) panel.style.minWidth = `${button.width}px`;

  const pageWidth = document.documentElement.clientWidth;
  // The part of the screen that the on-screen keyboard leaves free.
  const pageTop = window.visualViewport?.offsetTop ?? 0;
  const pageBottom = Math.min(document.documentElement.clientHeight, pageTop + (window.visualViewport?.height ?? Infinity));
  const { width } = panel.getBoundingClientRect();
  const fullHeight = panel.offsetHeight - scroller.clientHeight + scroller.scrollHeight;
  const height = Math.min(fullHeight, fill ?? Infinity);
  const rtl = getComputedStyle(panel).direction === 'rtl';
  let left: number, top: number, room: number;

  if (beside) {
    const roomLeft = button.left - EDGE;
    const roomRight = pageWidth - EDGE - button.right;
    let toRight = !rtl;
    if (width > (toRight ? roomRight : roomLeft)) toRight = roomRight > roomLeft;
    left = toRight ? button.right : button.left - width;
    room = pageBottom - pageTop - 2 * EDGE;
    top = Math.max(pageTop + EDGE, Math.min(button.top - GAP, pageBottom - EDGE - height));
  } else {
    const below = pageBottom - EDGE - button.bottom - GAP;
    const above = button.top - GAP - EDGE - pageTop;
    // A list that is being searched changes height, so its side depends only on the room.
    const up = (fill ? below < Math.min(fill, ENOUGH) : height > below) && above > below;
    room = Math.max(up ? above : below, 0);
    top = up ? button.top - GAP - Math.min(height, room) : button.bottom + GAP;
    left = !!end !== rtl ? button.right - width : button.left;
  }
  left = Math.max(EDGE, Math.min(left, pageWidth - EDGE - width));
  const limit = Math.min(room, fill ?? Infinity);
  const around = panel.offsetHeight - scroller.offsetHeight;
  Object.assign(panel.style, { left: `${left}px`, top: `${top}px` });
  Object.assign(scroller.style, { maxHeight: `${Math.max(limit - around, 0)}px`, overflowY: fullHeight > limit ? 'auto' : 'hidden' });
}

/** Calls `update` whenever the page moves under an open panel. Returns a function that stops it. */
export function followPage(panel: HTMLElement, update: () => void): () => void {
  const stop = new AbortController();
  const { signal } = stop;
  const moved = (event: Event): void => {
    if (!isInside(panel, event)) update();
  };
  window.addEventListener('scroll', moved, { capture: true, passive: true, signal });
  window.addEventListener('resize', moved, { signal });
  window.visualViewport?.addEventListener('resize', moved, { signal });
  window.visualViewport?.addEventListener('scroll', moved, { signal });
  return () => stop.abort();
}
