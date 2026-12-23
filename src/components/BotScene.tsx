// His agent at work, in pixels: the robot from the intro, a shelf of facts, and two desks (the main model and the
// one that takes over). Decorative: every state it acts out is also in the text beside it, so it is hidden from
// screen readers. Drawn here rather than loaded, so there is no image to fetch and no art licence to carry.
type Box = [x: number, y: number, w: number, h: number];
const d = (...boxes: Box[]) => boxes.map(([x, y, w, h]) => `M${x} ${y}h${w}v${h}h-${w}z`).join("");
const FLOOR = 39;

function Desk({ x, id }: { x: number; id: "a" | "b" }) {
  return (
    <g className={`desk desk-${id}`} transform={`translate(${x} 0)`}>
      <path className="ink" d={d([0, 18, 15, 11], [6, 29, 3, 2], [-2, 31, 19, 1], [-1, 32, 1, 7], [15, 32, 1, 7])} />
      <path className="scr" d={d([1, 19, 13, 9])} />
      <path className="ln l1" d={d([3, 21, 7, 1])} /><path className="ln l2" d={d([3, 23, 9, 1])} /><path className="ln l3" d={d([3, 25, 5, 1])} />
      <path className="dead" d={d([5, 21, 1, 1], [9, 21, 1, 1], [6, 22, 1, 1], [8, 22, 1, 1], [7, 23, 1, 1], [6, 24, 1, 1], [8, 24, 1, 1], [5, 25, 1, 1], [9, 25, 1, 1])} />
    </g>
  );
}

/** The robot itself, 13 wide and 19 tall, with everything it can hold; the scene's state decides what shows. */
function Robot() {
  return (
    <g className="hop">
      <path className="ink legs1" d={d([4, 17, 2, 2], [7, 17, 2, 2])} />
      <path className="ink legs2" d={d([3, 17, 2, 2], [8, 17, 2, 1])} />
      <path className="ink" d={d([3, 12, 7, 5], [6, 1, 1, 1], [1, 2, 11, 9], [0, 5, 1, 3], [12, 5, 1, 3], [5, 11, 3, 1])} />
      <path className="face" d={d([2, 3, 9, 7])} />
      <path className="accent tip" d={d([6, 0, 1, 1], [6, 14, 1, 1])} />
      <g className="look"><path className="ink eyes" d={d([4, 5, 1, 2], [8, 5, 1, 2])} /></g>
      <path className="ink mouth" d={d([5, 8, 3, 1])} />
      <path className="ink arms" d={d([2, 13, 1, 3], [10, 13, 1, 3])} />
      <path className="ink reach r1" d={d([2, 13, 1, 3], [10, 13, 4, 1])} />
      <path className="ink reach r2" d={d([2, 13, 1, 3], [10, 12, 4, 1])} />
      <g className="it paper"><path className="ink" d={d([10, 9, 7, 8])} /><path className="face" d={d([11, 10, 5, 6])} /><path className="book" d={d([12, 11, 3, 1], [12, 13, 3, 1])} /></g>
      <g className="it tome"><path className="ink" d={d([3, 12, 8, 5])} /><path className="face" d={d([4, 13, 3, 3], [7, 13, 3, 3])} /><path className="accent" d={d([7, 12, 1, 5])} /></g>
      <g className="it mug"><path className="accent" d={d([11, 11, 4, 4], [15, 12, 1, 2])} /><path className="book steam" d={d([12, 9, 1, 1], [13, 8, 1, 1])} /></g>
      <g className="it glass"><path className="accent" d={d([12, 5, 4, 1], [12, 10, 4, 1], [11, 6, 1, 4], [16, 6, 1, 4])} /><path className="face" d={d([12, 6, 4, 4])} /><path className="ink" d={d([11, 11, 1, 1], [10, 12, 1, 2])} /></g>
    </g>
  );
}

/** The same robot off duty: it walks the bottom of the screen with the cursor and the scroll (client/walker.ts). */
export function BotWalker() {
  return (
    <svg className="bot walker" id="walker" data-act="idle" viewBox="0 -4 18 23" aria-hidden="true" focusable="false"><Robot /></svg>
  );
}

export function BotScene({ id, className = "" }: { id: string; className?: string }) {
  return (
    <svg className={`bot ${className}`} id={id} data-act="idle" viewBox="0 14 104 26" aria-hidden="true" focusable="false">
      <path className="floor" d={d([0, FLOOR, 104, 1])} />
      {/* the shelf: his facts */}
      <path className="ink" d={d([1, 17, 1, 22], [15, 17, 1, 22], [1, 16, 15, 1], [2, 23, 13, 1], [2, 30, 13, 1], [2, 37, 13, 1])} />
      <path className="book" d={d([3, 18, 2, 5], [9, 19, 2, 4], [6, 25, 2, 5], [12, 25, 2, 5], [3, 32, 2, 5], [8, 33, 5, 1])} />
      <path className="accent" d={d([6, 18, 2, 5], [3, 26, 2, 4], [9, 34, 3, 3])} />
      <path className="ink" d={d([12, 18, 1, 5], [9, 25, 1, 5], [6, 32, 1, 5])} />
      <Desk x={49} id="a" />
      <Desk x={86} id="b" />
      <g className="me">
        <Robot />
      </g>
    </svg>
  );
}
