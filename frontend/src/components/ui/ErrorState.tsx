import { Button } from './Button';

interface ErrorStateProps {
  message?: string;
  onRetry?: () => void;
}

export function ErrorState({ message = 'Veriler yüklenirken bir hata oluştu.', onRetry }: ErrorStateProps) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 rounded-card border border-error/20 bg-error-bg px-6 py-10 text-center">
      <div className="text-3xl text-error" aria-hidden>
        ⚠
      </div>
      <p className="text-sm font-medium text-error">{message}</p>
      {onRetry && (
        <Button variant="secondary" size="sm" onClick={onRetry}>
          Tekrar dene
        </Button>
      )}
    </div>
  );
}
