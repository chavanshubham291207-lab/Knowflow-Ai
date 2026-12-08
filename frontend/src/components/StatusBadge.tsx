interface StatusBadgeProps {
  label: string;
  tone: 'success' | 'warning' | 'error' | 'neutral';
}

const TONE_CLASSES: Record<StatusBadgeProps['tone'], string> = {
  success: 'bg-success-container text-on-success-container border-success/30',
  warning: 'bg-warning-container text-on-warning-container border-warning/30',
  error: 'bg-error-container text-on-error-container border-error/30',
  neutral: 'bg-surface-container-high text-on-surface-variant border-outline-variant',
};

export function StatusBadge({ label, tone }: StatusBadgeProps) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium border ${TONE_CLASSES[tone]}`}
    >
      <span className="w-1.5 h-1.5 rounded-full bg-current" aria-hidden="true" />
      {label}
    </span>
  );
}
