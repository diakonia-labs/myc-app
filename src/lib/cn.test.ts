import { cn } from '@/lib/cn';
import { type } from '@/theme/typography.generated';

describe('cn', () => {
  it('keeps the last of two conflicting design system classes', () => {
    expect(cn('p-md', 'p-lg')).toBe('p-lg');
    expect(cn('min-h-control-md', 'min-h-control-lg')).toBe('min-h-control-lg');
    expect(cn('border-thin', 'border-focus')).toBe('border-focus');
    expect(cn('bg-bg-page', 'bg-action-primary')).toBe('bg-action-primary');
    expect(cn(type.body, type.h1)).toBe(type.h1);
  });

  it('does not mix up text styles, colors and border widths', () => {
    expect(cn(type.label, 'text-text-link')).toBe(`${type.label} text-text-link`);
    expect(cn('border-thin', 'border-border-strong')).toBe('border-thin border-border-strong');
    expect(cn('border-focus', 'border-border-focus')).toBe('border-focus border-border-focus');
  });
});

it.each(['t', 'r', 'b', 'l'])(
  'keeps the width and the color of a border on one side: %s',
  (side) => {
    expect(cn(`border-${side}-thin`, 'border-border-default')).toBe(
      `border-${side}-thin border-border-default`,
    );
  },
);
