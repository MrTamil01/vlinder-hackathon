import { cva } from 'class-variance-authority';
import { cn } from '@/lib/utils.js';

const styles = cva('inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold leading-4', {
  variants: {
    variant: {
      default: 'border-blue-200 bg-blue-50 text-blue-700',
      success: 'border-green-200 bg-green-50 text-green-700',
      warning: 'border-amber-200 bg-amber-50 text-amber-800',
      danger: 'border-red-200 bg-red-50 text-red-700',
      neutral: 'border-slate-200 bg-slate-50 text-slate-600',
      outline: 'border-slate-300 bg-white text-slate-600',
    },
  }, defaultVariants: { variant: 'neutral' },
});

export function Badge({ className, variant, ...props }) {
  return <span className={cn(styles({ variant }), className)} {...props} />;
}
