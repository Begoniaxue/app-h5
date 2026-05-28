import { Capacitor } from '@capacitor/core';
import { Tag } from '../types';
import { TagLocalService } from './localStorage';
import { TAG_COLORS } from '../constants';

const isNative = Capacitor.isNativePlatform();

export class TagService {
  private static async getService() {
    if (isNative) {
      const { dbService } = await import('./database');
      await dbService.init();
      return {
        getAll: async () => {
          const db = await dbService.getDB();
          const result = await db.query('SELECT * FROM tags ORDER BY usageCount DESC, name ASC');
          return (result.values as Tag[]) || [];
        },
        getById: async (id: number) => {
          const db = await dbService.getDB();
          const result = await db.query('SELECT * FROM tags WHERE id = ?', [id]);
          return (result.values?.[0] as Tag) || null;
        },
        getByName: async (name: string) => {
          const db = await dbService.getDB();
          const result = await db.query('SELECT * FROM tags WHERE name = ?', [name]);
          return (result.values?.[0] as Tag) || null;
        },
        create: async (tag: Omit<Tag, 'id' | 'createdAt' | 'updatedAt' | 'usageCount'>) => {
          const db = await dbService.getDB();
          
          const existingResult = await db.query('SELECT * FROM tags WHERE name = ?', [tag.name]);
          const existing = existingResult.values?.[0] as Tag;
          if (existing) {
            return existing.id;
          }
          
          const now = Date.now();
          const result = await db.run(
            'INSERT INTO tags (name, color, usageCount, createdAt, updatedAt) VALUES (?, ?, 0, ?, ?)',
            [tag.name, tag.color, now, now]
          );
          return result.changes?.lastId || 0;
        },
        update: async (id: number, updates: Partial<Omit<Tag, 'id' | 'createdAt' | 'usageCount'>>) => {
          const db = await dbService.getDB();
          const fields = Object.keys(updates).filter(k => k !== 'id' && k !== 'createdAt' && k !== 'usageCount');
          if (fields.length === 0) return;

          const setClause = fields.map(f => `${f} = ?`).join(', ');
          const params = fields.map(f => (updates as any)[f]);
          params.push(Date.now(), id);

          await db.run(`UPDATE tags SET ${setClause}, updatedAt = ? WHERE id = ?`, params);
        },
        delete: async (id: number) => {
          const db = await dbService.getDB();
          await db.run('DELETE FROM tags WHERE id = ?', [id]);
        },
        getOrCreate: async (name: string, color?: string) => {
          const existing = await this.getByName(name);
          if (existing) {
            return existing.id;
          }
          
          const randomColor = color || TAG_COLORS[Math.floor(Math.random() * TAG_COLORS.length)];
          return this.create({ name, color: randomColor });
        },
      };
    }
    return TagLocalService;
  }

  static async getAll(): Promise<Tag[]> {
    const service = await this.getService();
    return service.getAll();
  }

  static async getById(id: number): Promise<Tag | null> {
    const service = await this.getService();
    return service.getById(id);
  }

  static async getByName(name: string): Promise<Tag | null> {
    const service = await this.getService();
    return service.getByName(name);
  }

  static async create(tag: Omit<Tag, 'id' | 'createdAt' | 'updatedAt' | 'usageCount'>): Promise<number> {
    const service = await this.getService();
    return service.create(tag);
  }

  static async update(id: number, updates: Partial<Omit<Tag, 'id' | 'createdAt' | 'usageCount'>>): Promise<void> {
    const service = await this.getService();
    return service.update(id, updates);
  }

  static async delete(id: number): Promise<void> {
    const service = await this.getService();
    return service.delete(id);
  }

  static async getOrCreate(name: string, color?: string): Promise<number> {
    const service = await this.getService();
    return service.getOrCreate(name, color);
  }
}
