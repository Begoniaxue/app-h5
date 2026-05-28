import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Dialog, Toast, ActionSheet } from 'antd-mobile';
import { useBudgetStore } from '../store/budgetStore';
import { useStatsStore } from '../store/statsStore';
import { useCategoryStore } from '../store/categoryStore';
import {
  validateAmount,
  getBudgetAlertLevel,
  getBudgetAlertColor,
  getBudgetAlertBgColor,
  getBudgetAlertText,
  formatAmount,
  getCurrentWeekKey,
} from '../utils';
import { BudgetPeriod, Category, CategoryBudgetUsage } from '../types';
import { BUDGET_PERIODS } from '../constants';

export const BudgetPage: React.FC = () => {
  const navigate = useNavigate();
  const {
    currentPeriod,
    fetchCurrentBudget,
    currentBudget,
    setBudget,
    deleteBudget,
    fetchBudgetUsage,
    budgetUsage,
    fetchCategoryBudgets,
    fetchCategoryBudgetUsage,
    categoryBudgetUsages,
    setCategoryBudget,
    deleteCategoryBudget,
  } = useBudgetStore();
  const { monthlyStats, fetchMonthlyStats } = useStatsStore();
  const { categories, fetchCategories } = useCategoryStore();

  const [period, setPeriod] = useState<BudgetPeriod>('monthly');
  const [budgetAmount, setBudgetAmount] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [pendingAmount, setPendingAmount] = useState(0);
  const [showCategoryDialog, setShowCategoryDialog] = useState(false);
  const [editingCategoryBudget, setEditingCategoryBudget] = useState<CategoryBudgetUsage | null>(null);
  const [selectedCategory, setSelectedCategory] = useState<Category | null>(null);
  const [categoryBudgetAmount, setCategoryBudgetAmount] = useState('');
  const [categoryBudgetError, setCategoryBudgetError] = useState<string | null>(null);

  const periodKey = period === 'monthly'
    ? `${currentPeriod.year}-${String(currentPeriod.month).padStart(2, '0')}`
    : getCurrentWeekKey();

  useEffect(() => {
    fetchCategories('expense');
  }, [fetchCategories]);

  useEffect(() => {
    loadData();
  }, [period, currentPeriod]);

  const loadData = async () => {
    setLoading(true);
    try {
      if (period === 'monthly') {
        await fetchMonthlyStats();
      }
      await fetchCurrentBudget(period);
      await fetchCategoryBudgets(period, periodKey);
      await fetchCategoryBudgetUsage(period, periodKey);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (currentBudget) {
      setBudgetAmount(currentBudget.amount.toString());
    } else {
      setBudgetAmount('');
    }
  }, [currentBudget]);

  useEffect(() => {
    if (period === 'monthly' && monthlyStats && currentBudget) {
      fetchBudgetUsage(monthlyStats.totalExpense, period);
    }
  }, [monthlyStats, currentBudget, period, fetchBudgetUsage]);

  const handleSave = () => {
    const amountError = validateAmount(budgetAmount);
    if (amountError) {
      setError(amountError);
      return;
    }

    const amount = parseFloat(budgetAmount);
    const currentExpense = monthlyStats?.totalExpense || 0;

    if (period === 'monthly' && amount < currentExpense) {
      setPendingAmount(amount);
      setShowConfirm(true);
      return;
    }

    saveBudget(amount);
  };

  const saveBudget = async (amount: number) => {
    setLoading(true);
    setError(null);
    try {
      await setBudget(amount, period);
      Toast.show({ content: '预算设置成功', icon: 'success' });
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async () => {
    setLoading(true);
    try {
      await deleteBudget(period);
      Toast.show({ content: '预算已删除', icon: 'success' });
    } catch (err) {
      setError((err as Error).message);
      setLoading(false);
    }
  };

  const handleAddCategoryBudget = () => {
    setEditingCategoryBudget(null);
    setSelectedCategory(null);
    setCategoryBudgetAmount('');
    setCategoryBudgetError(null);
    setShowCategoryDialog(true);
  };

  const handleEditCategoryBudget = (usage: CategoryBudgetUsage) => {
    setEditingCategoryBudget(usage);
    const category = categories.find(c => c.id === usage.categoryId);
    setSelectedCategory(category || null);
    setCategoryBudgetAmount(usage.budget.toString());
    setCategoryBudgetError(null);
    setShowCategoryDialog(true);
  };

  const handleDeleteCategoryBudget = async (usage: CategoryBudgetUsage) => {
    try {
      await deleteCategoryBudget(usage.categoryId);
      await fetchCategoryBudgetUsage(period, periodKey);
      Toast.show({ content: '分类预算已删除', icon: 'success' });
    } catch (err) {
      Toast.show({ content: (err as Error).message, icon: 'fail' });
    }
  };

  const showCategoryActionSheet = (usage: CategoryBudgetUsage) => {
    ActionSheet.show({
      actions: [
        { text: '编辑', key: 'edit' },
        { text: '删除', key: 'delete', danger: true },
      ],
      onAction: (action) => {
        if (action.key === 'edit') {
          handleEditCategoryBudget(usage);
        } else if (action.key === 'delete') {
          Dialog.confirm({
            content: '确定要删除该分类预算吗？',
            onConfirm: () => handleDeleteCategoryBudget(usage),
          });
        }
      },
    });
  };

  const handleSaveCategoryBudget = async () => {
    const amountError = validateAmount(categoryBudgetAmount);
    if (amountError) {
      setCategoryBudgetError(amountError);
      return;
    }
    if (!selectedCategory) {
      setCategoryBudgetError('请选择分类');
      return;
    }

    const amount = parseFloat(categoryBudgetAmount);
    setLoading(true);
    setCategoryBudgetError(null);
    try {
      await setCategoryBudget(selectedCategory.id, period, periodKey, amount);
      await fetchCategoryBudgetUsage(period, periodKey);
      Toast.show({ content: '分类预算设置成功', icon: 'success' });
      setShowCategoryDialog(false);
    } catch (err) {
      setCategoryBudgetError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const handlePeriodChange = (newPeriod: BudgetPeriod) => {
    setPeriod(newPeriod);
  };

  const currentExpense = monthlyStats?.totalExpense || 0;
  const currentBudgetAmount = currentBudget?.amount || 0;

  const displayUsage = budgetUsage || (currentBudgetAmount > 0 ? {
    budget: currentBudgetAmount,
    used: currentExpense,
    remaining: Math.max(0, currentBudgetAmount - currentExpense),
    percentage: currentBudgetAmount > 0 ? Math.min(100, (currentExpense / currentBudgetAmount) * 100) : 0,
    alertLevel: getBudgetAlertLevel(currentBudgetAmount > 0 ? Math.min(100, (currentExpense / currentBudgetAmount) * 100) : 0),
  } : null);

  const alertLevel = displayUsage ? displayUsage.alertLevel : 'normal';
  const alertColor = getBudgetAlertColor(alertLevel);
  const alertBgColor = getBudgetAlertBgColor(alertLevel);
  const alertText = getBudgetAlertText(alertLevel);

  const expenseCategories = categories.filter(c => c.type === 'expense' && c.parentId === null);
  const availableCategories = expenseCategories.filter(
    c => !categoryBudgetUsages.some(u => u.categoryId === c.id) || c.id === selectedCategory?.id
  );

  return (
    <div className="min-h-screen bg-gray-50 pb-24">
      <div className="bg-white sticky top-0 z-10 px-4 py-4 flex items-center justify-between border-b border-gray-100">
        <button onClick={() => navigate(-1)} className="text-gray-600 text-lg">
          ←
        </button>
        <h1 className="text-lg font-bold text-gray-800">预算设置</h1>
        {currentBudget && (
          <button onClick={handleDelete} className="text-red-500 text-sm font-medium">
            删除
          </button>
        )}
      </div>

      <div className="bg-white px-4 py-3 border-b border-gray-100">
        <div className="flex bg-gray-100 rounded-xl p-1">
          {BUDGET_PERIODS.map((p) => (
            <button
              key={p.value}
              onClick={() => handlePeriodChange(p.value)}
              className={`flex-1 py-2 rounded-lg text-sm font-medium transition-colors ${
                period === p.value
                  ? 'bg-white text-primary-500 shadow-sm'
                  : 'text-gray-500'
              }`}
            >
              {p.label}
            </button>
          ))}
        </div>
      </div>

      <div className="px-4 py-6">
        {displayUsage && period === 'monthly' && (
          <div className={`rounded-2xl p-6 mb-4 transition-colors ${alertBgColor}`}>
            <div className="flex justify-between items-start mb-4">
              <div>
                <p className="text-gray-600 text-sm mb-1">
                  {period === 'monthly'
                    ? `${currentPeriod.year}年${currentPeriod.month}月预算`
                    : `本周预算`}
                </p>
                <p className="text-3xl font-bold text-gray-800">
                  {formatAmount(displayUsage.budget)}
                </p>
              </div>
              <div className={`px-3 py-1 rounded-full text-sm font-medium ${
                alertLevel === 'over' ? 'bg-red-500 text-white' :
                alertLevel === 'danger' ? 'bg-orange-500 text-white' :
                alertLevel === 'warning' ? 'bg-yellow-500 text-white' :
                'bg-green-500 text-white'
              }`}>
                {alertLevel === 'over' ? '🚨 ' :
                 alertLevel === 'danger' ? '⚠️ ' :
                 alertLevel === 'warning' ? '⚡ ' : '✓ '}
                {alertText}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4 mb-4">
              <div className="bg-white bg-opacity-60 rounded-xl p-3">
                <p className="text-gray-500 text-xs mb-1">已支出</p>
                <p className="text-lg font-bold text-gray-800">
                  {formatAmount(displayUsage.used)}
                </p>
              </div>
              <div className="bg-white bg-opacity-60 rounded-xl p-3">
                <p className="text-gray-500 text-xs mb-1">剩余</p>
                <p className={`text-lg font-bold ${displayUsage.remaining < 0 ? 'text-red-500' : 'text-green-600'}`}>
                  {formatAmount(displayUsage.remaining)}
                </p>
              </div>
            </div>

            <div className="mb-2">
              <div className="flex justify-between items-center mb-2">
                <span className="text-gray-600 text-sm">使用进度</span>
                <span className="text-gray-800 text-sm font-medium">
                  {displayUsage.percentage.toFixed(1)}%
                </span>
              </div>
              <div className="h-3 bg-white bg-opacity-50 rounded-full overflow-hidden">
                <div
                  className="h-full rounded-full transition-all duration-500"
                  style={{
                    width: `${Math.min(100, displayUsage.percentage)}%`,
                    backgroundColor: alertColor,
                  }}
                />
              </div>
            </div>

            {alertLevel !== 'normal' && (
              <p className="text-sm mt-2" style={{ color: alertColor }}>
                {alertLevel === 'over'
                  ? '🚨 已超支，请严格控制支出！'
                  : alertLevel === 'danger'
                  ? '⚠️ 即将超支，请立即控制支出！'
                  : '⚡ 预算即将用完，请注意控制支出'}
              </p>
            )}
          </div>
        )}

        <div className="bg-white rounded-2xl p-6 mb-4">
          <h3 className="text-gray-700 font-bold mb-4">
            {period === 'monthly'
              ? `${currentPeriod.year}年${currentPeriod.month}月 总预算`
              : `本周总预算`}
          </h3>

          <div className="relative">
            <span className="absolute left-0 top-1/2 -translate-y-1/2 text-3xl font-bold text-gray-400">¥</span>
            <input
              type="text"
              value={budgetAmount}
              onChange={(e) => {
                setBudgetAmount(e.target.value.replace(/[^\d.]/g, ''));
                setError(null);
              }}
              placeholder="0.00"
              className="w-full pl-8 text-5xl font-bold text-gray-800 bg-transparent border-none outline-none"
            />
          </div>
          {error && <p className="text-red-500 text-sm mt-2">{error}</p>}

          {currentBudgetAmount > 0 && period === 'monthly' && (
            <div className="mt-6 p-4 bg-gray-50 rounded-xl">
              <div className="flex justify-between items-center mb-2">
                <span className="text-gray-600">当前预算</span>
                <span className="text-gray-800 font-bold">{formatAmount(currentBudgetAmount)}</span>
              </div>
              <div className="flex justify-between items-center mb-2">
                <span className="text-gray-600">已支出</span>
                <span className="text-gray-800 font-medium">{formatAmount(currentExpense)}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-gray-600">剩余预算</span>
                <span className={`font-bold ${currentBudgetAmount - currentExpense < 0 ? 'text-red-500' : 'text-green-500'}`}>
                  {formatAmount(currentBudgetAmount - currentExpense)}
                </span>
              </div>
            </div>
          )}

          <div className="mt-6">
            <h3 className="text-gray-700 font-bold mb-4">快捷设置</h3>
            <div className="grid grid-cols-4 gap-3">
              {[500, 1000, 2000, 5000].map((amount) => (
                <button
                  key={amount}
                  onClick={() => {
                    setBudgetAmount(amount.toString());
                    setError(null);
                  }}
                  className={`py-3 rounded-xl text-sm font-medium transition-colors ${
                    budgetAmount === amount.toString()
                      ? 'bg-primary-500 text-white'
                      : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                  }`}
                >
                  ¥{amount}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="bg-white rounded-2xl p-6">
          <div className="flex justify-between items-center mb-4">
            <h3 className="text-gray-700 font-bold">分类预算</h3>
            <button
              onClick={handleAddCategoryBudget}
              className="text-primary-500 text-sm font-medium flex items-center gap-1"
            >
              <span className="text-lg">+</span> 添加
            </button>
          </div>

          {categoryBudgetUsages.length === 0 ? (
            <div className="text-center py-8 text-gray-400">
              <p className="text-4xl mb-2">📊</p>
              <p className="text-sm">暂无分类预算，点击右上角添加</p>
            </div>
          ) : (
            <div className="space-y-4">
              {categoryBudgetUsages.map((usage) => {
                const catAlertLevel = usage.alertLevel;
                const catAlertColor = getBudgetAlertColor(catAlertLevel);
                return (
                  <div
                    key={usage.categoryId}
                    onClick={() => showCategoryActionSheet(usage)}
                    className="p-4 bg-gray-50 rounded-xl cursor-pointer hover:bg-gray-100 transition-colors"
                  >
                    <div className="flex items-center justify-between mb-2">
                      <div className="flex items-center gap-3">
                        <span className="text-2xl">{usage.categoryIcon}</span>
                        <div>
                          <p className="font-medium text-gray-800">{usage.categoryName}</p>
                          <p className="text-xs text-gray-500">
                            已用 {formatAmount(usage.used)} / {formatAmount(usage.budget)}
                          </p>
                        </div>
                      </div>
                      <div className="text-right">
                        <p className="font-bold text-gray-800">
                          {usage.percentage.toFixed(0)}%
                        </p>
                        <p className={`text-xs ${usage.remaining < 0 ? 'text-red-500' : 'text-gray-500'}`}>
                          剩余 {formatAmount(usage.remaining)}
                        </p>
                      </div>
                    </div>
                    <div className="h-2 bg-gray-200 rounded-full overflow-hidden">
                      <div
                        className="h-full rounded-full transition-all duration-500"
                        style={{
                          width: `${Math.min(100, usage.percentage)}%`,
                          backgroundColor: catAlertColor,
                        }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div className="mt-6 bg-blue-50 rounded-2xl p-4">
          <p className="text-blue-700 text-sm">
            💡 设置{period === 'monthly' ? '月度' : '周度'}预算后，当支出达到预算的 80% 时会提醒您注意控制支出；达到 95% 时会发出危险警告；当支出超出预算时会发出超支警告。
          </p>
        </div>
      </div>

      <div className="fixed bottom-0 left-0 right-0 bg-white border-t border-gray-200 p-4 pb-safe">
        <button
          onClick={handleSave}
          disabled={loading || !budgetAmount}
          className={`w-full py-4 rounded-xl font-bold text-lg transition-colors ${
            loading || !budgetAmount
              ? 'bg-gray-300 text-gray-500'
              : 'bg-primary-500 text-white hover:bg-primary-600'
          }`}
        >
          {loading ? '保存中...' : '保存预算'}
        </button>
      </div>

      <Dialog
        visible={showConfirm}
        title="预算低于当前支出"
        content={`当前${period === 'monthly' ? '月' : '周'}已支出 ${formatAmount(currentExpense)}，设置的预算 ${formatAmount(pendingAmount)} 低于已支出金额，确定要设置吗？`}
        closeOnAction
        onClose={() => setShowConfirm(false)}
        actions={[
          { key: 'cancel', text: '取消', onClick: () => setShowConfirm(false) },
          { key: 'confirm', text: '确定', onClick: () => { setShowConfirm(false); saveBudget(pendingAmount); } },
        ]}
      />

      <Dialog
        visible={showCategoryDialog}
        title={editingCategoryBudget ? '编辑分类预算' : '添加分类预算'}
        content={
          <div className="space-y-4">
            <div>
              <label className="block text-sm text-gray-600 mb-2">选择分类</label>
              <div className="grid grid-cols-4 gap-2">
                {availableCategories.map((cat) => (
                  <button
                    key={cat.id}
                    onClick={() => {
                      setSelectedCategory(cat);
                      setCategoryBudgetError(null);
                    }}
                    className={`p-3 rounded-xl flex flex-col items-center gap-1 transition-colors ${
                      selectedCategory?.id === cat.id
                        ? 'bg-primary-50 border-2 border-primary-500'
                        : 'bg-gray-50 border-2 border-transparent hover:bg-gray-100'
                    }`}
                    disabled={editingCategoryBudget !== null}
                  >
                    <span className="text-2xl">{cat.icon}</span>
                    <span className="text-xs text-gray-600 truncate w-full">{cat.name}</span>
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-sm text-gray-600 mb-2">预算金额</label>
              <div className="relative">
                <span className="absolute left-0 top-1/2 -translate-y-1/2 text-2xl font-bold text-gray-400">¥</span>
                <input
                  type="text"
                  value={categoryBudgetAmount}
                  onChange={(e) => {
                    setCategoryBudgetAmount(e.target.value.replace(/[^\d.]/g, ''));
                    setCategoryBudgetError(null);
                  }}
                  placeholder="0.00"
                  className="w-full pl-8 text-3xl font-bold text-gray-800 bg-transparent border-b border-gray-200 outline-none focus:border-primary-500"
                />
              </div>
              {categoryBudgetError && (
                <p className="text-red-500 text-sm mt-2">{categoryBudgetError}</p>
              )}
            </div>

            <div className="grid grid-cols-4 gap-2">
              {[100, 200, 500, 1000].map((amount) => (
                <button
                  key={amount}
                  onClick={() => {
                    setCategoryBudgetAmount(amount.toString());
                    setCategoryBudgetError(null);
                  }}
                  className={`py-2 rounded-lg text-sm font-medium transition-colors ${
                    categoryBudgetAmount === amount.toString()
                      ? 'bg-primary-500 text-white'
                      : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                  }`}
                >
                  ¥{amount}
                </button>
              ))}
            </div>
          </div>
        }
        closeOnAction
        onClose={() => setShowCategoryDialog(false)}
        actions={[
          { key: 'cancel', text: '取消', onClick: () => setShowCategoryDialog(false) },
          { key: 'confirm', text: '保存', onClick: handleSaveCategoryBudget },
        ]}
      />
    </div>
  );
};
