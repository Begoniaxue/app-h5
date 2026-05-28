import { Filesystem, Directory, Encoding } from '@capacitor/filesystem';
import { CategoryService } from './category';
import { TransactionService } from './transaction';
import { BudgetService, CategoryBudgetService } from './budget';
import { TemplateService } from './template';
import { TagService } from './tag';
import { BackupData } from '../types';
import dayjs from 'dayjs';

const BACKUP_DIR = 'backups';
const BACKUP_PREFIX = 'expense_backup_';

export class BackupService {
  static async exportData(): Promise<BackupData> {
    const categories = await CategoryService.getAll();
    const transactions = await TransactionService.getAllForBackup();
    const budgets = await BudgetService.getAll();
    const categoryBudgets = await CategoryBudgetService.getAll();
    const templates = await TemplateService.getAll();
    const tags = await TagService.getAll();

    return {
      version: '1.0',
      exportedAt: Date.now(),
      categories,
      transactions,
      budgets,
      categoryBudgets,
      templates,
      tags,
    };
  }

  static async exportToFile(): Promise<string> {
    const data = await this.exportData();
    const jsonStr = JSON.stringify(data, null, 2);
    const fileName = `${BACKUP_PREFIX}${dayjs().format('YYYYMMDD_HHmmss')}.json`;

    try {
      await Filesystem.mkdir({
        path: BACKUP_DIR,
        directory: Directory.Documents,
        recursive: true,
      });

      await Filesystem.writeFile({
        path: `${BACKUP_DIR}/${fileName}`,
        data: jsonStr,
        directory: Directory.Documents,
        encoding: Encoding.UTF8,
      });

      return fileName;
    } catch (error) {
      console.error('Export failed:', error);
      throw new Error('导出失败，请检查存储权限');
    }
  }

  static async importData(data: BackupData, mode: 'merge' | 'replace' = 'merge'): Promise<{ imported: number; skipped: number }> {
    if (!data || !Array.isArray(data.transactions)) {
      throw new Error('无效的备份文件格式');
    }

    let imported = 0;
    let skipped = 0;

    await dbService.executeTransaction(async () => {
      if (mode === 'replace') {
        await TransactionService.clearAll();
      }

      const existingCategories = await CategoryService.getAll();
      const categoryMap = new Map<string, number>();
      existingCategories.forEach(c => {
        categoryMap.set(`${c.type}_${c.name}`, c.id);
      });

      for (const category of data.categories || []) {
        const key = `${category.type}_${category.name}`;
        if (!categoryMap.has(key)) {
          const newId = await CategoryService.create({
            name: category.name,
            type: category.type,
            icon: category.icon,
            color: category.color,
            isDefault: category.isDefault,
            sortOrder: category.sortOrder,
            parentId: category.parentId,
          });
          categoryMap.set(key, newId);
        }
      }

      const existingIds = new Set<number>();
      if (mode === 'merge') {
        const existingTx = await TransactionService.getAllForBackup();
        existingTx.forEach(t => {
          if (t.id) existingIds.add(t.id);
        });
      }

      const transactionsToImport: Omit<Transaction, 'id'>[] = [];
      
      for (const tx of data.transactions) {
        if (mode === 'merge' && tx.id && existingIds.has(tx.id)) {
          skipped++;
          continue;
        }

        const catKey = `${tx.type}_${data.categories?.find(c => c.id === tx.categoryId)?.name || '其他'}`;
        const categoryId = categoryMap.get(catKey) || categoryMap.get(`${tx.type}_其他支出`) || categoryMap.get(`${tx.type}_其他收入`);
        
        if (!categoryId) {
          skipped++;
          continue;
        }

        const { id, ...txWithoutId } = tx;
        transactionsToImport.push({
          ...txWithoutId,
          categoryId,
        });
        imported++;
      }

      if (transactionsToImport.length > 0) {
        await TransactionService.bulkInsert(transactionsToImport);
      }

      for (const budget of data.budgets || []) {
        await BudgetService.setBudget(budget.yearMonth, budget.amount);
      }
    });

    return { imported, skipped };
  }

  static async importFromFile(filePath: string, mode: 'merge' | 'replace' = 'merge'): Promise<{ imported: number; skipped: number }> {
    try {
      const fileContent = await Filesystem.readFile({
        path: filePath,
        directory: Directory.Documents,
        encoding: Encoding.UTF8,
      });

      const data = JSON.parse(fileContent.data as string) as BackupData;
      return await this.importData(data, mode);
    } catch (error) {
      console.error('Import failed:', error);
      throw new Error('导入失败，请检查文件格式');
    }
  }

  static async listBackups(): Promise<{ name: string; size: number; modifiedAt: number }[]> {
    try {
      const result = await Filesystem.readdir({
        path: BACKUP_DIR,
        directory: Directory.Documents,
      });

      const backups: { name: string; size: number; modifiedAt: number }[] = [];
      
      for (const file of result.files) {
        if (file.name.startsWith(BACKUP_PREFIX) && file.name.endsWith('.json')) {
          const stat = await Filesystem.stat({
            path: `${BACKUP_DIR}/${file.name}`,
            directory: Directory.Documents,
          });
          backups.push({
            name: file.name,
            size: stat.size,
            modifiedAt: stat.mtime || 0,
          });
        }
      }

      return backups.sort((a, b) => b.modifiedAt - a.modifiedAt);
    } catch (error) {
      console.error('List backups failed:', error);
      return [];
    }
  }

  static async deleteBackup(fileName: string): Promise<void> {
    try {
      await Filesystem.deleteFile({
        path: `${BACKUP_DIR}/${fileName}`,
        directory: Directory.Documents,
      });
    } catch (error) {
      console.error('Delete backup failed:', error);
      throw new Error('删除备份失败');
    }
  }
}

import { dbService } from './database';
import { Transaction } from '../types';
