"use client";
import { useState, type CSSProperties, type ReactNode } from "react";
import { MoveHorizontal } from "lucide-react";
type Labels = {
  before: string;
  after: string;
  control: string;
  caption: string;
};
// Both images must share the same aspect ratio. Without JavaScript, CSS shows them one after the other.
export function BeforeAfter({
  before,
  after,
  labels,
}: {
  before: ReactNode;
  after: ReactNode;
  labels: Labels;
}) {
  const [position, setPosition] = useState(50);
  return (
    <figure className="compare">
      <div
        className="compare-frame"
        style={{ "--position": position + "%" } as CSSProperties}
      >
        <div className="compare-after">
          {after}
          <span className="compare-label">{labels.after}</span>
        </div>
        <div className="compare-before">
          {before}
          <span className="compare-label">{labels.before}</span>
        </div>
        <input
          type="range"
          min={0}
          max={100}
          value={position}
          onChange={(event) => setPosition(Number(event.target.value))}
          aria-label={labels.control}
          aria-valuetext={
            labels.before +
            " " +
            position +
            "%, " +
            labels.after +
            " " +
            (100 - position) +
            "%"
          }
        />
        <span className="compare-handle" aria-hidden="true">
          <span>
            <MoveHorizontal size={20} />
          </span>
        </span>
      </div>
      <figcaption>{labels.caption}</figcaption>
    </figure>
  );
}
