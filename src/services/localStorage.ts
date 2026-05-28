import { Category, Transaction, Budget, TransactionWithCategory, FilterOptions, MonthlyStats, CategoryStats, CategoryBudget, TransactionTemplate, Tag, BudgetPeriod, BudgetUsage, CategoryBudgetUsage, TransactionType } from '../types';
import { DEFAULT_CATEGORIES, DEFAULT_SUB_CATEGORIES, DEFAULT_TAGS, DEFAULT_TEMPLATES, STORAGE_KEYS } from '../constants';
import dayjs from 'dayjs';
import isoWeek from 'dayjs/plugin/isoWeek';
import { getBudgetAlertLevel, getWeekRangeByKey } from '../utils';

dayjs.extend(isoWeek);

class LocalStorageDB {
  private static instance: LocalStorageDB;
  private initialized = false;
  private dbVersion = 0;

  static getInstance(): LocalStorageDB {
    if (!LocalStorageDB.instance) {
      LocalStorageDB.instance = new LocalStorageDB();
    }
    return LocalStorageDB.instance;
  }

  async init(): Promise<void> {
    if (this.initialized) return;
    
    const initialized = localStorage.getItem(STORAGE_KEYS.INITIALIZED);
    const dbVersion = parseInt(localStorage.getItem(STORAGE_KEYS.DB_VERSION) || '0', 10);
    this.dbVersion = dbVersion;
    
    if (!initialized) {
      this.initializeDefaultData();
    } else if (dbVersion < 2) {
      this.migrateToV2();
    }
    
    this.initialized = true;
  }

  private initializeDefaultData(): void {
    const now = Date.now();
    const categories: Category[] = [];
    let nextId = 1;

    for (const cat of DEFAULT_CATEGORIES) {
      categories.push({
        id: nextId++,
        ...cat,
        createdAt: now,
        updatedAt: now,
      });
    }

    const parentIdMap: Record<string, number> = {};
    categories.forEach(cat => {
      if (cat.parentId === null) {
        parentIdMap[cat.name] = cat.id;
      }
    });

    for (const subCat of DEFAULT_SUB_CATEGORIES) {
      const parentId = parentIdMap[subCat.parentName];
      if (parentId) {
        categories.push({
          id: nextId++,
          name: subCat.name,
          type: 'expense',
          icon: subCat.icon,
          color: subCat.color,
          isDefault: 1,
          sortOrder: subCat.sortOrder,
          parentId,
          createdAt: now,
          updatedAt: now,
        });
      }
    }
    
    const tags: Tag[] = DEFAULT_TAGS.map((tag, index) => ({
      id: index + 1,
      ...tag,
      usageCount: 0,
      createdAt: now,
      updatedAt: now,
    }));

    const templates: TransactionTemplate[] = DEFAULT_TEMPLATES.map((template, index) => ({
      id: index + 1,
      ...template,
      createdAt: now,
      updatedAt: now,
    }));
    
    localStorage.setItem(STORAGE_KEYS.CATEGORIES, JSON.stringify(categories));
    localStorage.setItem(STORAGE_KEYS.TRANSACTIONS, JSON.stringify([]));
    localStorage.setItem(STORAGE_KEYS.BUDGETS, JSON.stringify([]));
    localStorage.setItem(STORAGE_KEYS.CATEGORY_BUDGETS, JSON.stringify([]));
    localStorage.setItem(STORAGE_KEYS.TEMPLATES, JSON.stringify(templates));
    localStorage.setItem(STORAGE_KEYS.TAGS, JSON.stringify(tags));
    localStorage.setItem(STORAGE_KEYS.INITIALIZED, '1');
    localStorage.setItem(STORAGE_KEYS.DB_VERSION, '2');
    this.dbVersion = 2;
  }

  private migrateToV2(): void {
    const now = Date.now();
    
    const categories = this.getCategories();
    const transactions = this.getTransactions();
    const budgets = this.getBudgets();

    const parentIdMap: Record<string, number> = {};
    categories.forEach(cat => {
      if ((cat as any).parentId === undefined) {
        (cat as any).parentId = null;
      }
      if (cat.parentId === null) {
        parentIdMap[cat.name] = cat.id;
      }
    });

    let nextCatId = Math.max(...categories.map(c => c.id), 0) + 1;
    const existingSubCatNames = new Set(categories.filter(c => c.parentId !== null).map(c => c.name));

    for (const subCat of DEFAULT_SUB_CATEGORIES) {
      const parentId = parentIdMap[subCat.parentName];
      if (parentId && !existingSubCatNames.has(subCat.name)) {
        categories.push({
          id: nextCatId++,
          name: subCat.name,
          type: 'expense',
          icon: subCat.icon,
          color: subCat.color,
          isDefault: 1,
          sortOrder: subCat.sortOrder,
          parentId,
          createdAt: now,
          updatedAt: now,
        });
      }
    }

    transactions.forEach(tx => {
      if ((tx as any).subCategoryId === undefined) {
        (tx as any).subCategoryId = null;
      }
      if ((tx as any).tags === undefined) {
        (tx as any).tags = [];
      }
    });

    budgets.forEach(budget => {
      if ((budget as any).period === undefined) {
        (budget as any).period = 'monthly';
      }
    });

    this.saveCategories(categories);
    this.saveTransactions(transactions);
    this.saveBudgets(budgets);

    if (!localStorage.getItem(STORAGE_KEYS.CATEGORY_BUDGETS)) {
      localStorage.setItem(STORAGE_KEYS.CATEGORY_BUDGETS, JSON.stringify([]));
    }

    if (!localStorage.getItem(STORAGE_KEYS.TAGS)) {
      const tags: Tag[] = DEFAULT_TAGS.map((tag, index) => ({
        id: index + 1,
        ...tag,
        usageCount: 0,
        createdAt: now,
        updatedAt: now,
      }));
      localStorage.setItem(STORAGE_KEYS.TAGS, JSON.stringify(tags));
    }

    if (!localStorage.getItem(STORAGE_KEYS.TEMPLATES)) {
      const templates: TransactionTemplate[] = DEFAULT_TEMPLATES.map((template, index) => ({
        id: index + 1,
        ...template,
        createdAt: now,
        updatedAt: now,
      }));
      localStorage.setItem(STORAGE_KEYS.TEMPLATES, JSON.stringify(templates));
    }

    localStorage.setItem(STORAGE_KEYS.DB_VERSION, '2');
    this.dbVersion = 2;
  }

  getCategories(): Category[] {
    const data = localStorage.getItem(STORAGE_KEYS.CATEGORIES);
    return data ? JSON.parse(data) : [];
  }

  saveCategories(categories: Category[]): void {
    localStorage.setItem(STORAGE_KEYS.CATEGORIES, JSON.stringify(categories));
  }

  getTransactions(): Transaction[] {
    const data = localStorage.getItem(STORAGE_KEYS.TRANSACTIONS);
    return data ? JSON.parse(data) : [];
  }

  saveTransactions(transactions: Transaction[]): void {
    localStorage.setItem(STORAGE_KEYS.TRANSACTIONS, JSON.stringify(transactions));
  }

  getBudgets(): Budget[] {
    const data = localStorage.getItem(STORAGE_KEYS.BUDGETS);
    return data ? JSON.parse(data) : [];
  }

  saveBudgets(budgets: Budget[]): void {
    localStorage.setItem(STORAGE_KEYS.BUDGETS, JSON.stringify(budgets));
  }

  getCategoryBudgets(): CategoryBudget[] {
    const data = localStorage.getItem(STORAGE_KEYS.CATEGORY_BUDGETS);
    return data ? JSON.parse(data) : [];
  }

  saveCategoryBudgets(budgets: CategoryBudget[]): void {
    localStorage.setItem(STORAGE_KEYS.CATEGORY_BUDGETS, JSON.stringify(budgets));
  }

  getTemplates(): TransactionTemplate[] {
    const data = localStorage.getItem(STORAGE_KEYS.TEMPLATES);
    return data ? JSON.parse(data) : [];
  }

  saveTemplates(templates: TransactionTemplate[]): void {
    localStorage.setItem(STORAGE_KEYS.TEMPLATES, JSON.stringify(templates));
  }

  getTags(): Tag[] {
    const data = localStorage.getItem(STORAGE_KEYS.TAGS);
    return data ? JSON.parse(data) : [];
  }

  saveTags(tags: Tag[]): void {
    localStorage.setItem(STORAGE_KEYS.TAGS, JSON.stringify(tags));
  }

  restoreDefaultCategories(): void {
    const now = Date.now();
    const categories: Category[] = [];
    let nextId = 1;

    for (const cat of DEFAULT_CATEGORIES) {
      categories.push({
        id: nextId++,
        ...cat,
        createdAt: now,
        updatedAt: now,
      });
    }

    const parentIdMap: Record<string, number> = {};
    categories.forEach(cat => {
      if (cat.parentId === null) {
        parentIdMap[cat.name] = cat.id;
      }
    });

    for (const subCat of DEFAULT_SUB_CATEGORIES) {
      const parentId = parentIdMap[subCat.parentName];
      if (parentId) {
        categories.push({
          id: nextId++,
          name: subCat.name,
          type: 'expense',
          icon: subCat.icon,
          color: subCat.color,
          isDefault: 1,
          sortOrder: subCat.sortOrder,
          parentId,
          createdAt: now,
          updatedAt: now,
        });
      }
    }

    this.saveCategories(categories);
  }

  clearAll(): void {
    localStorage.removeItem(STORAGE_KEYS.CATEGORIES);
    localStorage.removeItem(STORAGE_KEYS.TRANSACTIONS);
    localStorage.removeItem(STORAGE_KEYS.BUDGETS);
    localStorage.removeItem(STORAGE_KEYS.CATEGORY_BUDGETS);
    localStorage.removeItem(STORAGE_KEYS.TEMPLATES);
    localStorage.removeItem(STORAGE_KEYS.TAGS);
    localStorage.removeItem(STORAGE_KEYS.INITIALIZED);
    localStorage.removeItem(STORAGE_KEYS.DB_VERSION);
    this.initialized = false;
    this.dbVersion = 0;
  }
}

export const localStorageDB = LocalStorageDB.getInstance();

export class CategoryLocalService {
  static async getAll(type?: 'income' | 'expense'): Promise<Category[]> {
    await localStorageDB.init();
    const categories = localStorageDB.getCategories();
    let result = type ? categories.filter((c) => c.type === type) : categories;
    return result.sort((a, b) => a.sortOrder - b.sortOrder || a.id - b.id);
  }

  static async getById(id: number): Promise<Category | null> {
    await localStorageDB.init();
    const categories = localStorageDB.getCategories();
    return categories.find((c) => c.id === id) || null;
  }

  static async getByParentId(parentId: number | null): Promise<Category[]> {
    await localStorageDB.init();
    const categories = localStorageDB.getCategories();
    return categories
      .filter((c) => c.parentId === parentId)
      .sort((a, b) => a.sortOrder - b.sortOrder || a.id - b.id);
  }

  static async getTree(type?: 'income' | 'expense'): Promise<Category[]> {
    await localStorageDB.init();
    const categories = localStorageDB.getCategories();
    let filtered = type ? categories.filter((c) => c.type === type) : categories;
    
    const rootCategories = filtered
      .filter((c) => c.parentId === null)
      .sort((a, b) => a.sortOrder - b.sortOrder || a.id - b.id);
    
    return rootCategories.map(parent => ({
      ...parent,
      children: filtered
        .filter((c) => c.parentId === parent.id)
        .sort((a, b) => a.sortOrder - b.sortOrder || a.id - b.id),
    }));
  }

  static async create(category: Omit<Category, 'id' | 'createdAt' | 'updatedAt'>): Promise<number> {
    await localStorageDB.init();
    const categories = localStorageDB.getCategories();
    const maxId = categories.reduce((max, c) => Math.max(max, c.id), 0);
    const now = Date.now();
    
    const newCategory: Category = {
      ...category,
      id: maxId + 1,
      createdAt: now,
      updatedAt: now,
    };
    
    categories.push(newCategory);
    localStorageDB.saveCategories(categories);
    return newCategory.id;
  }

  static async update(id: number, updates: Partial<Omit<Category, 'id' | 'createdAt'>>): Promise<void> {
    await localStorageDB.init();
    const categories = localStorageDB.getCategories();
    const index = categories.findIndex((c) => c.id === id);
    
    if (index !== -1) {
      categories[index] = {
        ...categories[index],
        ...updates,
        updatedAt: Date.now(),
      };
      localStorageDB.saveCategories(categories);
    }
  }

  static async updateSortOrder(ids: number[]): Promise<void> {
    await localStorageDB.init();
    const categories = localStorageDB.getCategories();
    
    ids.forEach((id, index) => {
      const category = categories.find((c) => c.id === id);
      if (category) {
        category.sortOrder = index + 1;
        category.updatedAt = Date.now();
      }
    });
    
    localStorageDB.saveCategories(categories);
  }

  static async delete(id: number): Promise<void> {
    await localStorageDB.init();
    const categories = localStorageDB.getCategories();
    const category = categories.find((c) => c.id === id);
    
    if (category && category.isDefault === 1 && category.parentId === null) {
      throw new Error('默认主分类不能删除');
    }
    
    localStorageDB.saveCategories(categories.filter((c) => c.id !== id && c.parentId !== id));
  }

  static async restoreDefaults(): Promise<void> {
    await localStorageDB.init();
    localStorageDB.restoreDefaultCategories();
  }
}

export class TransactionLocalService {
  private static async updateTagUsage(tags: string[], increment: number): Promise<void> {
    const allTags = localStorageDB.getTags();
    tags.forEach(tagName => {
      const tag = allTags.find(t => t.name === tagName);
      if (tag) {
        tag.usageCount = Math.max(0, tag.usageCount + increment);
        tag.updatedAt = Date.now();
      }
    });
    localStorageDB.saveTags(allTags);
  }

  static async create(transaction: Omit<Transaction, 'id' | 'createdAt' | 'updatedAt'>): Promise<number> {
    await localStorageDB.init();
    const transactions = localStorageDB.getTransactions();
    const maxId = transactions.reduce((max, t) => Math.max(max, t.id), 0);
    const now = Date.now();
    
    const newTransaction: Transaction = {
      ...transaction,
      tags: transaction.tags || [],
      subCategoryId: transaction.subCategoryId || null,
      id: maxId + 1,
      createdAt: now,
      updatedAt: now,
    };
    
    transactions.push(newTransaction);
    localStorageDB.saveTransactions(transactions);

    if (newTransaction.tags.length > 0) {
      await this.updateTagUsage(newTransaction.tags, 1);
    }
    
    return newTransaction.id;
  }

  static async update(id: number, updates: Partial<Omit<Transaction, 'id' | 'createdAt'>>): Promise<void> {
    await localStorageDB.init();
    const transactions = localStorageDB.getTransactions();
    const index = transactions.findIndex((t) => t.id === id);
    
    if (index !== -1) {
      const oldTags = transactions[index].tags || [];
      const newTags = updates.tags || oldTags;

      const removedTags = oldTags.filter(t => !newTags.includes(t));
      const addedTags = newTags.filter(t => !oldTags.includes(t));

      if (removedTags.length > 0) {
        await this.updateTagUsage(removedTags, -1);
      }
      if (addedTags.length > 0) {
        await this.updateTagUsage(addedTags, 1);
      }

      transactions[index] = {
        ...transactions[index],
        ...updates,
        updatedAt: Date.now(),
      };
      localStorageDB.saveTransactions(transactions);
    }
  }

  static async delete(id: number): Promise<void> {
    await localStorageDB.init();
    const transactions = localStorageDB.getTransactions();
    const tx = transactions.find((t) => t.id === id);
    
    if (tx && tx.tags && tx.tags.length > 0) {
      await this.updateTagUsage(tx.tags, -1);
    }
    
    localStorageDB.saveTransactions(transactions.filter((t) => t.id !== id));
  }

  static async getById(id: number): Promise<TransactionWithCategory | null> {
    await localStorageDB.init();
    const transactions = localStorageDB.getTransactions();
    const categories = localStorageDB.getCategories();
    
    const tx = transactions.find((t) => t.id === id);
    if (!tx) return null;
    
    const category = categories.find((c) => c.id === tx.categoryId);
    const subCategory = tx.subCategoryId ? categories.find((c) => c.id === tx.subCategoryId) : undefined;
    return {
      ...tx,
      categoryName: category?.name || '未知',
      categoryIcon: category?.icon || '📦',
      categoryColor: category?.color || '#6b7280',
      subCategoryName: subCategory?.name,
    };
  }

  static async getList(filters: FilterOptions = {}, limit?: number, offset?: number): Promise<TransactionWithCategory[]> {
    await localStorageDB.init();
    const transactions = localStorageDB.getTransactions();
    const categories = localStorageDB.getCategories();
    
    let filtered = transactions;
    
    if (filters.type) {
      filtered = filtered.filter((t) => t.type === filters.type);
    }
    if (filters.categoryId) {
      filtered = filtered.filter((t) => t.categoryId === filters.categoryId);
    }
    if (filters.subCategoryId) {
      filtered = filtered.filter((t) => t.subCategoryId === filters.subCategoryId);
    }
    if (filters.startDate) {
      filtered = filtered.filter((t) => t.date >= filters.startDate!);
    }
    if (filters.endDate) {
      filtered = filtered.filter((t) => t.date <= filters.endDate!);
    }
    if (filters.keyword) {
      const keyword = filters.keyword.toLowerCase();
      filtered = filtered.filter((t) => {
        const category = categories.find((c) => c.id === t.categoryId);
        const subCategory = t.subCategoryId ? categories.find((c) => c.id === t.subCategoryId) : undefined;
        return (
          t.note?.toLowerCase().includes(keyword) ||
          category?.name.toLowerCase().includes(keyword) ||
          subCategory?.name.toLowerCase().includes(keyword) ||
          t.tags?.some(tag => tag.toLowerCase().includes(keyword))
        );
      });
    }
    if (filters.minAmount !== undefined) {
      filtered = filtered.filter((t) => t.amount >= filters.minAmount!);
    }
    if (filters.maxAmount !== undefined) {
      filtered = filtered.filter((t) => t.amount <= filters.maxAmount!);
    }
    if (filters.tags && filters.tags.length > 0) {
      filtered = filtered.filter((t) => 
        filters.tags!.some(tag => t.tags?.includes(tag))
      );
    }
    
    filtered.sort((a, b) => b.date - a.date || b.id - a.id);
    
    if (offset) {
      filtered = filtered.slice(offset);
    }
    if (limit) {
      filtered = filtered.slice(0, limit);
    }
    
    return filtered.map((tx) => {
      const category = categories.find((c) => c.id === tx.categoryId);
      const subCategory = tx.subCategoryId ? categories.find((c) => c.id === tx.subCategoryId) : undefined;
      return {
        ...tx,
        categoryName: category?.name || '未知',
        categoryIcon: category?.icon || '📦',
        categoryColor: category?.color || '#6b7280',
        subCategoryName: subCategory?.name,
      };
    });
  }

  static async count(filters: FilterOptions = {}): Promise<number> {
    const list = await this.getList(filters);
    return list.length;
  }

  static async getMonthlyStats(year: number, month: number): Promise<MonthlyStats> {
    await localStorageDB.init();
    const transactions = localStorageDB.getTransactions();
    const startOfMonth = dayjs(`${year}-${month}-01`).startOf('month').valueOf();
    const endOfMonth = dayjs(`${year}-${month}-01`).endOf('month').valueOf();
    
    const monthTx = transactions.filter((t) => t.date >= startOfMonth && t.date <= endOfMonth);
    
    const totalIncome = monthTx.filter((t) => t.type === 'income').reduce((sum, t) => sum + t.amount, 0);
    const totalExpense = monthTx.filter((t) => t.type === 'expense').reduce((sum, t) => sum + t.amount, 0);
    
    return {
      yearMonth: `${year}-${String(month).padStart(2, '0')}`,
      totalIncome,
      totalExpense,
      balance: totalIncome - totalExpense,
    };
  }

  static async getCategoryStats(year: number, month: number, type: 'income' | 'expense'): Promise<CategoryStats[]> {
    await localStorageDB.init();
    const transactions = localStorageDB.getTransactions();
    const categories = localStorageDB.getCategories();
    const startOfMonth = dayjs(`${year}-${month}-01`).startOf('month').valueOf();
    const endOfMonth = dayjs(`${year}-${month}-01`).endOf('month').valueOf();
    
    const monthTx = transactions.filter(
      (t) => t.date >= startOfMonth && t.date <= endOfMonth && t.type === type
    );
    
    const typeCategories = categories.filter((c) => c.type === type);
    const total = monthTx.reduce((sum, t) => sum + t.amount, 0);
    
    const stats: CategoryStats[] = [];
    
    for (const category of typeCategories) {
      const catTx = monthTx.filter((t) => t.categoryId === category.id);
      const totalAmount = catTx.reduce((sum, t) => sum + t.amount, 0);
      
      if (totalAmount > 0) {
        stats.push({
          categoryId: category.id,
          categoryName: category.name,
          categoryIcon: category.icon,
          categoryColor: category.color,
          type,
          totalAmount,
          count: catTx.length,
          percentage: total > 0 ? (totalAmount / total) * 100 : 0,
        });
      }
    }
    
    return stats.sort((a, b) => b.totalAmount - a.totalAmount);
  }

  static async getDailyStats(year: number, month: number, type: 'income' | 'expense'): Promise<{ date: string; amount: number }[]> {
    await localStorageDB.init();
    const transactions = localStorageDB.getTransactions();
    const startOfMonth = dayjs(`${year}-${month}-01`).startOf('month').valueOf();
    const endOfMonth = dayjs(`${year}-${month}-01`).endOf('month').valueOf();
    
    const monthTx = transactions.filter(
      (t) => t.date >= startOfMonth && t.date <= endOfMonth && t.type === type
    );
    
    const dailyMap: Record<string, number> = {};
    
    for (const tx of monthTx) {
      const dateKey = dayjs(tx.date).format('YYYY-MM-DD');
      dailyMap[dateKey] = (dailyMap[dateKey] || 0) + tx.amount;
    }
    
    return Object.entries(dailyMap)
      .map(([date, amount]) => ({ date, amount }))
      .sort((a, b) => a.date.localeCompare(b.date));
  }

  static async getAllForBackup(): Promise<Transaction[]> {
    await localStorageDB.init();
    return localStorageDB.getTransactions();
  }

  static async bulkInsert(transactions: Omit<Transaction, 'id'>[]): Promise<void> {
    await localStorageDB.init();
    const existingTx = localStorageDB.getTransactions();
    const maxId = existingTx.reduce((max, t) => Math.max(max, t.id), 0);
    
    const newTx = transactions.map((tx, index) => ({
      ...tx,
      id: maxId + index + 1,
    }));
    
    localStorageDB.saveTransactions([...existingTx, ...newTx]);
  }

  static async clearAll(): Promise<void> {
    await localStorageDB.init();
    localStorageDB.saveTransactions([]);
  }
}

export class BudgetLocalService {
  static async getByMonth(yearMonth: string, period: BudgetPeriod = 'monthly'): Promise<Budget | null> {
    await localStorageDB.init();
    const budgets = localStorageDB.getBudgets();
    return budgets.find((b) => b.yearMonth === yearMonth && b.period === period) || null;
  }

  static async getAll(): Promise<Budget[]> {
    await localStorageDB.init();
    return localStorageDB.getBudgets();
  }

  static async setBudget(yearMonth: string, amount: number, period: BudgetPeriod = 'monthly'): Promise<number> {
    await localStorageDB.init();
    const budgets = localStorageDB.getBudgets();
    const now = Date.now();
    
    const existingIndex = budgets.findIndex((b) => b.yearMonth === yearMonth && b.period === period);
    
    if (existingIndex !== -1) {
      budgets[existingIndex] = {
        ...budgets[existingIndex],
        amount,
        updatedAt: now,
      };
      localStorageDB.saveBudgets(budgets);
      return budgets[existingIndex].id;
    } else {
      const maxId = budgets.reduce((max, b) => Math.max(max, b.id), 0);
      const newBudget: Budget = {
        id: maxId + 1,
        yearMonth,
        amount,
        period,
        createdAt: now,
        updatedAt: now,
      };
      budgets.push(newBudget);
      localStorageDB.saveBudgets(budgets);
      return newBudget.id;
    }
  }

  static async delete(yearMonth: string, period: BudgetPeriod = 'monthly'): Promise<void> {
    await localStorageDB.init();
    const budgets = localStorageDB.getBudgets();
    localStorageDB.saveBudgets(budgets.filter((b) => !(b.yearMonth === yearMonth && b.period === period)));
  }

  static async getBudgetUsage(periodKey: string, totalExpense: number, period: BudgetPeriod = 'monthly'): Promise<BudgetUsage> {
    const budget = await this.getByMonth(periodKey, period);
    const budgetAmount = budget?.amount || 0;
    const percentage = budgetAmount > 0 ? Math.min(100, (totalExpense / budgetAmount) * 100) : 0;
    
    return {
      budget: budgetAmount,
      used: totalExpense,
      remaining: Math.max(0, budgetAmount - totalExpense),
      percentage,
      alertLevel: getBudgetAlertLevel(percentage),
    };
  }
}

export class CategoryBudgetLocalService {
  static async getAll(): Promise<CategoryBudget[]> {
    await localStorageDB.init();
    return localStorageDB.getCategoryBudgets();
  }

  static async getByCategory(categoryId: number, period: BudgetPeriod, periodKey: string): Promise<CategoryBudget | null> {
    await localStorageDB.init();
    const budgets = localStorageDB.getCategoryBudgets();
    return budgets.find((b) => b.categoryId === categoryId && b.period === period && b.periodKey === periodKey) || null;
  }

  static async getAllByPeriod(period: BudgetPeriod, periodKey: string): Promise<CategoryBudget[]> {
    await localStorageDB.init();
    const budgets = localStorageDB.getCategoryBudgets();
    return budgets.filter((b) => b.period === period && b.periodKey === periodKey);
  }

  static async setBudget(categoryId: number, period: BudgetPeriod, periodKey: string, amount: number): Promise<number> {
    await localStorageDB.init();
    const budgets = localStorageDB.getCategoryBudgets();
    const now = Date.now();
    
    const existingIndex = budgets.findIndex((b) => b.categoryId === categoryId && b.period === period && b.periodKey === periodKey);
    
    if (existingIndex !== -1) {
      budgets[existingIndex] = {
        ...budgets[existingIndex],
        amount,
        updatedAt: now,
      };
      localStorageDB.saveCategoryBudgets(budgets);
      return budgets[existingIndex].id;
    } else {
      const maxId = budgets.reduce((max, b) => Math.max(max, b.id), 0);
      const newBudget: CategoryBudget = {
        id: maxId + 1,
        categoryId,
        period,
        periodKey,
        amount,
        createdAt: now,
        updatedAt: now,
      };
      budgets.push(newBudget);
      localStorageDB.saveCategoryBudgets(budgets);
      return newBudget.id;
    }
  }

  static async delete(id: number): Promise<void> {
    await localStorageDB.init();
    const budgets = localStorageDB.getCategoryBudgets();
    localStorageDB.saveCategoryBudgets(budgets.filter((b) => b.id !== id));
  }

  static async getBudgetUsage(categoryId: number, period: BudgetPeriod, periodKey: string, totalExpense: number): Promise<CategoryBudgetUsage | null> {
    await localStorageDB.init();
    const budget = await this.getByCategory(categoryId, period, periodKey);
    const categories = localStorageDB.getCategories();
    const category = categories.find(c => c.id === categoryId);
    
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
  }

  static async getAllBudgetUsage(period: BudgetPeriod, periodKey: string): Promise<CategoryBudgetUsage[]> {
    await localStorageDB.init();
    const budgets = await this.getAllByPeriod(period, periodKey);
    const transactions = localStorageDB.getTransactions();
    const categories = localStorageDB.getCategories();
    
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

    const periodTx = transactions.filter((t) => t.date >= start && t.date <= end && t.type === 'expense');

    return budgets.map(budget => {
      const category = categories.find(c => c.id === budget.categoryId);
      if (!category) return null;
      
      const catTx = periodTx.filter((t) => t.categoryId === budget.categoryId);
      const totalAmount = catTx.reduce((sum, t) => sum + t.amount, 0);
      const percentage = budget.amount > 0 ? Math.min(100, (totalAmount / budget.amount) * 100) : 0;
      
      return {
        categoryId: budget.categoryId,
        categoryName: category.name,
        categoryIcon: category.icon,
        categoryColor: category.color,
        budget: budget.amount,
        used: totalAmount,
        remaining: Math.max(0, budget.amount - totalAmount),
        percentage,
        alertLevel: getBudgetAlertLevel(percentage),
      };
    }).filter((b): b is CategoryBudgetUsage => b !== null);
  }
}

export class TemplateLocalService {
  static async getAll(type?: TransactionType): Promise<TransactionTemplate[]> {
    await localStorageDB.init();
    const templates = localStorageDB.getTemplates();
    let result = type ? templates.filter((t) => t.type === type) : templates;
    return result.sort((a, b) => a.sortOrder - b.sortOrder || a.id - b.id);
  }

  static async getById(id: number): Promise<TransactionTemplate | null> {
    await localStorageDB.init();
    const templates = localStorageDB.getTemplates();
    return templates.find((t) => t.id === id) || null;
  }

  static async create(template: Omit<TransactionTemplate, 'id' | 'createdAt' | 'updatedAt'>): Promise<number> {
    await localStorageDB.init();
    const templates = localStorageDB.getTemplates();
    const maxId = templates.reduce((max, t) => Math.max(max, t.id), 0);
    const now = Date.now();
    
    const newTemplate: TransactionTemplate = {
      ...template,
      id: maxId + 1,
      createdAt: now,
      updatedAt: now,
    };
    
    templates.push(newTemplate);
    localStorageDB.saveTemplates(templates);
    return newTemplate.id;
  }

  static async update(id: number, updates: Partial<Omit<TransactionTemplate, 'id' | 'createdAt'>>): Promise<void> {
    await localStorageDB.init();
    const templates = localStorageDB.getTemplates();
    const index = templates.findIndex((t) => t.id === id);
    
    if (index !== -1) {
      templates[index] = {
        ...templates[index],
        ...updates,
        updatedAt: Date.now(),
      };
      localStorageDB.saveTemplates(templates);
    }
  }

  static async delete(id: number): Promise<void> {
    await localStorageDB.init();
    const templates = localStorageDB.getTemplates();
    localStorageDB.saveTemplates(templates.filter((t) => t.id !== id));
  }

  static async updateSortOrder(ids: number[]): Promise<void> {
    await localStorageDB.init();
    const templates = localStorageDB.getTemplates();
    
    ids.forEach((id, index) => {
      const template = templates.find((t) => t.id === id);
      if (template) {
        template.sortOrder = index + 1;
        template.updatedAt = Date.now();
      }
    });
    
    localStorageDB.saveTemplates(templates);
  }
}

export class TagLocalService {
  static async getAll(): Promise<Tag[]> {
    await localStorageDB.init();
    const tags = localStorageDB.getTags();
    return tags.sort((a, b) => b.usageCount - a.usageCount || a.name.localeCompare(b.name));
  }

  static async getById(id: number): Promise<Tag | null> {
    await localStorageDB.init();
    const tags = localStorageDB.getTags();
    return tags.find((t) => t.id === id) || null;
  }

  static async getByName(name: string): Promise<Tag | null> {
    await localStorageDB.init();
    const tags = localStorageDB.getTags();
    return tags.find((t) => t.name === name) || null;
  }

  static async create(tag: Omit<Tag, 'id' | 'createdAt' | 'updatedAt' | 'usageCount'>): Promise<number> {
    await localStorageDB.init();
    const tags = localStorageDB.getTags();
    
    const existing = tags.find((t) => t.name === tag.name);
    if (existing) {
      return existing.id;
    }
    
    const maxId = tags.reduce((max, t) => Math.max(max, t.id), 0);
    const now = Date.now();
    
    const newTag: Tag = {
      ...tag,
      id: maxId + 1,
      usageCount: 0,
      createdAt: now,
      updatedAt: now,
    };
    
    tags.push(newTag);
    localStorageDB.saveTags(tags);
    return newTag.id;
  }

  static async update(id: number, updates: Partial<Omit<Tag, 'id' | 'createdAt' | 'usageCount'>>): Promise<void> {
    await localStorageDB.init();
    const tags = localStorageDB.getTags();
    const index = tags.findIndex((t) => t.id === id);
    
    if (index !== -1) {
      tags[index] = {
        ...tags[index],
        ...updates,
        updatedAt: Date.now(),
      };
      localStorageDB.saveTags(tags);
    }
  }

  static async delete(id: number): Promise<void> {
    await localStorageDB.init();
    const tags = localStorageDB.getTags();
    localStorageDB.saveTags(tags.filter((t) => t.id !== id));
  }

  static async getOrCreate(name: string, color?: string): Promise<number> {
    const existing = await this.getByName(name);
    if (existing) {
      return existing.id;
    }
    
    const colors = ['#ef4444', '#f97316', '#f59e0b', '#eab308', '#84cc16', '#22c55e', '#10b981', '#14b8a6', '#06b6d4', '#0ea5e9', '#3b82f6', '#6366f1', '#8b5cf6', '#a855f7', '#d946ef', '#ec4899', '#f43f5e'];
    const randomColor = color || colors[Math.floor(Math.random() * colors.length)];
    
    return this.create({ name, color: randomColor });
  }
}
