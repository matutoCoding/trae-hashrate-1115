import { ReactNode, useEffect } from 'react';
import { X } from 'lucide-react';

interface ModalProps {
  open: boolean;
  onClose: () => void;
  title?: string;
  children: ReactNode;
  footer?: ReactNode;
  size?: 'sm' | 'md' | 'lg' | 'xl';
}

const sizeMap = {
  sm: 'max-w-md',
  md: 'max-w-xl',
  lg: 'max-w-3xl',
  xl: 'max-w-5xl',
};

export default function Modal({
  open,
  onClose,
  title,
  children,
  footer,
  size = 'md',
}: ModalProps) {
  useEffect(() => {
    if (!open) return;
    const handler = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div
        className="absolute inset-0 bg-ink-900/40 backdrop-blur-sm animate-[fade-in-up_0.2s_ease-out]"
        onClick={onClose}
      />
      <div
        className={`relative card w-full ${sizeMap[size]} max-h-[88vh] flex flex-col animate-[fade-in-up_0.3s_ease-out]`}
      >
        {title && (
          <div className="card-header !py-4">
            <h3 className="card-title">{title}</h3>
            <button
              onClick={onClose}
              className="p-1.5 rounded-lg hover:bg-sand-100 text-ink-500 hover:text-ink-700 transition-colors"
            >
              <X className="w-4.5 h-4.5" strokeWidth={1.8} />
            </button>
          </div>
        )}
        <div className="flex-1 overflow-y-auto p-6">{children}</div>
        {footer && (
          <div className="px-6 py-4 border-t border-sand-200/60 flex items-center justify-end gap-3 bg-sand-50/40">
            {footer}
          </div>
        )}
      </div>
    </div>
  );
}
