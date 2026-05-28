import { Capacitor } from '@capacitor/core';
import { Budget, BudgetPeriod, BudgetUsage, CategoryBudget, CategoryBudgetUsage } from '../types';
import { BudgetLocalService, CategoryBudgetLocalService } from './localStorage';
import { getBudgetAlertLevel, getWeekRangeByKey } from '../utils';
import dayjs from 'dayjs';

const isNative = Capacitor.isNativePlatform();

export class BudgetService {
  private static async getService() {
    if (isNative) {
      const { dbService } = await import('./database');
      await dbService.init();
      return {
        getByMonth: async (yearMonth: string, period: BudgetPeriod = 'monthly') => {
          const db = await dbService.getDB();
          const result = await db.query('SELECT * FROM budgets WHERE yearMonth = ? AND period = ?', [yearMonth, period]);
          return (result.values?.[0] as Budget) || null;
        },
        getAll: async () => {
          const db = await dbService.getDB();
          const result = await db.query('SELECT * FROM budgets ORDER BY yearMonth DESC');
          return (result.values as Budget[]) || [];
        },
        setBudget: async (yearMonth: string, amount: number, period: BudgetPeriod = 'monthly') => {
          const db = await dbService.getDB();
          const now = Date.now();

          const existingResult = await db.query('SELECT * FROM budgets WHERE yearMonth = ? AND period = ?', [yearMonth, period]);
          const existing = existingResult.values?.[0] as Budget;
          
          if (existing) {
            await db.run(
              'UPDATE budgets SET amount = ?, updatedAt = ? WHERE id = ?',
              [amount, now, existing.id]
            );
            return existing.id;
          } else {
            const result = await db.run(
              'INSERT INTO budgets (yearMonth, amount, period, createdAt, updatedAt) VALUES (?, ?, ?, ?, ?)',
              [yearMonth, amount, period, now, now]
            );
            return result.changes?.lastId || 0;
          }
        },
        delete: async (yearMonth: string, period: BudgetPeriod = 'monthly') => {
          const db = await dbService.getDB();
          await db.run('DELETE FROM budgets WHERE yearMonth = ? AND period = ?', [yearMonth, period]);
        },
        getBudgetUsage: async (periodKey: string, totalExpense: number, period: BudgetPeriod = 'monthly') => {
          const budget = await this.getByMonth(periodKey, period);
          const budgetAmount = budget?.amount || 0;
          const percentage = budgetAmount > 0 ? Math.min(100, (totalExpense / budgetAmount) * 100) : 0;
          
          return {
            budget: budgetAmount,
            used: totalExpense,
            remaining: Math.max(0, budgetAmount - totalExpense),
            percentage,
            alertLevel: getBudgetAlertLevel(percentage),
          } as BudgetUsage;
        },
      };
    }
    return BudgetLocalService;
  }

  static async getByMonth(yearMonth: string, period?: BudgetPeriod): Promise<Budget | null> {
    const service = await this.getService();
    return service.getByMonth(yearMonth, period);
  }

  static async getAll(): Promise<Budget[]> {
    const service = await this.getService();
    return service.getAll();
  }

  static async setBudget(yearMonth: string, amount: number, period?: BudgetPeriod): Promise<number> {
    const service = await this.getService();
    return service.setBudget(yearMonth, amount, period);
  }

  static async delete(yearMonth: string, period?: BudgetPeriod): Promise<void> {
    const service = await this.getService();
    return service.delete(yearMonth, period);
  }

  static async getBudgetUsage(periodKey: string, totalExpense: number, period?: BudgetPeriod): Promise<BudgetUsage> {
    const service = await this.getService();
    return service.getBudgetUsage(periodKey, totalExpense, period);
  }
}

export class CategoryBudgetService {
  private static async getService() {
    if (isNative) {
      const { dbService } = await import('./database');
      await dbService.init();
      return {
        getByCategory: async (categoryId: number, period: BudgetPeriod, periodKey: string) => {
          const db = await dbService.getDB();
          const result = await db.query(
            'SELECT * FROM categoryBudgets WHERE categoryId = ? AND period = ? AND periodKey = ?',
            [categoryId, period, periodKey]
          );
          return (result.values?.[0] as CategoryBudget) || null;
        },
        getAllByPeriod: async (period: BudgetPeriod, periodKey: string) => {
          const db = await dbService.getDB();
          const result = await db.query(
            'SELECT * FROM categoryBudgets WHERE period = ? AND periodKey = ?',
            [period, periodKey]
          );
          return (result.values as CategoryBudget[]) || [];
        },
        setBudget: async (categoryId: number, period: BudgetPeriod, periodKey: string, amount: number) => {
          const db = await dbService.getDB();
          const now = Date.now();

          const existingResult = await db.query(
            'SELECT * FROM categoryBudgets WHERE categoryId = ? AND period = ? AND periodKey = ?',
            [categoryId, period, periodKey]
          );
          const existing = existingResult.values?.[0] as CategoryBudget;
          
          if (existing) {
            await db.run(
              'UPDATE categoryBudgets SET amount = ?, updatedAt = ? WHERE id = ?',
              [amount, now, existing.id]
            );
            return existing.id;
          } else {
            const result = await db.run(
              'INSERT INTO categoryBudgets (categoryId, period, periodKey, amount, createdAt, updatedAt) VALUES (?, ?, ?, ?, ?, ?)',
              [categoryId, period, periodKey, amount, now, now]
            );
            return result.changes?.lastId || 0;
          }
        },
        delete: async (id: number) => {
          const db = await dbService.getDB();
          await db.run('DELETE FROM categoryBudgets WHERE id = ?', [id]);
        },
        getBudgetUsage: async (categoryId: number, period: BudgetPeriod, periodKey: string, totalExpense: number): Promise<CategoryBudgetUsage | null> => {
          const db = await dbService.getDB();
          const budget = await this.getByCategory(categoryId, period, periodKey);
          const categoryResult = await db.query('SELECT * FROM categories WHERE id = ?', [categoryId]);
          const category = categoryResult.values?.[0];
          
          if (!category) return null;
          
          const budgetAmount = budget?.amount || 0;
          const percentage = budgetAmount > 0 ? Math.min(100, (totalExpense / budgetAmount) * 100) : 0;
          
          return {
            categoryId,
            categoryName: category.name,
            categoryIcon: category.icon,
            categoryColor: category.color,
            budget: budgetAmount,
            used: totalExpense,
            remaining: Math.max(0, budgetAmount - totalExpense),
            percentage,
            alertLevel: getBudgetAlertLevel(percentage),
          };
        },
        getAll: async (): Promise<CategoryBudget[]> => {
          const db = await dbService.getDB();
          const result = await db.query('SELECT * FROM categoryBudgets ORDER BY id ASC');
          return (result.values as CategoryBudget[]) || [];
        },
        getAllBudgetUsage: async (period: BudgetPeriod, periodKey: string): Promise<CategoryBudgetUsage[]> => {
          const db = await dbService.getDB();
          const budgets = await this.getAllByPeriod(period, periodKey);
          
          let start: number, end: number;
          if (period === 'monthly') {
            const [year, month] = periodKey.split('-').map(Number);
            start = dayjs(`${year}-${month}-01`).startOf('month').valueOf();
            end = dayjs(`${year}-${month}-01`).endOf('month').valueOf();
          } else {
            const [year, week] = periodKey.split('-').map(Number);
            const range = getWeekRangeByKey(year, week);
            start = range.start;
            end = range.end;
          }

          const txResult = await db.query(
            'SELECT categoryId, SUM(amount) as total FROM transactions WHERE type = ? AND date >= ? AND date <= ? GROUP BY categoryId',
            ['expense', start, end]
          );
          const categoryExpenses: Record<number, number> = {};
          (txResult.values || []).forEach((row: any) => {
            categoryExpenses[row.categoryId] = row.total;
          });

          const usages: CategoryBudgetUsage[] = [];
          for (const budget of budgets) {
            const categoryResult = await db.query('SELECT * FROM categories WHERE id = ?', [budget.categoryId]);
            const category = categoryResult.values?.[0];
            if (!category) continue;
            
            const totalAmount = categoryExpenses[budget.categoryId] || 0;
            const percentage = budget.amount > 0 ? Math.min(100, (totalAmount / budget.amount) * 100) : 0;
            
            usages.push({
              categoryId: budget.categoryId,
              categoryName: category.name,
              categoryIcon: category.icon,
              categoryColor: category.color,
              budget: budget.amount,
              used: totalAmount,
              remaining: Math.max(0, budget.amount - totalAmount),
              percentage,
              alertLevel: getBudgetAlertLevel(percentage),
            });
          }
          
          return usages;
        },
      };
    }
    return CategoryBudgetLocalService;
  }

  static async getByCategory(categoryId: number, period: BudgetPeriod, periodKey: string): Promise<CategoryBudget | null> {
    const service = await this.getService();
    return service.getByCategory(categoryId, period, periodKey);
  }

  static async getAllByPeriod(period: BudgetPeriod, periodKey: string): Promise<CategoryBudget[]> {
    const service = await this.getService();
    return service.getAllByPeriod(period, periodKey);
  }

  static async setBudget(categoryId: number, period: BudgetPeriod, periodKey: string, amount: number): Promise<number> {
    const service = await this.getService();
    return service.setBudget(categoryId, period, periodKey, amount);
  }

  static async delete(id: number): Promise<void> {
    const service = await this.getService();
    return service.delete(id);
  }

  static async getBudgetUsage(categoryId: number, period: BudgetPeriod, periodKey: string, totalExpense: number): Promise<CategoryBudgetUsage | null> {
    const service = await this.getService();
    return service.getBudgetUsage(categoryId, period, periodKey, totalExpense);
  }

  static async getAll(): Promise<CategoryBudget[]> {
    const service = await this.getService();
    return service.getAll();
  }

  static async getAllBudgetUsage(period: BudgetPeriod, periodKey: string): Promise<CategoryBudgetUsage[]> {
    const service = await this.getService();
    return service.getAllBudgetUsage(period, periodKey);
  }
}
