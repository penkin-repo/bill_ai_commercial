import { ReactNode } from 'react';

type ModalProps = {
  open: boolean;
  onClose: () => void;
  children: ReactNode;
  overlayClassName?: string;
  contentClassName?: string;
  closeOnOverlayClick?: boolean;
};

export function Modal({
  open,
  onClose,
  children,
  overlayClassName = 'fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4',
  contentClassName,
  closeOnOverlayClick = true,
}: ModalProps) {
  if (!open) return null;

  return (
    <div
      className={overlayClassName}
      onClick={() => {
        if (closeOnOverlayClick) onClose();
      }}
    >
      <div
        className={contentClassName}
        onClick={(e) => e.stopPropagation()}
      >
        {children}
      </div>
    </div>
  );
}
