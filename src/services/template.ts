import { Capacitor } from '@capacitor/core';
import { TransactionTemplate, TransactionType } from '../types';
import { TemplateLocalService } from './localStorage';

const isNative = Capacitor.isNativePlatform();

export class TemplateService {
  private static async getService() {
    if (isNative) {
      const { dbService } = await import('./database');
      await dbService.init();
      return {
        getAll: async (type?: TransactionType) => {
          const db = await dbService.getDB();
          let sql = 'SELECT * FROM templates ORDER BY sortOrder ASC, id ASC';
          const params: any[] = [];

          if (type) {
            sql = 'SELECT * FROM templates WHERE type = ? ORDER BY sortOrder ASC, id ASC';
            params.push(type);
          }

          const result = await db.query(sql, params);
          const templates = (result.values as any[]) || [];
          return templates.map(t => ({
            ...t,
            tags: t.tags ? JSON.parse(t.tags) : [],
          })) as TransactionTemplate[];
        },
        getById: async (id: number) => {
          const db = await dbService.getDB();
          const result = await db.query('SELECT * FROM templates WHERE id = ?', [id]);
          const template = result.values?.[0] as any;
          if (!template) return null;
          return {
            ...template,
            tags: template.tags ? JSON.parse(template.tags) : [],
          } as TransactionTemplate;
        },
        create: async (template: Omit<TransactionTemplate, 'id' | 'createdAt' | 'updatedAt'>) => {
          const db = await dbService.getDB();
          const now = Date.now();
          const result = await db.run(
            `INSERT INTO templates (name, type, categoryId, subCategoryId, amount, note, tags, sortOrder, createdAt, updatedAt)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            [
              template.name,
              template.type,
              template.categoryId,
              template.subCategoryId,
              template.amount,
              template.note || null,
              JSON.stringify(template.tags || []),
              template.sortOrder,
              now,
              now,
            ]
          );
          return result.changes?.lastId || 0;
        },
        update: async (id: number, updates: Partial<Omit<TransactionTemplate, 'id' | 'createdAt'>>) => {
          const db = await dbService.getDB();
          const fields = Object.keys(updates).filter(k => k !== 'id' && k !== 'createdAt');
          if (fields.length === 0) return;

          const setClause = fields.map(f => {
            if (f === 'tags') return `${f} = ?`;
            return `${f} = ?`;
          }).join(', ');
          
          const params = fields.map(f => {
            if (f === 'tags') return JSON.stringify((updates as any)[f] || []);
            return (updates as any)[f];
          });
          params.push(Date.now(), id);

          await db.run(`UPDATE templates SET ${setClause}, updatedAt = ? WHERE id = ?`, params);
        },
        delete: async (id: number) => {
          const db = await dbService.getDB();
          await db.run('DELETE FROM templates WHERE id = ?', [id]);
        },
        updateSortOrder: async (ids: number[]) => {
          const db = await dbService.getDB();
          const now = Date.now();
          for (let i = 0; i < ids.length; i++) {
            await db.run(
              'UPDATE templates SET sortOrder = ?, updatedAt = ? WHERE id = ?',
              [i + 1, now, ids[i]]
            );
          }
        },
      };
    }
    return TemplateLocalService;
  }

  static async getAll(type?: TransactionType): Promise<TransactionTemplate[]> {
    const service = await this.getService();
    return service.getAll(type);
  }

  static async getById(id: number): Promise<TransactionTemplate | null> {
    const service = await this.getService();
    return service.getById(id);
  }

  static async create(template: Omit<TransactionTemplate, 'id' | 'createdAt' | 'updatedAt'>): Promise<number> {
    const service = await this.getService();
    return service.create(template);
  }

  static async update(id: number, updates: Partial<Omit<TransactionTemplate, 'id' | 'createdAt'>>): Promise<void> {
    const service = await this.getService();
    return service.update(id, updates);
  }

  static async delete(id: number): Promise<void> {
    const service = await this.getService();
    return service.delete(id);
  }

  static async updateSortOrder(ids: number[]): Promise<void> {
    const service = await this.getService();
    return service.updateSortOrder(ids);
  }
}
