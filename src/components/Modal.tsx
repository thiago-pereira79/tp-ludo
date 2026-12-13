import {useLayoutEffect, useRef, type ReactNode} from 'react';

type ModalProps = {
  titleId: string;
  onDismiss?: () => void;
  children: ReactNode;
};

/** Native modality excludes the board and navigation from keyboard and pointer input. */
export function Modal({titleId, onDismiss, children}: ModalProps) {
  const ref = useRef<HTMLDialogElement>(null);
  useLayoutEffect(() => {
    const dialog = ref.current!;
    dialog.showModal();
    return () => dialog.close();
  }, []);

  return (
    <dialog
      ref={ref}
      className="game-modal"
      aria-labelledby={titleId}
      onCancel={(event) => {
        event.preventDefault();
        onDismiss?.();
      }}
      onKeyDown={(event) => {
        if (event.key !== 'Tab') return;
        const controls = event.currentTarget.querySelectorAll<HTMLElement>(
          'button:enabled, a[href], input:enabled, select:enabled, textarea:enabled',
        );
        const first = controls[0];
        const last = controls[controls.length - 1];
        if (first && event.target === (event.shiftKey ? first : last)) {
          event.preventDefault();
          (event.shiftKey ? last : first).focus();
        }
      }}
    >
      {children}
    </dialog>
  );
}
