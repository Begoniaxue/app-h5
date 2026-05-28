import { Category, TransactionType, BudgetPeriod, Tag, TransactionTemplate } from '../types';

export const DEFAULT_CATEGORIES: Omit<Category, 'id' | 'createdAt' | 'updatedAt'>[] = [
  { name: '餐饮', type: 'expense', icon: '🍜', color: '#ef4444', isDefault: 1, sortOrder: 1, parentId: null },
  { name: '交通', type: 'expense', icon: '🚗', color: '#f97316', isDefault: 1, sortOrder: 2, parentId: null },
  { name: '购物', type: 'expense', icon: '🛍️', color: '#eab308', isDefault: 1, sortOrder: 3, parentId: null },
  { name: '娱乐', type: 'expense', icon: '🎮', color: '#22c55e', isDefault: 1, sortOrder: 4, parentId: null },
  { name: '居住', type: 'expense', icon: '🏠', color: '#14b8a6', isDefault: 1, sortOrder: 5, parentId: null },
  { name: '医疗', type: 'expense', icon: '💊', color: '#06b6d4', isDefault: 1, sortOrder: 6, parentId: null },
  { name: '教育', type: 'expense', icon: '📚', color: '#3b82f6', isDefault: 1, sortOrder: 7, parentId: null },
  { name: '通讯', type: 'expense', icon: '📱', color: '#8b5cf6', isDefault: 1, sortOrder: 8, parentId: null },
  { name: '其他支出', type: 'expense', icon: '📦', color: '#6b7280', isDefault: 1, sortOrder: 9, parentId: null },
  { name: '工资', type: 'income', icon: '💰', color: '#10b981', isDefault: 1, sortOrder: 1, parentId: null },
  { name: '奖金', type: 'income', icon: '🎁', color: '#059669', isDefault: 1, sortOrder: 2, parentId: null },
  { name: '投资', type: 'income', icon: '📈', color: '#0d9488', isDefault: 1, sortOrder: 3, parentId: null },
  { name: '兼职', type: 'income', icon: '💼', color: '#0891b2', isDefault: 1, sortOrder: 4, parentId: null },
  { name: '其他收入', type: 'income', icon: '💵', color: '#6b7280', isDefault: 1, sortOrder: 5, parentId: null },
];

export const DEFAULT_SUB_CATEGORIES: Array<{ parentName: string; name: string; icon: string; color: string; sortOrder: number }> = [
  { parentName: '餐饮', name: '早餐', icon: '🍳', color: '#fca5a5', sortOrder: 1 },
  { parentName: '餐饮', name: '午餐', icon: '🍱', color: '#fca5a5', sortOrder: 2 },
  { parentName: '餐饮', name: '晚餐', icon: '🍲', color: '#fca5a5', sortOrder: 3 },
  { parentName: '餐饮', name: '外卖', icon: '🥡', color: '#fca5a5', sortOrder: 4 },
  { parentName: '餐饮', name: '水果', icon: '🍎', color: '#fca5a5', sortOrder: 5 },
  { parentName: '餐饮', name: '零食', icon: '🍪', color: '#fca5a5', sortOrder: 6 },
  { parentName: '交通', name: '地铁', icon: '🚇', color: '#fdba74', sortOrder: 1 },
  { parentName: '交通', name: '公交', icon: '🚌', color: '#fdba74', sortOrder: 2 },
  { parentName: '交通', name: '打车', icon: '🚕', color: '#fdba74', sortOrder: 3 },
  { parentName: '交通', name: '加油', icon: '⛽', color: '#fdba74', sortOrder: 4 },
  { parentName: '交通', name: '停车', icon: '🅿️', color: '#fdba74', sortOrder: 5 },
  { parentName: '购物', name: '服饰', icon: '👕', color: '#fde047', sortOrder: 1 },
  { parentName: '购物', name: '数码', icon: '📱', color: '#fde047', sortOrder: 2 },
  { parentName: '购物', name: '家居', icon: '🛋️', color: '#fde047', sortOrder: 3 },
  { parentName: '购物', name: '美妆', icon: '💄', color: '#fde047', sortOrder: 4 },
  { parentName: '娱乐', name: '电影', icon: '🎬', color: '#86efac', sortOrder: 1 },
  { parentName: '娱乐', name: '游戏', icon: '🎮', color: '#86efac', sortOrder: 2 },
  { parentName: '娱乐', name: '运动', icon: '⚽', color: '#86efac', sortOrder: 3 },
  { parentName: '娱乐', name: '旅行', icon: '✈️', color: '#86efac', sortOrder: 4 },
  { parentName: '居住', name: '房租', icon: '🏠', color: '#5eead4', sortOrder: 1 },
  { parentName: '居住', name: '水电', icon: '💡', color: '#5eead4', sortOrder: 2 },
  { parentName: '居住', name: '物业', icon: '🏢', color: '#5eead4', sortOrder: 3 },
  { parentName: '教育', name: '学费', icon: '🎓', color: '#93c5fd', sortOrder: 1 },
  { parentName: '教育', name: '书籍', icon: '📚', color: '#93c5fd', sortOrder: 2 },
  { parentName: '教育', name: '培训', icon: '👨‍🏫', color: '#93c5fd', sortOrder: 3 },
];

export const EMOJI_ICONS = [
  '🍜', '🍱', '🍲', '🥡', '🍳', '🍎', '🍪', '🍰', '☕', '🍵',
  '🚗', '🚕', '🚌', '🚇', '🚲', '✈️', '🚄', '⛽', '🅿️', '🛵',
  '🛍️', '👕', '👗', '👟', '💄', '💍', '📱', '💻', '📷', '🎮',
  '🏠', '🏢', '💡', '🚿', '🧹', '🛋️', '🛏️', '🪑', '🧺', '🔧',
  '🎬', '🎵', '🎤', '🎨', '⚽', '🏀', '🏃', '🧘', '🎯', '🎪',
  '💊', '🏥', '💉', '🦷', '👓', '💪', '🧴', '🩹', '🌡️', '💝',
  '📚', '✏️', '🎓', '📐', '📝', '🖍️', '📖', '🗂️', '💼', '👨‍🏫',
  '💰', '💵', '💳', '🏦', '📈', '📉', '🎁', '💎', '💸', '🪙',
  '💼', '👔', '👩‍💻', '🧑‍💼', '📊', '📌', '📎', '🖨️', '🖱️', '⌨️',
  '📦', '📮', '✉️', '📞', '📟', '🔔', '🔊', '📺', '📻', '🎧',
];

export const CATEGORY_COLORS = [
  '#ef4444', '#f97316', '#f59e0b', '#eab308', '#84cc16',
  '#22c55e', '#10b981', '#14b8a6', '#06b6d4', '#0ea5e9',
  '#3b82f6', '#6366f1', '#8b5cf6', '#a855f7', '#d946ef',
  '#ec4899', '#f43f5e', '#78716c', '#6b7280', '#52525b',
];

export const TAG_COLORS = [
  '#ef4444', '#f97316', '#f59e0b', '#eab308', '#84cc16',
  '#22c55e', '#10b981', '#14b8a6', '#06b6d4', '#0ea5e9',
  '#3b82f6', '#6366f1', '#8b5cf6', '#a855f7', '#d946ef',
  '#ec4899', '#f43f5e',
];

export const TRANSACTION_TYPES: { value: TransactionType; label: string }[] = [
  { value: 'expense', label: '支出' },
  { value: 'income', label: '收入' },
];

export const BUDGET_PERIODS: { value: BudgetPeriod; label: string }[] = [
  { value: 'monthly', label: '按月' },
  { value: 'weekly', label: '按周' },
];

export const BUDGET_ALERT_THRESHOLDS = {
  WARNING: 80,
  DANGER: 95,
  OVER: 100,
};

export const DEFAULT_TAGS: Omit<Tag, 'id' | 'createdAt' | 'updatedAt' | 'usageCount'>[] = [
  { name: '必需', color: '#ef4444' },
  { name: '可选', color: '#f59e0b' },
  { name: '浪费', color: '#8b5cf6' },
  { name: '工作', color: '#3b82f6' },
  { name: '家庭', color: '#22c55e' },
  { name: '个人', color: '#ec4899' },
];

export const DEFAULT_TEMPLATES: Omit<TransactionTemplate, 'id' | 'createdAt' | 'updatedAt'>[] = [
  { name: '早餐', type: 'expense', categoryId: 1, subCategoryId: null, amount: 10, note: '', tags: ['必需'], sortOrder: 1 },
  { name: '午餐', type: 'expense', categoryId: 1, subCategoryId: null, amount: 25, note: '', tags: ['必需'], sortOrder: 2 },
  { name: '晚餐', type: 'expense', categoryId: 1, subCategoryId: null, amount: 30, note: '', tags: ['必需'], sortOrder: 3 },
  { name: '地铁通勤', type: 'expense', categoryId: 2, subCategoryId: null, amount: 6, note: '上下班', tags: ['必需', '工作'], sortOrder: 4 },
];

export const DATE_FORMAT = 'YYYY-MM-DD';
export const MONTH_FORMAT = 'YYYY-MM';
export const WEEK_FORMAT = 'YYYY-WW';

export const DATABASE_NAME = 'expense_tracker.db';
export const DATABASE_VERSION = 2;

export const STORAGE_KEYS = {
  CATEGORIES: 'et_categories',
  TRANSACTIONS: 'et_transactions',
  BUDGETS: 'et_budgets',
  CATEGORY_BUDGETS: 'et_category_budgets',
  TEMPLATES: 'et_templates',
  TAGS: 'et_tags',
  INITIALIZED: 'et_initialized',
  DB_VERSION: 'et_db_version',
};
