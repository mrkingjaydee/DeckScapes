export function PluginIcon({
  markPluginListEntry,
}: {
  markPluginListEntry: (node: SVGSVGElement | null) => void;
}) {
  return (
    <svg
      ref={markPluginListEntry}
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 40 26"
      width="2em"
      height="1.3em"
      aria-hidden="true"
    >
      <g
        stroke="currentColor"
        fill="none"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M9 3 H31 Q37 3 37 9 V17 Q37 23 31 23 H9 Q3 23 3 17 V9 Q3 3 9 3 Z" />
        <rect x="11" y="5.5" width="18" height="15" rx="1.6" />
        <path d="M11 16.33 L17 11.33 L22 15.5 L25 13 L29 16.33" />
        <circle cx="23" cy="8.83" r=".85" fill="currentColor" stroke="none" />
        <circle cx="7" cy="9" r="1.8" />
        <circle cx="33" cy="9" r="1.8" />
        <rect
          x="5.1"
          y="14.1"
          width="3.8"
          height="3.8"
          rx=".65"
          fill="currentColor"
          strokeWidth="1"
        />
        <rect
          x="31.1"
          y="14.1"
          width="3.8"
          height="3.8"
          rx=".65"
          fill="currentColor"
          strokeWidth="1"
        />
      </g>
    </svg>
  );
}
