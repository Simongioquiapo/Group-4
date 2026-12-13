import { AlertTriangle } from 'lucide-react';
import { Modal } from './Modal';
import { Button } from './Button';

interface Props {
  open: boolean;
  title?: string;
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
  danger?: boolean;
  loading?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

export function ConfirmDialog({
  open,
  title = 'Are you sure?',
  message,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  danger = false,
  loading = false,
  onConfirm,
  onCancel,
}: Props) {
  return (
    <Modal
      open={open}
      onClose={onCancel}
      title={title}
      size="sm"
      footer={
        <>
          <Button variant="secondary" onClick={onCancel} disabled={loading}>
            {cancelLabel}
          </Button>
          <Button
            variant={danger ? 'danger' : 'primary'}
            onClick={onConfirm}
            loading={loading}
          >
            {confirmLabel}
          </Button>
        </>
      }
    >
      <div className="flex items-start gap-3">
        <div
          className={
            danger
              ? 'w-10 h-10 rounded-full bg-red-500/10 flex items-center justify-center shrink-0'
              : 'w-10 h-10 rounded-full bg-amber-500/10 flex items-center justify-center shrink-0'
          }
        >
          <AlertTriangle
            className={danger ? 'w-5 h-5 text-red-400' : 'w-5 h-5 text-amber-400'}
          />
        </div>
        <p className="text-sm text-text-sub pt-2">{message}</p>
      </div>
    </Modal>
  );
}