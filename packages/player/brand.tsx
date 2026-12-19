import React from "react";
export function Brand({ studio = false }: { studio?: boolean }) {
  return (
    <b className="logo">
      <svg viewBox="0 0 36 36" width="32" height="32" aria-hidden="true">
        <path
          d="M18 2 32 10v16l-14 8L4 26V10Z"
          fill="#143b40"
          stroke="#69ddbf"
          strokeWidth="1.6"
        />
        <path
          d="m11 22 7-10 7 10M18 12V6"
          stroke="#80e7d1"
          strokeWidth="2"
          fill="none"
        />
        <circle cx="11" cy="22" r="3.2" fill="#8fbafa" />
        <circle cx="25" cy="22" r="3.2" fill="#c0a6ff" />
        <circle cx="18" cy="12" r="3.4" fill="#8bf4d3" />
      </svg>
      ContribTour{studio && <small>STUDIO</small>}
    </b>
  );
}
