import React, { useState, useRef, useCallback } from 'react';
import { ActionSheet, Toast } from 'antd-mobile';
import { TransactionWithCategory } from '../types';
import { formatAmount, formatDateTime } from '../utils';
import { TAG_COLORS } from '../constants';

interface TransactionItemProps {
  transaction: TransactionWithCategory;
  onPress?: (transaction: TransactionWithCategory) => void;
  onEdit?: (transaction: TransactionWithCategory) => void;
  onDelete?: (transaction: TransactionWithCategory) => void;
  onAddTag?: (transaction: TransactionWithCategory) => void;
}

export const TransactionItem: React.FC<TransactionItemProps> = ({
  transaction,
  onPress,
  onEdit,
  onDelete,
  onAddTag,
}) => {
  const [actionSheetVisible, setActionSheetVisible] = useState(false);
  const longPressTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const isLongPressRef = useRef(false);

  const getTagColor = (tagName: string): string => {
    const hash = tagName.split('').reduce((acc, char) => {
      return char.charCodeAt(0) + ((acc << 5) - acc);
    }, 0);
    return TAG_COLORS[Math.abs(hash) % TAG_COLORS.length];
  };

  const handleLongPress = useCallback(() => {
    isLongPressRef.current = true;
    setActionSheetVisible(true);
  }, []);

  const handleTouchStart = useCallback(() => {
    isLongPressRef.current = false;
    longPressTimerRef.current = setTimeout(handleLongPress, 500);
  }, [handleLongPress]);

  const handleTouchEnd = useCallback(() => {
    if (longPressTimerRef.current) {
      clearTimeout(longPressTimerRef.current);
      longPressTimerRef.current = null;
    }
  }, []);

  const handleMouseDown = useCallback(() => {
    isLongPressRef.current = false;
    longPressTimerRef.current = setTimeout(handleLongPress, 500);
  }, [handleLongPress]);

  const handleMouseUp = useCallback(() => {
    if (longPressTimerRef.current) {
      clearTimeout(longPressTimerRef.current);
      longPressTimerRef.current = null;
    }
  }, []);

  const handleMouseLeave = useCallback(() => {
    if (longPressTimerRef.current) {
      clearTimeout(longPressTimerRef.current);
      longPressTimerRef.current = null;
    }
  }, []);

  const handleClick = useCallback(() => {
    if (!isLongPressRef.current) {
      onPress?.(transaction);
    }
    isLongPressRef.current = false;
  }, [onPress, transaction]);

  const handleContextMenu = useCallback((e: React.MouseEvent) => {
    e.preventDefault();
    setActionSheetVisible(true);
  }, []);

  const handleAction = useCallback((action: string) => {
    switch (action) {
      case 'edit':
        onEdit?.(transaction);
        break;
      case 'delete':
        onDelete?.(transaction);
        break;
      case 'copy': {
        const copyText = `${transaction.categoryName} ${formatAmount(transaction.amount, transaction.type)} ${transaction.note || ''}`;
        navigator.clipboard.writeText(copyText).then(() => {
          Toast.show({ content: '已复制到剪贴板', icon: 'success' });
        }).catch(() => {
          Toast.show({ content: '复制失败', icon: 'fail' });
        });
        break;
      }
      case 'addTag':
        onAddTag?.(transaction);
        break;
    }
    setActionSheetVisible(false);
  }, [transaction, onEdit, onDelete, onAddTag]);

  return (
    <>
      <div
        className="flex items-center p-4 bg-white border-b border-gray-100 active:bg-gray-50 select-none"
        onClick={handleClick}
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
        onTouchCancel={handleTouchEnd}
        onMouseDown={handleMouseDown}
        onMouseUp={handleMouseUp}
        onMouseLeave={handleMouseLeave}
        onContextMenu={handleContextMenu}
      >
        <div
          className="w-12 h-12 rounded-full flex items-center justify-center text-2xl mr-4 flex-shrink-0"
          style={{ backgroundColor: transaction.categoryColor + '20' }}
        >
          {transaction.categoryIcon}
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center justify-between mb-1">
            <span className="font-medium text-gray-800 truncate">{transaction.categoryName}</span>
            <span
              className={`font-bold ${
                transaction.type === 'income' ? 'text-income' : 'text-expense'
              }`}
            >
              {formatAmount(transaction.amount, transaction.type)}
            </span>
          </div>
          <div className="flex items-center justify-between text-sm text-gray-500 mb-2">
            <span className="truncate">{transaction.note || '无备注'}</span>
            <span>{formatDateTime(transaction.date)}</span>
          </div>
          {transaction.tags && transaction.tags.length > 0 && (
            <div className="flex flex-wrap gap-1">
              {transaction.tags.map((tag, index) => (
                <span
                  key={`${tag}-${index}`}
                  className="px-2 py-0.5 text-xs rounded-full text-white"
                  style={{ backgroundColor: getTagColor(tag) }}
                >
                  {tag}
                </span>
              ))}
            </div>
          )}
        </div>
        {transaction.imageUrl && (
          <div className="ml-3 w-8 h-8 rounded bg-gray-100 flex items-center justify-center flex-shrink-0">
            <span className="text-sm">📷</span>
          </div>
        )}
      </div>

      <ActionSheet
        visible={actionSheetVisible}
        actions={[
          { key: 'edit', text: '✏️ 编辑' },
          { key: 'delete', text: '🗑️ 删除', danger: true },
          { key: 'copy', text: '📋 复制' },
          { key: 'addTag', text: '🏷️ 添加标签' },
        ]}
        onAction={(action) => handleAction(action.key as string)}
        onClose={() => setActionSheetVisible(false)}
        cancelText="取消"
      />
    </>
  );
};
