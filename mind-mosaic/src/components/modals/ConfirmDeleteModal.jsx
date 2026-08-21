import { Modal, ModalButton } from './Modal';
import { useTheme } from '../../context/ThemeContext';

export function ConfirmDeleteModal({ sessionName, onConfirm, onCancel }) {
  const theme = useTheme();

  return (
    <Modal
      title="Delete session?"
      onClose={onCancel}
      footer={
        <>
          <ModalButton onClick={onCancel}>Cancel</ModalButton>
          <ModalButton variant="danger" onClick={onConfirm}>
            Delete
          </ModalButton>
        </>
      }
    >
      <p className={`text-sm ${theme.textSecondary}`}>
        This will permanently delete{' '}
        <strong className={theme.accentStrong}>{sessionName || 'this session'}</strong>. This cannot
        be undone.
      </p>
    </Modal>
  );
}
