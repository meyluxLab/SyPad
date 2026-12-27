import React from 'react';
import type { Solid3DKind } from '../lib/solids3d';

interface SolidMiniIconProps {
  kind: Solid3DKind;
  className?: string;
}

export const SolidMiniIcon: React.FC<SolidMiniIconProps> = ({ kind, className = 'w-7 h-7' }) => {
  switch (kind) {
    case 'cube':
      return (
        <svg viewBox="0 0 32 32" className={className} fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
          <path d="M12 6H26V20" opacity="0.95" />
          <path d="M6 12L12 6M20 12L26 6M20 26L26 20" opacity="0.95" />
          <path d="M12 6V20H26M12 20L6 26" strokeDasharray="2.5 2.2" opacity="0.55" />
          <rect x="6" y="12" width="14" height="14" fill="currentColor" fillOpacity="0.08" />
        </svg>
      );
    case 'cuboid':
      return (
        <svg viewBox="0 0 32 32" className={className} fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
          <path d="M10 8H28V20" />
          <path d="M4 14L10 8M22 14L28 8M22 26L28 20" />
          <path d="M10 8V20H28M10 20L4 26" strokeDasharray="2.5 2.2" opacity="0.55" />
          <rect x="4" y="14" width="18" height="12" fill="currentColor" fillOpacity="0.08" />
        </svg>
      );
    case 'cylinder':
      return (
        <svg viewBox="0 0 32 32" className={className} fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round">
          <ellipse cx="16" cy="8" rx="9" ry="3.6" fill="currentColor" fillOpacity="0.1" />
          <path d="M7 8V24M25 8V24" />
          <path d="M7 24A9 3.6 0 0 0 25 24" />
          <path d="M7 24A9 3.6 0 0 1 25 24" strokeDasharray="2.5 2.2" opacity="0.55" />
        </svg>
      );
    case 'cone':
      return (
        <svg viewBox="0 0 32 32" className={className} fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
          <path d="M16 4L6.5 24.5M16 4L25.5 24.5" />
          <path d="M16 4V24.5H25.5" strokeDasharray="2.2 2" opacity="0.5" />
          <path d="M6.5 24.5A9.5 3.6 0 0 0 25.5 24.5" />
          <path d="M6.5 24.5A9.5 3.6 0 0 1 25.5 24.5" strokeDasharray="2.5 2.2" opacity="0.55" />
        </svg>
      );
    case 'sphere':
      return (
        <svg viewBox="0 0 32 32" className={className} fill="none" stroke="currentColor" strokeWidth="1.6">
          <circle cx="16" cy="16" r="10.5" fill="currentColor" fillOpacity="0.08" />
          <path d="M5.5 16A10.5 3.8 0 0 0 26.5 16" />
          <path d="M5.5 16A10.5 3.8 0 0 1 26.5 16" strokeDasharray="2.5 2.2" opacity="0.55" />
          <circle cx="16" cy="16" r="1.1" fill="currentColor" />
        </svg>
      );
    case 'pyramid':
      return (
        <svg viewBox="0 0 32 32" className={className} fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
          <path d="M16 4L5 25H22L27 19L16 4Z" fill="currentColor" fillOpacity="0.07" />
          <path d="M16 4L22 25" />
          <path d="M16 4L10 19L5 25M10 19H27" strokeDasharray="2.4 2.1" opacity="0.55" />
        </svg>
      );
    case 'triangularPrism':
      return (
        <svg viewBox="0 0 32 32" className={className} fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
          <path d="M11 10L4 25H19L11 10Z" fill="currentColor" fillOpacity="0.08" />
          <path d="M11 10L20 5L28 20L19 25" />
          <path d="M4 25L13 20L20 5M13 20H28" strokeDasharray="2.4 2.1" opacity="0.55" />
        </svg>
      );
  }
};
