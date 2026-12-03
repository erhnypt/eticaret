import type { ButtonHTMLAttributes, InputHTMLAttributes, ReactNode, SelectHTMLAttributes } from 'react';

export const cx = (...c: (string | false | null | undefined)[]): string => c.filter(Boolean).join(' ');

export function Button({ variant = 'primary', className, ...p }: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: 'primary' | 'outline' | 'danger' }) {
  const styles = {
    primary: 'bg-gray-900 text-white hover:bg-gray-700',
    outline: 'border border-gray-300 bg-white text-gray-900 hover:bg-gray-50',
    danger: 'bg-red-600 text-white hover:bg-red-500',
  }[variant];
  return <button {...p} className={cx('inline-flex h-10 items-center justify-center rounded-lg px-4 text-sm font-semibold transition disabled:cursor-not-allowed disabled:opacity-50', styles, className)} />;
}

export function Field({ label, className, ...p }: InputHTMLAttributes<HTMLInputElement> & { label: string }) {
  return (
    <label className="mb-3 block text-sm">
      <span className="mb-1 block text-gray-600">{label}</span>
      <input {...p} className={cx('h-10 w-full rounded-lg border border-gray-300 px-3 outline-none focus:border-gray-900', className)} />
    </label>
  );
}

export function Select({ label, children, ...p }: SelectHTMLAttributes<HTMLSelectElement> & { label: string }) {
  return (
    <label className="mb-3 block text-sm">
      <span className="mb-1 block text-gray-600">{label}</span>
      <select {...p} className="h-10 w-full rounded-lg border border-gray-300 bg-white px-3">{children}</select>
    </label>
  );
}

export function Card({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cx('rounded-2xl border border-gray-200 bg-white p-4 shadow-sm', className)}>{children}</div>;
}

export function Badge({ children, tone = 'gray' }: { children: ReactNode; tone?: 'gray' | 'green' | 'red' | 'amber' | 'blue' }) {
  const t = { gray: 'bg-gray-100 text-gray-700', green: 'bg-green-100 text-green-800', red: 'bg-red-100 text-red-800', amber: 'bg-amber-100 text-amber-800', blue: 'bg-blue-100 text-blue-800' }[tone];
  return <span className={cx('inline-block rounded-full px-2.5 py-0.5 text-xs font-medium', t)}>{children}</span>;
}
