import { Capacitor } from '@capacitor/core';
import { CapacitorSQLite, SQLiteDBConnection } from '@capacitor-community/sqlite';
import { DATABASE_NAME, DATABASE_VERSION, DEFAULT_CATEGORIES, DEFAULT_SUB_CATEGORIES, DEFAULT_TAGS, DEFAULT_TEMPLATES } from '../constants';
import { Category, Transaction, Budget } from '../types';

class DatabaseService {
  private db: any = null;
  private isInitialized = false;

  async init(): Promise<void> {
    if (this.isInitialized) return;

    try {
      const platform = Capacitor.getPlatform();
      
      if (platform === 'web') {
        await this.initWebSQL();
      } else {
        await this.initNativeSQL();
      }
      
      this.isInitialized = true;
    } catch (error) {
      console.error('Database initialization failed:', error);
      throw new Error('数据库初始化失败');
    }
  }

  private async initNativeSQL(): Promise<void> {
    try {
      await CapacitorSQLite.createConnection({
        database: DATABASE_NAME,
        encrypted: false,
        mode: 'no-encryption',
        readonly: false,
      });
      
      const db = (CapacitorSQLite as any);
      this.db = {
        open: async () => { await db.open({ database: DATABASE_NAME }); },
        execute: async (sql: string) => { await db.execute({ database: DATABASE_NAME, statements: sql }); },
        run: async (sql: string, params: any[] = []) => { 
          return await db.run({ database: DATABASE_NAME, statement: sql, values: params });
        },
        query: async (sql: string, params: any[] = []) => { 
          const result = await db.query({ database: DATABASE_NAME, statement: sql, values: params });
          return { values: result.values || [] };
        },
        close: async () => { await db.closeConnection({ database: DATABASE_NAME }); },
      };
      
      await this.db.open();
      await this.createTables();
      await this.migrateDatabase();
      await this.initDefaultCategories();
      await this.initDefaultSubCategories();
      await this.initDefaultTags();
      await this.initDefaultTemplates();
    } catch (error) {
      console.error('Native SQL init failed:', error);
      throw error;
    }
  }

  private async initWebSQL(): Promise<void> {
    try {
      await CapacitorSQLite.open({
        database: DATABASE_NAME,
        readonly: false,
      });

      const db = (CapacitorSQLite as any);
      this.db = {
        open: async () => {},
        execute: async (sql: string) => { await db.execute({ database: DATABASE_NAME, statements: sql }); },
        run: async (sql: string, params: any[] = []) => { 
          return await db.run({ database: DATABASE_NAME, statement: sql, values: params });
        },
        query: async (sql: string, params: any[] = []) => { 
          const result = await db.query({ database: DATABASE_NAME, statement: sql, values: params });
          return { values: result.values || [] };
        },
        close: async () => {},
      };
      
      await this.createTables();
      await this.migrateDatabase();
      await this.initDefaultCategories();
      await this.initDefaultSubCategories();
      await this.initDefaultTags();
      await this.initDefaultTemplates();
    } catch (error) {
      console.error('Web SQL init failed:', error);
      throw error;
    }
  }

  private async createTables(): Promise<void> {
    if (!this.db) throw new Error('Database not initialized');

    const createCategoryTable = `
      CREATE TABLE IF NOT EXISTS categories (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL,
        type TEXT NOT NULL CHECK(type IN ('income', 'expense')),
        icon TEXT NOT NULL,
        color TEXT NOT NULL,
        isDefault INTEGER DEFAULT 0,
        sortOrder INTEGER DEFAULT 0,
        parentId INTEGER,
        createdAt INTEGER NOT NULL,
        updatedAt INTEGER NOT NULL,
        FOREIGN KEY (parentId) REFERENCES categories(id) ON DELETE CASCADE
      );
    `;

    const createTransactionTable = `
      CREATE TABLE IF NOT EXISTS transactions (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        type TEXT NOT NULL CHECK(type IN ('income', 'expense')),
        categoryId INTEGER NOT NULL,
        subCategoryId INTEGER,
        amount REAL NOT NULL CHECK(amount > 0),
        date INTEGER NOT NULL,
        note TEXT,
        imageUrl TEXT,
        tags TEXT,
        createdAt INTEGER NOT NULL,
        updatedAt INTEGER NOT NULL
      );
    `;

    const createBudgetTable = `
      CREATE TABLE IF NOT EXISTS budgets (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        yearMonth TEXT NOT NULL,
        amount REAL NOT NULL CHECK(amount >= 0),
        period TEXT NOT NULL DEFAULT 'monthly',
        createdAt INTEGER NOT NULL,
        updatedAt INTEGER NOT NULL,
        UNIQUE(yearMonth, period)
      );
    `;

    const createCategoryBudgetTable = `
      CREATE TABLE IF NOT EXISTS categoryBudgets (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        categoryId INTEGER NOT NULL,
        period TEXT NOT NULL,
        periodKey TEXT NOT NULL,
        amount REAL NOT NULL CHECK(amount >= 0),
        createdAt INTEGER NOT NULL,
        updatedAt INTEGER NOT NULL,
        UNIQUE(categoryId, period, periodKey)
      );
    `;

    const createTemplateTable = `
      CREATE TABLE IF NOT EXISTS templates (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL,
        type TEXT NOT NULL CHECK(type IN ('income', 'expense')),
        categoryId INTEGER NOT NULL,
        subCategoryId INTEGER,
        amount REAL NOT NULL CHECK(amount > 0),
        note TEXT,
        tags TEXT,
        sortOrder INTEGER DEFAULT 0,
        createdAt INTEGER NOT NULL,
        updatedAt INTEGER NOT NULL
      );
    `;

    const createTagTable = `
      CREATE TABLE IF NOT EXISTS tags (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL UNIQUE,
        color TEXT NOT NULL,
        usageCount INTEGER DEFAULT 0,
        createdAt INTEGER NOT NULL,
        updatedAt INTEGER NOT NULL
      );
    `;

    const createIndexTransactionDate = `
      CREATE INDEX IF NOT EXISTS idx_transactions_date ON transactions(date);
    `;

    const createIndexTransactionCategory = `
      CREATE INDEX IF NOT EXISTS idx_transactions_category ON transactions(categoryId);
    `;

    const createIndexTransactionType = `
      CREATE INDEX IF NOT EXISTS idx_transactions_type ON transactions(type);
    `;

    const createIndexCategoryParent = `
      CREATE INDEX IF NOT EXISTS idx_categories_parent ON categories(parentId);
    `;

    await this.db.execute(createCategoryTable);
    await this.db.execute(createTransactionTable);
    await this.db.execute(createBudgetTable);
    await this.db.execute(createCategoryBudgetTable);
    await this.db.execute(createTemplateTable);
    await this.db.execute(createTagTable);
    await this.db.execute(createIndexTransactionDate);
    await this.db.execute(createIndexTransactionCategory);
    await this.db.execute(createIndexTransactionType);
    await this.db.execute(createIndexCategoryParent);
  }

  private async migrateDatabase(): Promise<void> {
    if (!this.db) throw new Error('Database not initialized');

    const result = await this.db.query('PRAGMA user_version');
    const currentVersion = result.values?.[0]?.user_version || 0;

    if (currentVersion < 2) {
      await this.migrateToV2();
      await this.db.execute('PRAGMA user_version = 2');
    }
  }

  private async migrateToV2(): Promise<void> {
    if (!this.db) return;

    try {
      const categoryColumns = await this.db.query("PRAGMA table_info(categories)");
      const hasParentId = categoryColumns.values?.some((col: any) => col.name === 'parentId');
      if (!hasParentId) {
        await this.db.execute('ALTER TABLE categories ADD COLUMN parentId INTEGER');
      }

      const transactionColumns = await this.db.query("PRAGMA table_info(transactions)");
      const hasSubCategoryId = transactionColumns.values?.some((col: any) => col.name === 'subCategoryId');
      const hasTags = transactionColumns.values?.some((col: any) => col.name === 'tags');
      if (!hasSubCategoryId) {
        await this.db.execute('ALTER TABLE transactions ADD COLUMN subCategoryId INTEGER');
      }
      if (!hasTags) {
        await this.db.execute('ALTER TABLE transactions ADD COLUMN tags TEXT');
      }

      const budgetColumns = await this.db.query("PRAGMA table_info(budgets)");
      const hasPeriod = budgetColumns.values?.some((col: any) => col.name === 'period');
      if (!hasPeriod) {
        await this.db.execute('ALTER TABLE budgets ADD COLUMN period TEXT NOT NULL DEFAULT "monthly"');
        await this.db.execute('DROP INDEX IF EXISTS budgets_yearMonth_unique');
        await this.db.execute('CREATE UNIQUE INDEX IF NOT EXISTS budgets_yearMonth_period ON budgets(yearMonth, period)');
      }

      const tableCheck = await this.db.query("SELECT name FROM sqlite_master WHERE type='table' AND name='categoryBudgets'");
      if (!tableCheck.values?.length) {
        await this.db.execute(`
          CREATE TABLE categoryBudgets (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            categoryId INTEGER NOT NULL,
            period TEXT NOT NULL,
            periodKey TEXT NOT NULL,
            amount REAL NOT NULL CHECK(amount >= 0),
            createdAt INTEGER NOT NULL,
            updatedAt INTEGER NOT NULL,
            UNIQUE(categoryId, period, periodKey)
          )
        `);
      }

      const templateCheck = await this.db.query("SELECT name FROM sqlite_master WHERE type='table' AND name='templates'");
      if (!templateCheck.values?.length) {
        await this.db.execute(`
          CREATE TABLE templates (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            name TEXT NOT NULL,
            type TEXT NOT NULL CHECK(type IN ('income', 'expense')),
            categoryId INTEGER NOT NULL,
            subCategoryId INTEGER,
            amount REAL NOT NULL CHECK(amount > 0),
            note TEXT,
            tags TEXT,
            sortOrder INTEGER DEFAULT 0,
            createdAt INTEGER NOT NULL,
            updatedAt INTEGER NOT NULL
          )
        `);
      }

      const tagCheck = await this.db.query("SELECT name FROM sqlite_master WHERE type='table' AND name='tags'");
      if (!tagCheck.values?.length) {
        await this.db.execute(`
          CREATE TABLE tags (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            name TEXT NOT NULL UNIQUE,
            color TEXT NOT NULL,
            usageCount INTEGER DEFAULT 0,
            createdAt INTEGER NOT NULL,
            updatedAt INTEGER NOT NULL
          )
        `);
      }

      await this.db.execute('CREATE INDEX IF NOT EXISTS idx_categories_parent ON categories(parentId)');
      
      await this.initDefaultCategories();
      await this.initDefaultSubCategories();
      await this.initDefaultTags();
      await this.initDefaultTemplates();
    } catch (error) {
      console.error('Migration to v2 failed:', error);
    }
  }

  private async initDefaultCategories(): Promise<void> {
    if (!this.db) throw new Error('Database not initialized');

    const result = await this.db.query('SELECT COUNT(*) as count FROM categories WHERE parentId IS NULL');
    const count = result.values?.[0]?.count || 0;

    if (count === 0) {
      const now = Date.now();
      for (const category of DEFAULT_CATEGORIES) {
        await this.db.run(
          `INSERT INTO categories (name, type, icon, color, isDefault, sortOrder, parentId, createdAt, updatedAt)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [category.name, category.type, category.icon, category.color, category.isDefault, category.sortOrder, null, now, now]
        );
      }
    }
  }

  private async initDefaultSubCategories(): Promise<void> {
    if (!this.db) throw new Error('Database not initialized');

    const result = await this.db.query('SELECT COUNT(*) as count FROM categories WHERE parentId IS NOT NULL');
    const count = result.values?.[0]?.count || 0;

    if (count === 0) {
      const now = Date.now();
      for (const subCat of DEFAULT_SUB_CATEGORIES) {
        const parentResult = await this.db.query('SELECT id FROM categories WHERE name = ? AND parentId IS NULL', [subCat.parentName]);
        const parentId = parentResult.values?.[0]?.id;
        if (parentId) {
          await this.db.run(
            `INSERT INTO categories (name, type, icon, color, isDefault, sortOrder, parentId, createdAt, updatedAt)
             VALUES (?, 'expense', ?, ?, 1, ?, ?, ?, ?)`,
            [subCat.name, subCat.icon, subCat.color, subCat.sortOrder, parentId, now, now]
          );
        }
      }
    }
  }

  private async initDefaultTags(): Promise<void> {
    if (!this.db) throw new Error('Database not initialized');

    const result = await this.db.query('SELECT COUNT(*) as count FROM tags');
    const count = result.values?.[0]?.count || 0;

    if (count === 0) {
      const now = Date.now();
      for (const tag of DEFAULT_TAGS) {
        await this.db.run(
          'INSERT INTO tags (name, color, usageCount, createdAt, updatedAt) VALUES (?, ?, 0, ?, ?)',
          [tag.name, tag.color, now, now]
        );
      }
    }
  }

  private async initDefaultTemplates(): Promise<void> {
    if (!this.db) throw new Error('Database not initialized');

    const result = await this.db.query('SELECT COUNT(*) as count FROM templates');
    const count = result.values?.[0]?.count || 0;

    if (count === 0) {
      const now = Date.now();
      for (const template of DEFAULT_TEMPLATES) {
        await this.db.run(
          `INSERT INTO templates (name, type, categoryId, subCategoryId, amount, note, tags, sortOrder, createdAt, updatedAt)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [template.name, template.type, template.categoryId, template.subCategoryId, template.amount, template.note, JSON.stringify(template.tags), template.sortOrder, now, now]
        );
      }
    }
  }

  async restoreDefaultCategories(): Promise<void> {
    if (!this.db) throw new Error('Database not initialized');

    await this.executeTransaction(async (db) => {
      await db.run('DELETE FROM categories WHERE isDefault = 0 OR parentId IS NOT NULL');
      await db.run('DELETE FROM categories WHERE isDefault = 1 AND parentId IS NOT NULL');
      await db.run('DELETE FROM categories WHERE isDefault = 1 AND parentId IS NULL');
      
      const now = Date.now();
      const parentIdMap: Record<string, number> = {};

      for (const category of DEFAULT_CATEGORIES) {
        const result = await db.run(
          `INSERT INTO categories (name, type, icon, color, isDefault, sortOrder, parentId, createdAt, updatedAt)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [category.name, category.type, category.icon, category.color, category.isDefault, category.sortOrder, null, now, now]
        );
        parentIdMap[category.name] = result.changes?.lastId || 0;
      }

      for (const subCat of DEFAULT_SUB_CATEGORIES) {
        const parentId = parentIdMap[subCat.parentName];
        if (parentId) {
          await db.run(
            `INSERT INTO categories (name, type, icon, color, isDefault, sortOrder, parentId, createdAt, updatedAt)
             VALUES (?, 'expense', ?, ?, 1, ?, ?, ?, ?)`,
            [subCat.name, subCat.icon, subCat.color, subCat.sortOrder, parentId, now, now]
          );
        }
      }
    });
  }

  async close(): Promise<void> {
    if (this.db) {
      await this.db.close();
      this.db = null;
      this.isInitialized = false;
    }
  }

  async getDB(): Promise<any> {
    if (!this.db || !this.isInitialized) {
      await this.init();
    }
    return this.db;
  }

  async executeTransaction<T>(callback: (db: any) => Promise<T>): Promise<T> {
    const db = await this.getDB();
    try {
      await db.execute('BEGIN TRANSACTION');
      const result = await callback(db);
      await db.execute('COMMIT');
      return result;
    } catch (error) {
      await db.execute('ROLLBACK');
      throw error;
    }
  }
}

export const dbService = new DatabaseService();
