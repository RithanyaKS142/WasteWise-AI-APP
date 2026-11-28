import React from 'react';

export const FoodBackground: React.FC = () => {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 -z-10 overflow-hidden bg-gradient-to-br from-slate-50 via-emerald-50/35 to-amber-50/30"
    >
      {/* Subtle culinary & botanical floating SVG motifs */}
      <svg
        className="animate-float-slow absolute -top-12 -left-10 h-72 w-72 text-emerald-600 opacity-[0.045]"
        viewBox="0 0 200 200"
        fill="none"
      >
        <path
          d="M40 150C40 90 95 35 160 40C155 105 105 155 40 150Z"
          stroke="currentColor"
          strokeWidth="4"
        />
        <path d="M40 150C85 110 120 75 160 40" stroke="currentColor" strokeWidth="3" />
        <path d="M85 115C90 95 105 85 120 80" stroke="currentColor" strokeWidth="2.5" />
        <path d="M105 128C115 115 128 108 140 104" stroke="currentColor" strokeWidth="2.5" />
      </svg>

      <svg
        className="animate-float-reverse absolute top-1/3 -right-12 h-80 w-80 text-amber-600 opacity-[0.04]"
        viewBox="0 0 200 200"
        fill="none"
      >
        <ellipse cx="100" cy="125" rx="64" ry="32" stroke="currentColor" strokeWidth="4" />
        <path
          d="M36 125C36 155 64 175 100 175C136 175 164 155 164 125"
          stroke="currentColor"
          strokeWidth="4"
        />
        <path d="M72 82C68 68 78 58 74 44" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
        <path d="M100 78C96 62 108 52 102 36" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
        <path d="M128 82C124 68 134 58 130 44" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
      </svg>

      <svg
        className="animate-float-slow absolute bottom-8 left-1/4 h-56 w-56 text-emerald-700 opacity-[0.035]"
        viewBox="0 0 200 200"
        fill="none"
      >
        <ellipse
          cx="70"
          cy="110"
          rx="18"
          ry="8"
          transform="rotate(-35 70 110)"
          stroke="currentColor"
          strokeWidth="3.5"
        />
        <ellipse
          cx="110"
          cy="95"
          rx="18"
          ry="8"
          transform="rotate(20 110 95)"
          stroke="currentColor"
          strokeWidth="3.5"
        />
        <ellipse
          cx="95"
          cy="135"
          rx="18"
          ry="8"
          transform="rotate(-12 95 135)"
          stroke="currentColor"
          strokeWidth="3.5"
        />
      </svg>
    </div>
  );
};
