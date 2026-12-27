import { TEACHING_COLOR_PALETTE } from './sypadCore';

/**
 * Pure helpers for the customizable Quick Color Access Bar inside the DocumentTabs strip.
 */

export const DEFAULT_QUICK_BAR_COLORS: string[] = [
  // Classic inks
  '#0F172A',
  '#1E3A8A',
  '#14532D',
  // Vivid teaching accents
  '#0369A1',
  '#DC2626',
  '#EA580C',
  '#059669',
  '#7C3AED',
  '#DB2777',
  // Bright highlighters
  '#FACC15',
  '#4ADE80',
  '#38BDF8',
];

const HEX_COLOR_RE = /^#[0-9A-Fa-f]{6}$/;

export function normalizeHex(hex: string): string | null {
  const trimmed = hex.trim();
  if (!HEX_COLOR_RE.test(trimmed)) return null;
  return trimmed.toUpperCase();
}

export function sanitizeQuickColors(raw: unknown): string[] {
  if (!Array.isArray(raw)) return [...DEFAULT_QUICK_BAR_COLORS];
  const seen = new Set<string>();
  const out: string[] = [];
  for (const item of raw) {
    if (typeof item !== 'string') continue;
    const norm = normalizeHex(item);
    if (norm && !seen.has(norm)) {
      seen.add(norm);
      out.push(norm);
    }
  }
  return out.length > 0 ? out : [...DEFAULT_QUICK_BAR_COLORS];
}

export function toggleQuickColor(current: string[], hex: string): string[] {
  const norm = normalizeHex(hex);
  if (!norm) return current;
  const exists = current.some((c) => c.toUpperCase() === norm);
  if (exists) {
    // Keep at least 1 color pinned so the quick color strip never vanishes
    if (current.length <= 1) return current;
    return current.filter((c) => c.toUpperCase() !== norm);
  }
  return [...current, norm];
}

export function addQuickColor(current: string[], hex: string): string[] {
  const norm = normalizeHex(hex);
  if (!norm) return current;
  if (current.some((c) => c.toUpperCase() === norm)) return current;
  return [...current, norm];
}

export function getColorLabel(hex: string): string {
  const norm = hex.toUpperCase();
  const match = TEACHING_COLOR_PALETTE.find((s) => s.hex.toUpperCase() === norm);
  return match ? match.label : norm;
}
