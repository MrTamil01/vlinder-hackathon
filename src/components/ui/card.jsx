import { cn } from '@/lib/utils.js';

export function Card({ className, ...props }) { return <section className={cn('rounded-xl border border-border bg-white shadow-[0_1px_2px_rgba(16,24,40,.04)]', className)} {...props} />; }
export function CardHeader({ className, ...props }) { return <div className={cn('flex flex-col gap-1.5 p-5', className)} {...props} />; }
export function CardTitle({ className, ...props }) { return <h3 className={cn('text-[15px] font-semibold leading-5 text-ink', className)} {...props} />; }
export function CardDescription({ className, ...props }) { return <p className={cn('text-sm leading-5 text-slate-500', className)} {...props} />; }
export function CardContent({ className, ...props }) { return <div className={cn('p-5 pt-0', className)} {...props} />; }
export function CardFooter({ className, ...props }) { return <div className={cn('flex items-center p-5 pt-0', className)} {...props} />; }
