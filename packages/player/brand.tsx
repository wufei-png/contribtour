import React from "react";
export function Brand({ studio = false }: { studio?: boolean }) {
  return (
    <b className="logo">
      <svg
        width="26"
        height="26"
        viewBox="0 0 28 28"
        fill="none"
        aria-hidden="true"
      >
        <path
          d="M6 5v18M6 17c0-8 16-1 16-12"
          stroke="currentColor"
          strokeWidth="2.5"
        />
        <circle cx="6" cy="5" r="4" fill="currentColor" />
        <circle cx="6" cy="23" r="4" fill="currentColor" />
        <circle cx="22" cy="5" r="4" fill="currentColor" />
        <path d="m16 16 10 5-10 5z" fill="currentColor" />
      </svg>
      ContribTour{studio && <small>STUDIO</small>}
    </b>
  );
}
