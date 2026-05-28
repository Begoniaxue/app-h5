import { Capacitor } from '@capacitor/core';
import { Category, TransactionType } from '../types';
import { CategoryLocalService } from './localStorage';

const isNative = Capacitor.isNativePlatform();

export class CategoryService {
  private static async getService() {
    if (isNative) {
      const { dbService } = await import('./database');
      await dbService.init();
      return {
        getAll: async (type?: TransactionType) => {
          const db = await dbService.getDB();
          let sql = 'SELECT * FROM categories ORDER BY sortOrder ASC, id ASC';
          const params: any[] = [];

          if (type) {
            sql = 'SELECT * FROM categories WHERE type = ? ORDER BY sortOrder ASC, id ASC';
            params.push(type);
          }

          const result = await db.query(sql, params);
          return (result.values as Category[]) || [];
        },
        getById: async (id: number) => {
          const db = await dbService.getDB();
          const result = await db.query('SELECT * FROM categories WHERE id = ?', [id]);
          return (result.values?.[0] as Category) || null;
        },
        getByParentId: async (parentId: number | null) => {
          const db = await dbService.getDB();
          const sql = parentId === null 
            ? 'SELECT * FROM categories WHERE parentId IS NULL ORDER BY sortOrder ASC, id ASC'
            : 'SELECT * FROM categories WHERE parentId = ? ORDER BY sortOrder ASC, id ASC';
          const params = parentId === null ? [] : [parentId];
          const result = await db.query(sql, params);
          return (result.values as Category[]) || [];
        },
        getTree: async (type?: TransactionType) => {
          const db = await dbService.getDB();
          let sql = 'SELECT * FROM categories WHERE parentId IS NULL';
          const params: any[] = [];

          if (type) {
            sql = 'SELECT * FROM categories WHERE parentId IS NULL AND type = ?';
            params.push(type);
          }

          const result = await db.query(sql + ' ORDER BY sortOrder ASC, id ASC', params);
          const rootCategories = (result.values as Category[]) || [];

          const tree: any[] = [];
          for (const parent of rootCategories) {
            const childrenResult = await db.query(
              'SELECT * FROM categories WHERE parentId = ? ORDER BY sortOrder ASC, id ASC',
              [parent.id]
            );
            tree.push({
              ...parent,
              children: (childrenResult.values as Category[]) || [],
            });
          }
          return tree;
        },
        create: async (category: Omit<Category, 'id' | 'createdAt' | 'updatedAt'>) => {
          const db = await dbService.getDB();
          const now = Date.now();
          const result = await db.run(
            `INSERT INTO categories (name, type, icon, color, isDefault, sortOrder, parentId, createdAt, updatedAt)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            [category.name, category.type, category.icon, category.color, category.isDefault, category.sortOrder, category.parentId, now, now]
          );
          return result.changes?.lastId || 0;
        },
        update: async (id: number, updates: Partial<Omit<Category, 'id' | 'createdAt'>>) => {
          const db = await dbService.getDB();
          const fields = Object.keys(updates).filter(k => k !== 'id' && k !== 'createdAt');
          if (fields.length === 0) return;

          const setClause = fields.map(f => `${f} = ?`).join(', ');
          const params = fields.map(f => (updates as any)[f]);
          params.push(Date.now(), id);

          await db.run(`UPDATE categories SET ${setClause}, updatedAt = ? WHERE id = ?`, params);
        },
        updateSortOrder: async (ids: number[]) => {
          const db = await dbService.getDB();
          const now = Date.now();
          for (let i = 0; i < ids.length; i++) {
            await db.run(
              'UPDATE categories SET sortOrder = ?, updatedAt = ? WHERE id = ?',
              [i + 1, now, ids[i]]
            );
          }
        },
        delete: async (id: number) => {
          const db = await dbService.getDB();
          const result = await db.query('SELECT * FROM categories WHERE id = ?', [id]);
          const category = result.values?.[0] as Category;
          if (!category) return;
          if (category.isDefault === 1 && category.parentId === null) {
            throw new Error('默认主分类不能删除');
          }
          await db.run('DELETE FROM categories WHERE id = ? OR parentId = ?', [id, id]);
        },
        restoreDefaults: async () => {
          const { dbService } = await import('./database');
          await dbService.restoreDefaultCategories();
        },
      };
    }
    return CategoryLocalService;
  }

  static async getAll(type?: TransactionType): Promise<Category[]> {
    const service = await this.getService();
    return service.getAll(type);
  }

  static async getById(id: number): Promise<Category | null> {
    const service = await this.getService();
    return service.getById(id);
  }

  static async getByParentId(parentId: number | null): Promise<Category[]> {
    const service = await this.getService();
    return service.getByParentId(parentId);
  }

  static async getTree(type?: TransactionType): Promise<any[]> {
    const service = await this.getService();
    return service.getTree(type);
  }

  static async create(category: Omit<Category, 'id' | 'createdAt' | 'updatedAt'>): Promise<number> {
    const service = await this.getService();
    return service.create(category);
  }

  static async update(id: number, updates: Partial<Omit<Category, 'id' | 'createdAt'>>): Promise<void> {
    const service = await this.getService();
    return service.update(id, updates);
  }

  static async updateSortOrder(ids: number[]): Promise<void> {
    const service = await this.getService();
    return service.updateSortOrder(ids);
  }

  static async delete(id: number): Promise<void> {
    const service = await this.getService();
    return service.delete(id);
  }

  static async restoreDefaults(): Promise<void> {
    const service = await this.getService();
    return service.restoreDefaults();
  }
}
