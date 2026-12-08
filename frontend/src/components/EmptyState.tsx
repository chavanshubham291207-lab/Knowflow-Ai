import type { ReactNode } from 'react';

interface EmptyStateProps {
  icon: ReactNode;
  title: string;
  description: string;
  badge?: string;
}

export function EmptyState({ icon, title, description, badge }: EmptyStateProps) {
  return (
    <div className="rounded-lg border border-outline-variant bg-surface-container p-8 sm:p-10 text-center flex flex-col items-center justify-center">
      <div className="w-12 h-12 rounded-md bg-surface-container-high border border-outline-variant flex items-center justify-center text-primary mb-4">
        {icon}
      </div>
      {badge ? (
        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-secondary-container text-on-secondary-container mb-3">
          {badge}
        </span>
      ) : null}
      <h2 className="font-headline text-lg font-semibold text-on-surface mb-2">{title}</h2>
      <p className="text-sm text-on-surface-variant max-w-md leading-relaxed">{description}</p>
    </div>
  );
}
