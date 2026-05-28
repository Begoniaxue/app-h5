export type TransactionType = 'income' | 'expense';

export type BudgetPeriod = 'monthly' | 'weekly';

export type BudgetAlertLevel = 'normal' | 'warning' | 'danger' | 'over';

export interface Category {
  id: number;
  name: string;
  type: TransactionType;
  icon: string;
  color: string;
  isDefault: number;
  sortOrder: number;
  parentId: number | null;
  createdAt: number;
  updatedAt: number;
}

export interface CategoryWithChildren extends Category {
  children?: CategoryWithChildren[];
}

export interface Transaction {
  id: number;
  type: TransactionType;
  categoryId: number;
  subCategoryId: number | null;
  amount: number;
  date: number;
  note?: string;
  imageUrl?: string;
  tags: string[];
  createdAt: number;
  updatedAt: number;
}

export interface Budget {
  id: number;
  yearMonth: string;
  amount: number;
  period: BudgetPeriod;
  createdAt: number;
  updatedAt: number;
}

export interface CategoryBudget {
  id: number;
  categoryId: number;
  period: BudgetPeriod;
  periodKey: string;
  amount: number;
  createdAt: number;
  updatedAt: number;
}

export interface TransactionTemplate {
  id: number;
  name: string;
  type: TransactionType;
  categoryId: number;
  subCategoryId: number | null;
  amount: number;
  note?: string;
  tags: string[];
  sortOrder: number;
  createdAt: number;
  updatedAt: number;
}

export interface Tag {
  id: number;
  name: string;
  color: string;
  usageCount: number;
  createdAt: number;
  updatedAt: number;
}

export interface TransactionWithCategory extends Transaction {
  categoryName: string;
  categoryIcon: string;
  categoryColor: string;
  subCategoryName?: string;
}

export interface MonthlyStats {
  yearMonth: string;
  totalIncome: number;
  totalExpense: number;
  balance: number;
}

export interface CategoryStats {
  categoryId: number;
  categoryName: string;
  categoryIcon: string;
  categoryColor: string;
  type: TransactionType;
  totalAmount: number;
  count: number;
  percentage: number;
}

export interface FilterOptions {
  type?: TransactionType;
  categoryId?: number;
  subCategoryId?: number;
  startDate?: number;
  endDate?: number;
  keyword?: string;
  minAmount?: number;
  maxAmount?: number;
  tags?: string[];
}

export interface BudgetUsage {
  budget: number;
  used: number;
  remaining: number;
  percentage: number;
  alertLevel: BudgetAlertLevel;
}

export interface CategoryBudgetUsage extends BudgetUsage {
  categoryId: number;
  categoryName: string;
  categoryIcon: string;
  categoryColor: string;
}

export interface BackupData {
  version: string;
  exportedAt: number;
  categories: Category[];
  transactions: Transaction[];
  budgets: Budget[];
  categoryBudgets: CategoryBudget[];
  templates: TransactionTemplate[];
  tags: Tag[];
}
