import { clsx, type ClassValue } from 'clsx';
import { extendTailwindMerge } from 'tailwind-merge';

import { scales, type } from '@/theme/typography.generated';

const BORDER_WIDTHS = ['thin', 'focus'];

const twMerge = extendTailwindMerge<'type'>({
  extend: {
    theme: { spacing: scales.spacing },
    classGroups: {
      type: [{ type: Object.keys(type) }],
      'border-w': [{ border: BORDER_WIDTHS }],
      'border-w-t': [{ 'border-t': BORDER_WIDTHS }],
      'border-w-r': [{ 'border-r': BORDER_WIDTHS }],
      'border-w-b': [{ 'border-b': BORDER_WIDTHS }],
      'border-w-l': [{ 'border-l': BORDER_WIDTHS }],
      w: [{ w: scales.size }],
      'min-w': [{ 'min-w': scales.size }],
      h: [{ h: scales.size }],
      'min-h': [{ 'min-h': scales.size }],
    },
  },
});

/** Joins class names; when two conflict, the last one wins. */
export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}
