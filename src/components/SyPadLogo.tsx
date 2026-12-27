import React from 'react';

interface SyPadLogoProps {
  onClick?: () => void;
}

export const SyPadLogo: React.FC<SyPadLogoProps> = ({ onClick }) => {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label="SyPad — صفحه اصلی تدریس"
      className="group flex items-center gap-2.5 text-right shrink-0 focus:outline-none rounded-lg"
    >
      {/* Icon badge featuring stylized Surface Pen + Haettenschweiler italic SyPad mark */}
      <span className="relative flex items-center justify-center w-10 h-10 rounded-xl bg-gradient-to-br from-sky-600 via-sky-700 to-indigo-800 shadow-sm ring-1 ring-sky-900/15 dark:ring-sky-400/25 transition-transform group-hover:scale-105 shrink-0">
        <svg viewBox="0 0 40 40" className="w-10 h-10" fill="none" aria-hidden="true">
          {/* Stylized Surface Pen */}
          <path
            d="M14 19.5 L24.5 9 L28 12.5 L17.5 23 L12.5 24.5 Z"
            fill="#FFFFFF"
          />
          {/* Golden eraser cap */}
          <path
            d="M23.2 7.8 L25.2 5.8 C26 5 27.3 5 28.1 5.8 L29.4 7.1 C30.2 7.9 30.2 9.2 29.4 10 L27.4 12 Z"
            fill="#FACC15"
          />
          {/* Fine tip dot */}
          <circle cx="12.6" cy="24.2" r="1.2" fill="#0F172A" />
          {/* Haettenschweiler italic SyPad mark on icon */}
          <text
            x="19"
            y="34.5"
            textAnchor="middle"
            fill="#FFFFFF"
            fontFamily="Haettenschweiler, Anton, Impact, sans-serif"
            fontStyle="italic"
            fontSize="12"
            letterSpacing="0.3"
          >
            Sy
            <tspan fill="#7DD3FC">Pad</tspan>
          </text>
        </svg>
      </span>

      <span className="flex flex-col leading-none" dir="ltr">
        <span className="font-sypad flex items-baseline gap-[1px] text-[25px] leading-none pr-1">
          <span className="text-slate-950 dark:text-white pr-[0.04em]">Sy</span>
          <span className="sypad-pad-gradient bg-gradient-to-l from-sky-600 via-sky-500 to-indigo-600 dark:from-sky-400 dark:to-indigo-400 bg-clip-text text-transparent">
            Pad
          </span>
        </span>
        <span
          className="text-[10px] font-medium text-slate-500 dark:text-slate-400 mt-0.5 text-right tracking-normal"
          dir="rtl"
        >
          استودیو تدریس
        </span>
      </span>
    </button>
  );
};
