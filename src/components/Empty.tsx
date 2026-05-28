import React from 'react';

interface EmptyProps {
  icon?: string;
  text?: string;
  action?: {
    text: string;
    onClick: () => void;
  };
}

export const Empty: React.FC<EmptyProps> = ({
  icon = '📝',
  text = '暂无数据',
  action,
}) => {
  return (
    <div className="flex flex-col items-center justify-center py-16 px-4">
      <span className="text-6xl mb-4 opacity-50">{icon}</span>
      <p className="text-gray-400 text-lg mb-6">{text}</p>
      {action && (
        <button
          onClick={action.onClick}
          className="px-6 py-2 bg-primary-500 text-white rounded-full font-medium hover:bg-primary-600 transition-colors"
        >
          {action.text}
        </button>
      )}
    </div>
  );
};
