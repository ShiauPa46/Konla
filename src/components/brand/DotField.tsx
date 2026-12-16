import { cn } from '@/lib/utils';

export interface DotFieldProps {
  className?: string;
}

/**
 * Peripheral Halftone Dot Matrix — strictly placed at outer margins / corners,
 * never behind body copy, lexicon tables, or form inputs.
 */
export function DotField({ className }: DotFieldProps) {
  return <div aria-hidden="true" className={cn('dot-field', className)} />;
}
