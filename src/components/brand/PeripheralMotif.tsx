import { cn } from '@/lib/cn';

export interface PeripheralMotifProps {
  variant?: 'dot-field' | 'halftone-edge';
  className?: string;
}

/**
 * 外围几何装饰层（仅限页面外围角落或局部装饰区使用，严禁铺在正文/词条编辑区域下方）。
 */
export function PeripheralMotif({ variant = 'dot-field', className }: PeripheralMotifProps) {
  return (
    <div
      aria-hidden="true"
      className={cn(
        variant === 'dot-field' ? 'dot-field' : 'halftone-edge',
        'pointer-events-none select-none',
        className
      )}
    />
  );
}
