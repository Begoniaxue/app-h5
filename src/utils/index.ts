import dayjs from 'dayjs';
import { TransactionType, BudgetAlertLevel } from '../types';
import { BUDGET_ALERT_THRESHOLDS } from '../constants';

export const formatNumber = (num: number): string => {
  return num.toLocaleString('zh-CN', {
    minimumFractionDigits: 0,
    maximumFractionDigits: 20,
  });
};

export const formatNumberWithDecimals = (num: number, decimals: number = 2): string => {
  return num.toLocaleString('zh-CN', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
};

export const formatAmount = (amount: number, type?: TransactionType): string => {
  const formatted = formatNumberWithDecimals(amount, 2);
  if (type === 'income') {
    return `+¥${formatted}`;
  } else if (type === 'expense') {
    return `-¥${formatted}`;
  }
  return `¥${formatted}`;
};

export const parseAmountInput = (value: string): string => {
  const cleaned = value.replace(/[^\d.]/g, '');
  const parts = cleaned.split('.');
  if (parts.length > 2) {
    return parts[0] + '.' + parts.slice(1).join('');
  }
  if (parts[1] && parts[1].length > 2) {
    return parts[0] + '.' + parts[1].slice(0, 2);
  }
  return cleaned;
};

export const formatAmountInput = (value: string): string => {
  if (!value) return '';
  
  const parts = value.split('.');
  const integerPart = parts[0];
  const decimalPart = parts[1];
  
  let formattedInteger = integerPart;
  if (integerPart.length > 3) {
    formattedInteger = parseInt(integerPart, 10).toLocaleString('zh-CN');
  }
  
  if (decimalPart !== undefined) {
    return `${formattedInteger}.${decimalPart}`;
  }
  return formattedInteger;
};

export const unformatAmountInput = (value: string): string => {
  return value.replace(/,/g, '');
};

export const getBudgetAlertLevel = (percentage: number): BudgetAlertLevel => {
  if (percentage >= BUDGET_ALERT_THRESHOLDS.OVER) {
    return 'over';
  } else if (percentage >= BUDGET_ALERT_THRESHOLDS.DANGER) {
    return 'danger';
  } else if (percentage >= BUDGET_ALERT_THRESHOLDS.WARNING) {
    return 'warning';
  }
  return 'normal';
};

export const getBudgetAlertColor = (level: BudgetAlertLevel): string => {
  switch (level) {
    case 'over':
      return '#ef4444';
    case 'danger':
      return '#f97316';
    case 'warning':
      return '#f59e0b';
    default:
      return '#22c55e';
  }
};

export const getBudgetAlertBgColor = (level: BudgetAlertLevel): string => {
  switch (level) {
    case 'over':
      return '#fef2f2';
    case 'danger':
      return '#fff7ed';
    case 'warning':
      return '#fefce8';
    default:
      return '#f0fdf4';
  }
};

export const getBudgetAlertText = (level: BudgetAlertLevel): string => {
  switch (level) {
    case 'over':
      return '已超支';
    case 'danger':
      return '即将超支';
    case 'warning':
      return '注意控制';
    default:
      return '正常';
  }
};

export const formatDate = (timestamp: number, format: string = 'YYYY-MM-DD'): string => {
  return dayjs(timestamp).format(format);
};

export const formatDateTime = (timestamp: number): string => {
  return dayjs(timestamp).format('YYYY-MM-DD HH:mm');
};

export const formatMonth = (timestamp: number): string => {
  return dayjs(timestamp).format('YYYY年MM月');
};

export const formatFileSize = (bytes: number): string => {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
};

export const validateAmount = (value: string): string | null => {
  const num = parseFloat(value);
  if (isNaN(num) || num <= 0) {
    return '请输入有效的金额';
  }
  if (num > 999999999) {
    return '金额不能超过9亿';
  }
  return null;
};

export const validateNote = (note: string): string | null => {
  if (note.length > 500) {
    return '备注不能超过500字';
  }
  return null;
};

export const generateId = (): string => {
  return `${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
};

export const getMonthRange = (year: number, month: number): { start: number; end: number } => {
  const start = dayjs(`${year}-${month}-01`).startOf('month').valueOf();
  const end = dayjs(`${year}-${month}-01`).endOf('month').valueOf();
  return { start, end };
};

export const getDaysInMonth = (year: number, month: number): number => {
  return dayjs(`${year}-${month}-01`).daysInMonth();
};

export const getWeekRange = (date: number): { start: number; end: number; weekKey: string } => {
  const d = dayjs(date);
  const start = d.startOf('week').valueOf();
  const end = d.endOf('week').valueOf();
  const weekKey = `${d.year()}-${String(d.isoWeek()).padStart(2, '0')}`;
  return { start, end, weekKey };
};

export const getWeekRangeByKey = (year: number, week: number): { start: number; end: number } => {
  const start = dayjs().year(year).isoWeek(week).startOf('week').valueOf();
  const end = dayjs().year(year).isoWeek(week).endOf('week').valueOf();
  return { start, end };
};

export const getCurrentWeekKey = (): string => {
  const now = dayjs();
  return `${now.year()}-${String(now.isoWeek()).padStart(2, '0')}`;
};

export const getCurrentMonthKey = (): string => {
  const now = dayjs();
  return `${now.year()}-${String(now.month() + 1).padStart(2, '0')}`;
};

export const getPeriodKey = (date: number, period: 'monthly' | 'weekly'): string => {
  if (period === 'weekly') {
    return getWeekRange(date).weekKey;
  }
  return dayjs(date).format('YYYY-MM');
};

export const groupByDate = <T extends { date: number }>(items: T[]): Record<string, T[]> => {
  const groups: Record<string, T[]> = {};
  items.forEach(item => {
    const dateKey = formatDate(item.date);
    if (!groups[dateKey]) {
      groups[dateKey] = [];
    }
    groups[dateKey].push(item);
  });
  return groups;
};

export const debounce = <T extends (...args: any[]) => any>(
  func: T,
  wait: number
): ((...args: Parameters<T>) => void) => {
  let timeout: ReturnType<typeof setTimeout> | null = null;
  return (...args: Parameters<T>) => {
    if (timeout) clearTimeout(timeout);
    timeout = setTimeout(() => func(...args), wait);
  };
};

export const throttle = <T extends (...args: any[]) => any>(
  func: T,
  limit: number
): ((...args: Parameters<T>) => void) => {
  let inThrottle: boolean;
  return (...args: Parameters<T>) => {
    if (!inThrottle) {
      func(...args);
      inThrottle = true;
      setTimeout(() => (inThrottle = false), limit);
    }
  };
};
