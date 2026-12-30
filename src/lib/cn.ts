import { clsx, type ClassValue } from 'clsx';
import { extendTailwindMerge } from 'tailwind-merge';

import { scales, type } from '@/theme/typography.generated';

const twMerge = extendTailwindMerge<'type'>({
  extend: {
    theme: { spacing: scales.spacing },
    classGroups: {
      type: [{ type: Object.keys(type) }],
      'border-w': [{ border: ['thin', 'focus'] }],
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
