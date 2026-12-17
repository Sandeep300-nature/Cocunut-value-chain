import React, { useEffect } from 'react';
import { X, Maximize2, Minimize2 } from 'lucide-react';

interface SlideOverProps {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  badge?: React.ReactNode;
  expanded?: boolean;
  onToggleExpand?: () => void;
  children: React.ReactNode;
  footer?: React.ReactNode;
}

export const SlideOver: React.FC<SlideOverProps> = ({
  open,
  onClose,
  title,
  subtitle,
  badge,
  expanded = false,
  onToggleExpand,
  children,
  footer,
}) => {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-40 flex justify-end bg-[#1A1D1B]/25" onClick={onClose}>
      <aside
        className={`h-full bg-white border-l border-[#E2DFD7] shadow-xl flex flex-col transition-all duration-150 ${
          expanded ? 'w-full max-w-4xl' : 'w-full max-w-xl'
        }`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-5 py-4 border-b border-[#E2DFD7] flex items-start justify-between gap-3 bg-[#FAF9F6]">
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h2 className="text-[15px] font-semibold text-[#1A1D1B] truncate">{title}</h2>
              {badge}
            </div>
            {subtitle && <p className="text-xs text-[#5B625D] mt-0.5">{subtitle}</p>}
          </div>
          <div className="flex items-center gap-1 shrink-0">
            {onToggleExpand && (
              <button
                type="button"
                onClick={onToggleExpand}
                className="p-1.5 text-[#5B625D] hover:text-[#1A1D1B] hover:bg-[#ECE9E0] rounded cursor-pointer"
                title={expanded ? 'Restore width' : 'Expand panel'}
              >
                {expanded ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 text-[#5B625D] hover:text-[#1A1D1B] hover:bg-[#ECE9E0] rounded cursor-pointer"
              title="Close panel"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-5">{children}</div>

        {footer && (
          <div className="px-5 py-3 border-t border-[#E2DFD7] bg-[#FAF9F6] flex items-center justify-between gap-2">
            {footer}
          </div>
        )}
      </aside>
    </div>
  );
};
