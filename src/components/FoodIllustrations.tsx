import React from 'react';

export const BiryaniHandiSVG: React.FC<{ className?: string }> = ({ className = 'w-14 h-14' }) => (
  <svg viewBox="0 0 80 80" fill="none" className={className} aria-hidden="true">
    <path
      d="M28 18C26 12 31 9 29 4"
      stroke="#D97706"
      strokeWidth="2.5"
      strokeLinecap="round"
    />
    <path
      d="M40 16C38 10 43 7 41 2"
      stroke="#D97706"
      strokeWidth="2.5"
      strokeLinecap="round"
    />
    <path
      d="M52 18C50 12 55 9 53 4"
      stroke="#D97706"
      strokeWidth="2.5"
      strokeLinecap="round"
    />
    <ellipse cx="40" cy="30" rx="22" ry="6" fill="#FEF3C7" stroke="#B45309" strokeWidth="2.5" />
    <path
      d="M18 30C14 39 14 55 24 63C30 68 50 68 56 63C66 55 66 39 62 30"
      fill="#FDE68A"
      stroke="#B45309"
      strokeWidth="2.5"
    />
    <path d="M26 30C31 24 49 24 54 30" fill="#059669" fillOpacity="0.2" stroke="#059669" strokeWidth="2" />
    <rect x="27" y="66" width="26" height="4" rx="2" fill="#92400E" />
  </svg>
);

export const DosaBowlSVG: React.FC<{ className?: string }> = ({ className = 'w-14 h-14' }) => (
  <svg viewBox="0 0 80 80" fill="none" className={className} aria-hidden="true">
    <circle cx="40" cy="44" r="28" fill="#ECFDF5" stroke="#059669" strokeWidth="2.5" />
    <path
      d="M22 48L44 22L58 50C50 56 30 56 22 48Z"
      fill="#FDE68A"
      stroke="#D97706"
      strokeWidth="2.5"
      strokeLinejoin="round"
    />
    <circle cx="52" cy="34" r="7" fill="#FEF3C7" stroke="#B45309" strokeWidth="2" />
    <circle cx="29" cy="34" r="6" fill="#DCFCE7" stroke="#15803D" strokeWidth="2" />
  </svg>
);

export const ProduceBasketSVG: React.FC<{ className?: string }> = ({ className = 'w-14 h-14' }) => (
  <svg viewBox="0 0 80 80" fill="none" className={className} aria-hidden="true">
    <path
      d="M20 38H60L54 64H26L20 38Z"
      fill="#FEF3C7"
      stroke="#B45309"
      strokeWidth="2.5"
      strokeLinejoin="round"
    />
    <path d="M26 38C26 24 54 24 54 38" stroke="#059669" strokeWidth="2.5" />
    <circle cx="33" cy="32" r="6" fill="#34D399" stroke="#047857" strokeWidth="2" />
    <circle cx="46" cy="33" r="6" fill="#F87171" stroke="#B91C1C" strokeWidth="2" />
    <path d="M24 48H56" stroke="#B45309" strokeWidth="2" />
    <path d="M26 56H54" stroke="#B45309" strokeWidth="2" />
  </svg>
);

export const WasteLoopDiagramSVG: React.FC<{
  steps: [string, string, string, string, string, string];
}> = ({ steps }) => {
  const coords = [
    { x: 160, y: 34, color: '#059669', bg: '#ECFDF5' },
    { x: 266, y: 92, color: '#0284C7', bg: '#F0F9FF' },
    { x: 266, y: 196, color: '#D97706', bg: '#FFFBEB' },
    { x: 160, y: 254, color: '#DC2626', bg: '#FEF2F2' },
    { x: 54, y: 196, color: '#7C3AED', bg: '#F5F3FF' },
    { x: 54, y: 92, color: '#059669', bg: '#ECFDF5' },
  ];

  return (
    <svg
      viewBox="0 0 320 290"
      className="mx-auto w-full max-w-xs"
      role="img"
      aria-label="The 6-step Waste Loop"
    >
      <circle
        cx="160"
        cy="144"
        r="96"
        fill="none"
        stroke="#CBD5E1"
        strokeWidth="2"
        strokeDasharray="6 6"
      />
      <circle cx="160" cy="144" r="40" fill="#ECFDF5" stroke="#10B981" strokeWidth="2" />
      <text
        x="160"
        y="141"
        textAnchor="middle"
        className="fill-emerald-900 text-[11px] font-bold"
      >
        Waste
      </text>
      <text
        x="160"
        y="155"
        textAnchor="middle"
        className="fill-emerald-700 text-[11px] font-semibold"
      >
        Loop
      </text>
      {coords.map((pt, idx) => (
        <g key={idx}>
          <rect
            x={pt.x - 46}
            y={pt.y - 16}
            width="92"
            height="32"
            rx="10"
            fill={pt.bg}
            stroke={pt.color}
            strokeWidth="1.75"
          />
          <text
            x={pt.x}
            y={pt.y + 4}
            textAnchor="middle"
            fill="#0F172A"
            className="text-[11px] font-semibold"
          >
            {steps[idx]}
          </text>
        </g>
      ))}
    </svg>
  );
};
