import { useAppStore } from '../../store/useAppStore';

export function Toast() {
  const message = useAppStore((s) => s.toastMessage);
  if (!message) return null;
  return (
    <div className="toast" role="status" aria-live="polite">
      {message}
    </div>
  );
}
