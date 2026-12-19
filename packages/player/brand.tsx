import React from "react";
export function Brand({ studio = false }: { studio?: boolean }) {
  return (
    <b className="logo">
      <svg viewBox="0 0 36 36" width="32" height="32" aria-hidden="true">
        <g fill="currentColor">
          <path d="M3 5.6 16 13v10L3 30.4v-7.2l7-4v-2.4l-7-4z" />
          <path d="M12 1l18.4 10.7a7.3 7.3 0 0 1 0 12.6L12 35v-7.3l12.9-7.5a2.5 2.5 0 0 0 0-4.4L12 8.3z" />
        </g>
      </svg>
      ContribTour{studio && <small>STUDIO</small>}
    </b>
  );
}
