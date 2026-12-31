import type { LucideIcon, LucideProps } from 'lucide-react-native';
import { cssInterop } from 'nativewind';

import { cn } from '@/lib/cn';

type IconBaseProps = Pick<LucideProps, 'color' | 'width' | 'height' | 'style'> & {
  as: LucideIcon;
};

function IconBase({ as: Component, ...props }: IconBaseProps) {
  return <Component aria-hidden {...props} />;
}

const StyledIcon = cssInterop(IconBase, {
  className: {
    target: 'style',
    nativeStyleToProp: { color: true, width: true, height: true },
  },
});

export type IconProps = {
  /** Import each icon on its own: `lucide-react-native/icons/house`. */
  as: LucideIcon;
  className?: string;
};

/** Decorative: the text next to it, or the control's label, gives the meaning. */
export function Icon({ as, className }: IconProps) {
  return <StyledIcon as={as} className={cn('h-icon-md w-icon-md text-text-primary', className)} />;
}
