'use client';

import { useCallback, useState } from 'react';

import ConfirmModal from '@/components/admin/ConfirmModal';

type ConfirmAction = () => void | Promise<void>;

interface ConfirmState {
  open: boolean;
  title: string;
  message: string;
  onConfirm: ConfirmAction;
}

const initialState: ConfirmState = {
  open: false,
  title: '',
  message: '',
  onConfirm: () => {},
};

export function useAdminConfirmDialog() {
  const [confirmState, setConfirmState] = useState<ConfirmState>(initialState);

  const askConfirm = useCallback((title: string, message: string, onConfirm: ConfirmAction) => {
    setConfirmState({
      open: true,
      title,
      message,
      onConfirm,
    });
  }, []);

  return {
    askConfirm,
    confirmDialog: (
      <ConfirmModal
        open={confirmState.open}
        title={confirmState.title}
        message={confirmState.message}
        onConfirm={() => {
          void Promise.resolve(confirmState.onConfirm());
        }}
        onClose={() => setConfirmState(initialState)}
      />
    ),
  };
}
