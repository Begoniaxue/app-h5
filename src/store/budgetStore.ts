import { create } from 'zustand';
import { Budget, CategoryBudget, BudgetPeriod, BudgetUsage, CategoryBudgetUsage } from '../types';
import { BudgetService, CategoryBudgetService } from '../services/budget';

interface BudgetState {
  budgets: Budget[];
  currentBudget: Budget | null;
  categoryBudgets: CategoryBudget[];
  budgetUsage: BudgetUsage | null;
  categoryBudgetUsages: CategoryBudgetUsage[];
  loading: boolean;
  error: string | null;
  currentPeriod: { year: number; month: number };
  setCurrentPeriod: (year: number, month: number) => void;
  fetchBudgets: () => Promise<void>;
  fetchCurrentBudget: (period?: BudgetPeriod) => Promise<void>;
  setBudget: (amount: number, period?: BudgetPeriod) => Promise<number>;
  deleteBudget: (period?: BudgetPeriod) => Promise<void>;
  fetchBudgetUsage: (totalExpense: number, period?: BudgetPeriod) => Promise<void>;
  fetchCategoryBudgets: (period: BudgetPeriod, periodKey: string) => Promise<void>;
  fetchCategoryBudgetUsage: (period: BudgetPeriod, periodKey: string) => Promise<void>;
  setCategoryBudget: (categoryId: number, period: BudgetPeriod, periodKey: string, amount: number) => Promise<number>;
  deleteCategoryBudget: (id: number) => Promise<void>;
  getCategoryBudgetByCategory: (categoryId: number, period: BudgetPeriod, periodKey: string) => Promise<CategoryBudget | null>;
}

export const useBudgetStore = create<BudgetState>((set, get) => ({
  budgets: [],
  currentBudget: null,
  categoryBudgets: [],
  budgetUsage: null,
  categoryBudgetUsages: [],
  loading: false,
  error: null,
  currentPeriod: {
    year: new Date().getFullYear(),
    month: new Date().getMonth() + 1,
  },

  setCurrentPeriod: (year, month) => {
    set({ currentPeriod: { year, month } });
  },

  fetchBudgets: async () => {
    set({ loading: true, error: null });
    try {
      const budgets = await BudgetService.getAll();
      set({ budgets, loading: false });
    } catch (error) {
      set({ error: (error as Error).message, loading: false });
    }
  },

  fetchCurrentBudget: async (period: BudgetPeriod = 'monthly') => {
    set({ loading: true, error: null });
    try {
      const { year, month } = get().currentPeriod;
      const yearMonth = `${year}-${String(month).padStart(2, '0')}`;
      const budget = await BudgetService.getByMonth(yearMonth, period);
      set({ currentBudget: budget, loading: false });
    } catch (error) {
      set({ error: (error as Error).message, loading: false });
    }
  },

  setBudget: async (amount: number, period: BudgetPeriod = 'monthly') => {
    const { year, month } = get().currentPeriod;
    const yearMonth = `${year}-${String(month).padStart(2, '0')}`;
    const id = await BudgetService.setBudget(yearMonth, amount, period);
    await get().fetchCurrentBudget(period);
    await get().fetchBudgets();
    return id;
  },

  deleteBudget: async (period: BudgetPeriod = 'monthly') => {
    const { year, month } = get().currentPeriod;
    const yearMonth = `${year}-${String(month).padStart(2, '0')}`;
    await BudgetService.delete(yearMonth, period);
    await get().fetchCurrentBudget(period);
    await get().fetchBudgets();
  },

  fetchBudgetUsage: async (totalExpense: number, period: BudgetPeriod = 'monthly') => {
    const { year, month } = get().currentPeriod;
    const yearMonth = `${year}-${String(month).padStart(2, '0')}`;
    const usage = await BudgetService.getBudgetUsage(yearMonth, totalExpense, period);
    set({ budgetUsage: usage });
  },

  fetchCategoryBudgets: async (period: BudgetPeriod, periodKey: string) => {
    set({ loading: true, error: null });
    try {
      const categoryBudgets = await CategoryBudgetService.getAllByPeriod(period, periodKey);
      set({ categoryBudgets, loading: false });
    } catch (error) {
      set({ error: (error as Error).message, loading: false });
    }
  },

  fetchCategoryBudgetUsage: async (period: BudgetPeriod, periodKey: string) => {
    set({ loading: true, error: null });
    try {
      const usages = await CategoryBudgetService.getAllBudgetUsage(period, periodKey);
      set({ categoryBudgetUsages: usages, loading: false });
    } catch (error) {
      set({ error: (error as Error).message, loading: false });
    }
  },

  setCategoryBudget: async (categoryId: number, period: BudgetPeriod, periodKey: string, amount: number) => {
    const id = await CategoryBudgetService.setBudget(categoryId, period, periodKey, amount);
    await get().fetchCategoryBudgets(period, periodKey);
    return id;
  },

  deleteCategoryBudget: async (id: number) => {
    await CategoryBudgetService.delete(id);
    const { categoryBudgets } = get();
    set({ categoryBudgets: categoryBudgets.filter(cb => cb.id !== id) });
  },

  getCategoryBudgetByCategory: async (categoryId: number, period: BudgetPeriod, periodKey: string) => {
    return await CategoryBudgetService.getByCategory(categoryId, period, periodKey);
  },
}));
