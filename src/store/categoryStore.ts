import { create } from 'zustand';
import { Category, CategoryWithChildren, TransactionType } from '../types';
import { CategoryService } from '../services/category';

interface CategoryState {
  categories: Category[];
  categoryTree: CategoryWithChildren[];
  loading: boolean;
  error: string | null;
  fetchCategories: (type?: TransactionType) => Promise<void>;
  fetchCategoryTree: (type?: TransactionType) => Promise<void>;
  addCategory: (category: Omit<Category, 'id' | 'createdAt' | 'updatedAt'>) => Promise<number>;
  updateCategory: (id: number, updates: Partial<Category>) => Promise<void>;
  deleteCategory: (id: number) => Promise<void>;
  getCategoryById: (id: number) => Category | undefined;
  getTree: (type?: TransactionType) => Promise<CategoryWithChildren[]>;
  getByParentId: (parentId: number | null) => Promise<Category[]>;
  updateSortOrder: (ids: number[]) => Promise<void>;
  restoreDefaults: () => Promise<void>;
}

export const useCategoryStore = create<CategoryState>((set, get) => ({
  categories: [],
  categoryTree: [],
  loading: false,
  error: null,

  fetchCategories: async (type?: TransactionType) => {
    set({ loading: true, error: null });
    try {
      const categories = await CategoryService.getAll(type);
      set({ categories, loading: false });
    } catch (error) {
      set({ error: (error as Error).message, loading: false });
    }
  },

  fetchCategoryTree: async (type?: TransactionType) => {
    set({ loading: true, error: null });
    try {
      const categoryTree = await CategoryService.getTree(type);
      set({ categoryTree, loading: false });
    } catch (error) {
      set({ error: (error as Error).message, loading: false });
    }
  },

  addCategory: async (category) => {
    const id = await CategoryService.create(category);
    await get().fetchCategories();
    return id;
  },

  updateCategory: async (id, updates) => {
    await CategoryService.update(id, updates);
    await get().fetchCategories();
  },

  deleteCategory: async (id) => {
    await CategoryService.delete(id);
    await get().fetchCategories();
  },

  getCategoryById: (id) => {
    return get().categories.find(c => c.id === id);
  },

  getTree: async (type?: TransactionType) => {
    return await CategoryService.getTree(type);
  },

  getByParentId: async (parentId: number | null) => {
    return await CategoryService.getByParentId(parentId);
  },

  updateSortOrder: async (ids: number[]) => {
    await CategoryService.updateSortOrder(ids);
    await get().fetchCategories();
  },

  restoreDefaults: async () => {
    await CategoryService.restoreDefaults();
    await get().fetchCategories();
  },
}));
