'use client'

import Modal from '@/components/Modal/Modal'
import './ConfirmDialog.css'

type ConfirmDialogProps = {
  open: boolean
  title?: string
  message: string
  cancelLabel?: string
  confirmLabel?: string
  /** Bouton de confirmation style danger (ex. suppression). */
  danger?: boolean
  onCancel: () => void
  onConfirm: () => void
}

/**
 * Modale de confirmation (Annuler / OK).
 */
export default function ConfirmDialog({
  open,
  title = 'Confirmation',
  message,
  cancelLabel = 'Annuler',
  confirmLabel = 'OK',
  danger = false,
  onCancel,
  onConfirm,
}: ConfirmDialogProps) {
  return (
    <Modal open={open} title={title} onClose={onCancel}>
      <div className="confirm-dialog">
        <p className="confirm-dialog__message">{message}</p>
        <div className="confirm-dialog__actions">
          <button
            type="button"
            className="confirm-dialog__button confirm-dialog__button--cancel"
            onClick={onCancel}
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            className={[
              'confirm-dialog__button',
              'confirm-dialog__button--confirm',
              danger ? 'confirm-dialog__button--danger' : '',
            ]
              .filter(Boolean)
              .join(' ')}
            onClick={onConfirm}
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </Modal>
  )
}
