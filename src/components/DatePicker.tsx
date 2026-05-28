import React, { useState } from 'react';
import { DatePicker as AntDatePicker } from 'antd-mobile';
import dayjs from 'dayjs';
import { formatDate } from '../utils';

interface DatePickerProps {
  value: number;
  onChange: (timestamp: number) => void;
  label?: string;
}

export const DatePicker: React.FC<DatePickerProps> = ({ value, onChange, label = '日期' }) => {
  const [visible, setVisible] = useState(false);

  return (
    <>
      <button
        onClick={() => setVisible(true)}
        className="flex items-center justify-between w-full p-4 bg-gray-50 rounded-xl"
      >
        <span className="text-gray-600">{label}</span>
        <span className="text-gray-800 font-medium">{formatDate(value)}</span>
      </button>
      <AntDatePicker
        visible={visible}
        value={new Date(value)}
        onClose={() => setVisible(false)}
        onConfirm={(date) => {
          onChange(date.getTime());
          setVisible(false);
        }}
        max={new Date()}
      />
    </>
  );
};
