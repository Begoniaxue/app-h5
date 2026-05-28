// ============================================================================
// 二期扩展功能预留接口
// 以下接口为未来版本规划，当前版本暂未实现
// 预留这些接口便于后续迭代时保持代码结构一致性
// ============================================================================

import { Capacitor } from '@capacitor/core';

// 多账本功能
export interface Ledger {
  id: number;
  name: string;
  icon: string;
  color: string;
  description?: string;
  isDefault: number;
  sortOrder: number;
  createdAt: number;
  updatedAt: number;
}

export class LedgerService {
  static async getAll(): Promise<Ledger[]> {
    throw new Error('Multi-ledger feature is planned for v2.0');
  }

  static async create(ledger: Omit<Ledger, 'id' | 'createdAt' | 'updatedAt'>): Promise<number> {
    throw new Error('Multi-ledger feature is planned for v2.0');
  }

  static async update(id: number, updates: Partial<Ledger>): Promise<void> {
    throw new Error('Multi-ledger feature is planned for v2.0');
  }

  static async delete(id: number): Promise<void> {
    throw new Error('Multi-ledger feature is planned for v2.0');
  }

  static async setCurrent(id: number): Promise<void> {
    throw new Error('Multi-ledger feature is planned for v2.0');
  }

  static async getCurrent(): Promise<Ledger | null> {
    throw new Error('Multi-ledger feature is planned for v2.0');
  }
}

// 账单导出功能
export type ExportFormat = 'csv' | 'excel' | 'pdf';

export interface ExportOptions {
  format: ExportFormat;
  startDate?: number;
  endDate?: number;
  type?: 'income' | 'expense' | 'all';
  categoryId?: number;
  includeImages?: boolean;
}

export class ExportService {
  static async export(options: ExportOptions): Promise<string> {
    throw new Error('Export feature is planned for v2.0');
  }

  static async share(filePath: string): Promise<void> {
    throw new Error('Export feature is planned for v2.0');
  }
}

// 自定义分类扩展（已有基础支持，二期增强）
export class CategoryExtensionService {
  static async reorder(categories: { id: number; sortOrder: number }[]): Promise<void> {
    throw new Error('Category reordering feature is planned for v2.0');
  }

  static async merge(fromId: number, toId: number): Promise<void> {
    throw new Error('Category merge feature is planned for v2.0');
  }

  static async addCustomIcon(name: string, iconUrl: string): Promise<string> {
    throw new Error('Custom icons feature is planned for v2.0');
  }
}

// 数据同步功能（预留，保持本地优先）
export class SyncService {
  static async exportToCloud(): Promise<void> {
    throw new Error('Cloud sync is not planned. Data stays local only.');
  }

  static async importFromCloud(): Promise<void> {
    throw new Error('Cloud sync is not planned. Data stays local only.');
  }
}

// 高级统计功能
export interface TrendStats {
  period: 'week' | 'month' | 'year';
  data: { date: string; income: number; expense: number }[];
}

export class AdvancedStatsService {
  static async getTrendStats(period: 'week' | 'month' | 'year'): Promise<TrendStats> {
    throw new Error('Advanced statistics feature is planned for v2.0');
  }

  static async getCategoryForecast(categoryId: number, months: number = 3): Promise<number> {
    throw new Error('Forecast feature is planned for v2.0');
  }
}

// 提醒功能
export interface Reminder {
  id: number;
  title: string;
  amount: number;
  type: 'income' | 'expense';
  categoryId: number;
  repeat: 'daily' | 'weekly' | 'monthly' | 'yearly' | 'none';
  nextRemindAt: number;
  enabled: number;
  createdAt: number;
  updatedAt: number;
}

export class ReminderService {
  static async getAll(): Promise<Reminder[]> {
    throw new Error('Reminder feature is planned for v2.0');
  }

  static async create(reminder: Omit<Reminder, 'id' | 'createdAt' | 'updatedAt'>): Promise<number> {
    throw new Error('Reminder feature is planned for v2.0');
  }

  static async update(id: number, updates: Partial<Reminder>): Promise<void> {
    throw new Error('Reminder feature is planned for v2.0');
  }

  static async delete(id: number): Promise<void> {
    throw new Error('Reminder feature is planned for v2.0');
  }
}

export const isMobile = Capacitor.isNativePlatform();
export const platform = Capacitor.getPlatform();
export const appVersion = '1.0.0';
export const apiVersion = 1;
