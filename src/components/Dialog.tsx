import React, { useState } from 'react';
import { Dialog, Toast } from 'antd-mobile';
import { useConfirm, useToast } from '../hooks/useCommon';

export const ConfirmDialog: React.FC<{
  visible: boolean;
  title: string;
  message: string;
  onConfirm: () => void;
  onCancel: () => void;
  confirmText?: string;
  cancelText?: string;
  type?: 'default' | 'danger';
}> = ({
  visible,
  title,
  message,
  onConfirm,
  onCancel,
  confirmText = '确定',
  cancelText = '取消',
  type = 'default',
}) => {
  return (
    <Dialog
      visible={visible}
      title={title}
      content={message}
      closeOnAction
      onClose={onCancel}
      actions={[
        {
          key: 'cancel',
          text: cancelText,
          onClick: onCancel,
        },
        {
          key: 'confirm',
          text: confirmText,
          danger: type === 'danger',
          onClick: onConfirm,
        },
      ]}
    />
  );
};

export const ToastMessage: React.FC<{
  visible: boolean;
  message: string;
  type?: 'success' | 'error' | 'info';
}> = ({ visible, message, type = 'info' }) => {
  if (!visible) return null;

  const bgColor = type === 'success' ? 'bg-green-500' : type === 'error' ? 'bg-red-500' : 'bg-gray-800';

  return (
    <div className="fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 z-50">
      <div className={`${bgColor} text-white px-6 py-3 rounded-lg shadow-lg`}>
        {message}
      </div>
    </div>
  );
};
