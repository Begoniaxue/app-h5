import { create } from 'zustand';
import { Transaction, TransactionWithCategory, FilterOptions } from '../types';
import { TransactionService } from '../services/transaction';

interface TransactionState {
  transactions: TransactionWithCategory[];
  loading: boolean;
  error: string | null;
  total: number;
  filters: FilterOptions;
  setFilters: (filters: FilterOptions) => void;
  resetFilters: () => void;
  fetchTransactions: (filters?: FilterOptions, limit?: number, offset?: number) => Promise<void>;
  addTransaction: (transaction: Omit<Transaction, 'id' | 'createdAt' | 'updatedAt'>) => Promise<number>;
  updateTransaction: (id: number, updates: Partial<Transaction>) => Promise<void>;
  deleteTransaction: (id: number) => Promise<void>;
  loadMore: (limit: number) => Promise<void>;
  hasMore: boolean;
}

export const useTransactionStore = create<TransactionState>((set, get) => ({
  transactions: [],
  loading: false,
  error: null,
  total: 0,
  filters: {},
  hasMore: true,

  setFilters: (filters) => {
    set({ filters, transactions: [], hasMore: true });
    get().fetchTransactions(filters, 20);
  },

  resetFilters: () => {
    set({ filters: {}, transactions: [], hasMore: true });
  },

  fetchTransactions: async (filters, limit, offset = 0) => {
    set({ loading: true, error: null });
    try {
      const currentFilters = filters || get().filters;
      const [transactions, total] = await Promise.all([
        TransactionService.getList(currentFilters, limit, offset),
        TransactionService.count(currentFilters),
      ]);
      
      if (offset === 0) {
        set({ transactions, total, loading: false, hasMore: limit ? transactions.length >= limit : false });
      } else {
        set({
          transactions: [...get().transactions, ...transactions],
          total,
          loading: false,
          hasMore: limit ? transactions.length >= limit : false,
        });
      }
    } catch (error) {
      set({ error: (error as Error).message, loading: false });
    }
  },

  addTransaction: async (transaction) => {
    const id = await TransactionService.create(transaction);
    await get().fetchTransactions();
    return id;
  },

  updateTransaction: async (id, updates) => {
    await TransactionService.update(id, updates);
    await get().fetchTransactions();
  },

  deleteTransaction: async (id) => {
    await TransactionService.delete(id);
    const { transactions } = get();
    set({ transactions: transactions.filter(t => t.id !== id), total: get().total - 1 });
  },

  loadMore: async (limit) => {
    const { transactions, hasMore, loading } = get();
    if (!hasMore || loading) return;
    await get().fetchTransactions(undefined, limit, transactions.length);
  },
}));
