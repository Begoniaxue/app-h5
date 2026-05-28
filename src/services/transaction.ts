import { Capacitor } from '@capacitor/core';
import { Transaction, TransactionWithCategory, FilterOptions, CategoryStats, MonthlyStats } from '../types';
import { TransactionLocalService } from './localStorage';
import dayjs from 'dayjs';

const isNative = Capacitor.isNativePlatform();

export class TransactionService {
  private static async getService() {
    if (isNative) {
      const { dbService } = await import('./database');
      await dbService.init();
      return {
        create: async (transaction: Omit<Transaction, 'id' | 'createdAt' | 'updatedAt'>) => {
          const db = await dbService.getDB();
          const now = Date.now();
          const result = await db.run(
            `INSERT INTO transactions (type, categoryId, subCategoryId, amount, date, note, imageUrl, tags, createdAt, updatedAt)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            [transaction.type, transaction.categoryId, transaction.subCategoryId || null, transaction.amount, transaction.date, transaction.note || null, transaction.imageUrl || null, JSON.stringify(transaction.tags || []), now, now]
          );
          return result.changes?.lastId || 0;
        },
        update: async (id: number, updates: Partial<Omit<Transaction, 'id' | 'createdAt'>>) => {
          const db = await dbService.getDB();
          const fields = Object.keys(updates).filter(k => k !== 'id' && k !== 'createdAt');
          if (fields.length === 0) return;

          const setClause = fields.map(f => `${f} = ?`).join(', ');
          const params = fields.map(f => {
            const value = (updates as any)[f];
            if (f === 'tags') {
              return JSON.stringify(value || []);
            }
            return value;
          });
          params.push(Date.now(), id);

          await db.run(`UPDATE transactions SET ${setClause}, updatedAt = ? WHERE id = ?`, params);
        },
        delete: async (id: number) => {
          const db = await dbService.getDB();
          await db.run('DELETE FROM transactions WHERE id = ?', [id]);
        },
        getById: async (id: number) => {
          const db = await dbService.getDB();
          const result = await db.query(
            `SELECT t.*, c.name as categoryName, c.icon as categoryIcon, c.color as categoryColor, sc.name as subCategoryName
             FROM transactions t
             LEFT JOIN categories c ON t.categoryId = c.id
             LEFT JOIN categories sc ON t.subCategoryId = sc.id
             WHERE t.id = ?`,
            [id]
          );
          const row = result.values?.[0];
          if (row) {
            row.tags = row.tags ? JSON.parse(row.tags) : [];
          }
          return (row as TransactionWithCategory) || null;
        },
        getList: async (filters: FilterOptions = {}, limit?: number, offset?: number) => {
          const db = await dbService.getDB();
          const { sql, params } = buildFilterQuery(filters);
          
          let fullSql = sql + ' ORDER BY t.date DESC, t.id DESC';
          if (limit) {
            fullSql += ` LIMIT ${limit}`;
            if (offset) {
              fullSql += ` OFFSET ${offset}`;
            }
          }

          const result = await db.query(fullSql, params);
          const values = (result.values as TransactionWithCategory[]) || [];
          return values.map(row => ({
            ...row,
            tags: row.tags ? JSON.parse(row.tags as any) : [],
          }));
        },
        count: async (filters: FilterOptions = {}) => {
          const db = await dbService.getDB();
          const { sql, params } = buildFilterQuery(filters, true);
          const result = await db.query(sql, params);
          return result.values?.[0]?.count || 0;
        },
        getMonthlyStats: async (year: number, month: number) => {
          const db = await dbService.getDB();
          const startOfMonth = dayjs(`${year}-${month}-01`).startOf('month').valueOf();
          const endOfMonth = dayjs(`${year}-${month}-01`).endOf('month').valueOf();

          const result = await db.query(
            `SELECT 
              COALESCE(SUM(CASE WHEN type = 'income' THEN amount ELSE 0 END), 0) as totalIncome,
              COALESCE(SUM(CASE WHEN type = 'expense' THEN amount ELSE 0 END), 0) as totalExpense
             FROM transactions 
             WHERE date >= ? AND date <= ?`,
            [startOfMonth, endOfMonth]
          );

          const stats = result.values?.[0] || { totalIncome: 0, totalExpense: 0 };
          return {
            yearMonth: `${year}-${String(month).padStart(2, '0')}`,
            totalIncome: stats.totalIncome,
            totalExpense: stats.totalExpense,
            balance: stats.totalIncome - stats.totalExpense,
          };
        },
        getCategoryStats: async (year: number, month: number, type: 'income' | 'expense') => {
          const db = await dbService.getDB();
          const startOfMonth = dayjs(`${year}-${month}-01`).startOf('month').valueOf();
          const endOfMonth = dayjs(`${year}-${month}-01`).endOf('month').valueOf();

          const result = await db.query(
            `SELECT 
              c.id as categoryId,
              c.name as categoryName,
              c.icon as categoryIcon,
              c.color as categoryColor,
              t.type,
              COALESCE(SUM(t.amount), 0) as totalAmount,
              COUNT(t.id) as count
             FROM categories c
             LEFT JOIN transactions t ON c.id = t.categoryId 
               AND t.date >= ? AND t.date <= ? AND t.type = ?
             WHERE c.type = ?
             GROUP BY c.id
             HAVING totalAmount > 0
             ORDER BY totalAmount DESC`,
            [startOfMonth, endOfMonth, type, type]
          );

          const stats = (result.values as CategoryStats[]) || [];
          const total = stats.reduce((sum, s) => sum + s.totalAmount, 0);
          
          return stats.map(s => ({
            ...s,
            percentage: total > 0 ? (s.totalAmount / total) * 100 : 0,
          }));
        },
        getDailyStats: async (year: number, month: number, type: 'income' | 'expense') => {
          const db = await dbService.getDB();
          const startOfMonth = dayjs(`${year}-${month}-01`).startOf('month').valueOf();
          const endOfMonth = dayjs(`${year}-${month}-01`).endOf('month').valueOf();

          const result = await db.query(
            `SELECT 
              date(t.date / 1000, 'unixepoch') as date,
              COALESCE(SUM(t.amount), 0) as amount
             FROM transactions t
             WHERE t.date >= ? AND t.date <= ? AND t.type = ?
             GROUP BY date(t.date / 1000, 'unixepoch')
             ORDER BY date ASC`,
            [startOfMonth, endOfMonth, type]
          );

          return (result.values as { date: string; amount: number }[]) || [];
        },
        getAllForBackup: async () => {
          const db = await dbService.getDB();
          const result = await db.query('SELECT * FROM transactions ORDER BY id ASC');
          const values = (result.values as Transaction[]) || [];
          return values.map(row => ({
            ...row,
            tags: row.tags ? JSON.parse(row.tags as any) : [],
          }));
        },
        bulkInsert: async (transactions: Omit<Transaction, 'id'>[]) => {
          await dbService.executeTransaction(async (db: any) => {
            for (const t of transactions) {
              await db.run(
                `INSERT INTO transactions (type, categoryId, subCategoryId, amount, date, note, imageUrl, tags, createdAt, updatedAt)
                 VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
                [t.type, t.categoryId, t.subCategoryId || null, t.amount, t.date, t.note || null, t.imageUrl || null, JSON.stringify(t.tags || []), t.createdAt, t.updatedAt]
              );
            }
          });
        },
        clearAll: async () => {
          const db = await dbService.getDB();
          await db.run('DELETE FROM transactions');
        },
      };
    }
    return TransactionLocalService;
  }

  static async create(transaction: Omit<Transaction, 'id' | 'createdAt' | 'updatedAt'>): Promise<number> {
    const service = await this.getService();
    return service.create(transaction);
  }

  static async update(id: number, updates: Partial<Omit<Transaction, 'id' | 'createdAt'>>): Promise<void> {
    const service = await this.getService();
    return service.update(id, updates);
  }

  static async delete(id: number): Promise<void> {
    const service = await this.getService();
    return service.delete(id);
  }

  static async getById(id: number): Promise<TransactionWithCategory | null> {
    const service = await this.getService();
    return service.getById(id);
  }

  static async getList(filters: FilterOptions = {}, limit?: number, offset?: number): Promise<TransactionWithCategory[]> {
    const service = await this.getService();
    return service.getList(filters, limit, offset);
  }

  static async count(filters: FilterOptions = {}): Promise<number> {
    const service = await this.getService();
    return service.count(filters);
  }

  static async getMonthlyStats(year: number, month: number): Promise<MonthlyStats> {
    const service = await this.getService();
    return service.getMonthlyStats(year, month);
  }

  static async getCategoryStats(year: number, month: number, type: 'income' | 'expense'): Promise<CategoryStats[]> {
    const service = await this.getService();
    return service.getCategoryStats(year, month, type);
  }

  static async getDailyStats(year: number, month: number, type: 'income' | 'expense'): Promise<{ date: string; amount: number }[]> {
    const service = await this.getService();
    return service.getDailyStats(year, month, type);
  }

  static async getAllForBackup(): Promise<Transaction[]> {
    const service = await this.getService();
    return service.getAllForBackup();
  }

  static async bulkInsert(transactions: Omit<Transaction, 'id'>[]): Promise<void> {
    const service = await this.getService();
    return service.bulkInsert(transactions);
  }

  static async clearAll(): Promise<void> {
    const service = await this.getService();
    return service.clearAll();
  }
}

function buildFilterQuery(filters: FilterOptions, countOnly = false): { sql: string; params: any[] } {
  const selectClause = countOnly 
    ? 'SELECT COUNT(*) as count' 
    : 'SELECT t.*, c.name as categoryName, c.icon as categoryIcon, c.color as categoryColor, sc.name as subCategoryName';
  
  let sql = `${selectClause} FROM transactions t LEFT JOIN categories c ON t.categoryId = c.id LEFT JOIN categories sc ON t.subCategoryId = sc.id WHERE 1=1`;
  const params: any[] = [];

  if (filters.type) {
    sql += ' AND t.type = ?';
    params.push(filters.type);
  }

  if (filters.categoryId) {
    sql += ' AND t.categoryId = ?';
    params.push(filters.categoryId);
  }

  if (filters.subCategoryId) {
    sql += ' AND t.subCategoryId = ?';
    params.push(filters.subCategoryId);
  }

  if (filters.startDate) {
    sql += ' AND t.date >= ?';
    params.push(filters.startDate);
  }

  if (filters.endDate) {
    sql += ' AND t.date <= ?';
    params.push(filters.endDate);
  }

  if (filters.keyword) {
    sql += ' AND (t.note LIKE ? OR c.name LIKE ? OR sc.name LIKE ? OR t.tags LIKE ?)';
    const keyword = `%${filters.keyword}%`;
    params.push(keyword, keyword, keyword, keyword);
  }

  if (filters.minAmount !== undefined) {
    sql += ' AND t.amount >= ?';
    params.push(filters.minAmount);
  }

  if (filters.maxAmount !== undefined) {
    sql += ' AND t.amount <= ?';
    params.push(filters.maxAmount);
  }

  if (filters.tags && filters.tags.length > 0) {
    const tagConditions = filters.tags.map(() => 't.tags LIKE ?').join(' OR ');
    sql += ` AND (${tagConditions})`;
    filters.tags.forEach(tag => {
      params.push(`%"${tag}"%`);
    });
  }

  return { sql, params };
}
