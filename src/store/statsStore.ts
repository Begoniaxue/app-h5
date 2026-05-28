import { create } from 'zustand';
import { Budget, MonthlyStats, CategoryStats } from '../types';
import { BudgetService } from '../services/budget';
import { TransactionService } from '../services/transaction';

interface StatsState {
  monthlyStats: MonthlyStats | null;
  categoryStats: CategoryStats[];
  dailyStats: { date: string; amount: number }[];
  budget: Budget | null;
  budgetUsage: { budget: number; used: number; remaining: number; percentage: number } | null;
  loading: boolean;
  error: string | null;
  currentMonth: { year: number; month: number };
  setCurrentMonth: (year: number, month: number) => void;
  fetchMonthlyStats: () => Promise<void>;
  fetchCategoryStats: (type: 'income' | 'expense') => Promise<void>;
  fetchDailyStats: (type: 'income' | 'expense') => Promise<void>;
  fetchBudget: () => Promise<void>;
  setBudget: (amount: number) => Promise<void>;
  fetchAll: () => Promise<void>;
}

export const useStatsStore = create<StatsState>((set, get) => ({
  monthlyStats: null,
  categoryStats: [],
  dailyStats: [],
  budget: null,
  budgetUsage: null,
  loading: false,
  error: null,
  currentMonth: {
    year: new Date().getFullYear(),
    month: new Date().getMonth() + 1,
  },

  setCurrentMonth: (year, month) => {
    set({ currentMonth: { year, month } });
    get().fetchAll();
  },

  fetchMonthlyStats: async () => {
    const { year, month } = get().currentMonth;
    const stats = await TransactionService.getMonthlyStats(year, month);
    set({ monthlyStats: stats });
  },

  fetchCategoryStats: async (type) => {
    const { year, month } = get().currentMonth;
    const stats = await TransactionService.getCategoryStats(year, month, type);
    set({ categoryStats: stats });
  },

  fetchDailyStats: async (type) => {
    const { year, month } = get().currentMonth;
    const stats = await TransactionService.getDailyStats(year, month, type);
    set({ dailyStats: stats });
  },

  fetchBudget: async () => {
    const { year, month } = get().currentMonth;
    const yearMonth = `${year}-${String(month).padStart(2, '0')}`;
    const budget = await BudgetService.getByMonth(yearMonth);
    set({ budget });
    
    if (budget) {
      const { monthlyStats } = get();
      if (monthlyStats) {
        const usage = await BudgetService.getBudgetUsage(yearMonth, monthlyStats.totalExpense);
        set({ budgetUsage: usage });
      }
    } else {
      set({ budgetUsage: null });
    }
  },

  setBudget: async (amount) => {
    const { year, month } = get().currentMonth;
    const yearMonth = `${year}-${String(month).padStart(2, '0')}`;
    await BudgetService.setBudget(yearMonth, amount);
    await get().fetchBudget();
  },

  fetchAll: async () => {
    set({ loading: true, error: null });
    try {
      await get().fetchMonthlyStats();
      await get().fetchBudget();
      set({ loading: false });
    } catch (error) {
      set({ error: (error as Error).message, loading: false });
    }
  },
}));
