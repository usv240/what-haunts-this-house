// One small SVG form per ghost motion (spec 02 design section 5). Decorative: the button carries the name.
import React from 'react';

const BODY = 'M12 40 Q12 10 32 10 Q52 10 52 40 L52 60 Q47 54 42 60 Q37 54 32 60 Q27 54 22 60 Q17 54 12 60 Z';

function Extra({ motion }: { motion: string }): React.JSX.Element | null {
  switch (motion) {
    case 'm-drip':
      return (
        <g className="extra">
          <path d="M2 62 H24 V54" className="pipe" />
          <circle cx="24" cy="66" r="2.5" className="drop" />
        </g>
      );
    case 'm-rise':
      return <path className="extra wave" d="M0 62 Q8 56 16 62 T32 62 T48 62 T64 62 V70 H0 Z" />;
    case 'm-smoke':
      return (
        <g className="extra smoke">
          <circle cx="20" cy="6" r="5" />
          <circle cx="32" cy="3" r="4" />
          <circle cx="44" cy="7" r="5" />
        </g>
      );
    case 'm-tug':
      return <rect className="extra shutter" x="52" y="16" width="10" height="34" rx="1" />;
    case 'm-sway':
      return <path className="extra wind" d="M0 20 H14 M0 28 H10 M0 36 H14" />;
    case 'm-shake':
      return <path className="extra crack" d="M8 66 L18 62 L26 68 L36 62 L46 68 L56 63" />;
    case 'm-hail':
      return (
        <g className="extra hail">
          <circle cx="14" cy="4" r="3" />
          <circle cx="30" cy="0" r="3" />
          <circle cx="48" cy="5" r="3" />
        </g>
      );
    case 'm-flicker':
      return <path className="extra bolt" d="M36 0 L28 14 H34 L28 26 L42 10 H36 Z" />;
    case 'm-seep':
      return <path className="extra wisp" d="M14 68 Q18 62 14 56 M32 68 Q36 62 32 56 M50 68 Q54 62 50 56" />;
    default:
      return null;
  }
}

export function GhostForm({ motion }: { motion: string }): React.JSX.Element {
  return (
    <svg className="ghost-svg" viewBox="0 0 64 70" aria-hidden="true" focusable="false">
      <path className="ghost-body" d={BODY} />
      <circle className="ghost-eye" cx="25" cy="30" r="3.2" />
      <circle className="ghost-eye" cx="39" cy="30" r="3.2" />
      <ellipse className="ghost-mouth" cx="32" cy="41" rx="3.5" ry="4.5" />
      <Extra motion={motion} />
    </svg>
  );
}
