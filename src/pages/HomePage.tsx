import React, { useEffect, useState, useCallback } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useCategoryStore } from '../store/categoryStore';
import { useTransactionStore } from '../store/transactionStore';
import { useStatsStore } from '../store/statsStore';
import { TransactionItem } from '../components/TransactionItem';
import { Loading } from '../components/Loading';
import { Empty } from '../components/Empty';
import { formatAmount, formatMonth, getMonthRange } from '../utils';
import { TransactionWithCategory } from '../types';
import dayjs from 'dayjs';

export const HomePage: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { fetchCategories } = useCategoryStore();
  const { transactions, fetchTransactions, loading: txLoading } = useTransactionStore();
  const { monthlyStats, currentMonth, setCurrentMonth, fetchAll, loading: statsLoading, budgetUsage } = useStatsStore();
  const [showMonthPicker, setShowMonthPicker] = useState(false);

  const loadData = useCallback(() => {
    fetchCategories();
    fetchAll();
    const { start, end } = getMonthRange(currentMonth.year, currentMonth.month);
    fetchTransactions({ startDate: start, endDate: end }, 10);
  }, [currentMonth, fetchCategories, fetchAll, fetchTransactions]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  useEffect(() => {
    if (location.pathname === '/') {
      loadData();
    }
  }, [location, loadData]);

  const handleTransactionPress = (tx: TransactionWithCategory) => {
    navigate(`/transaction/${tx.id}`);
  };

  const handlePrevMonth = () => {
    const d = dayjs(`${currentMonth.year}-${currentMonth.month}-01`).subtract(1, 'month');
    setCurrentMonth(d.year(), d.month() + 1);
  };

  const handleNextMonth = () => {
    const d = dayjs(`${currentMonth.year}-${currentMonth.month}-01`).add(1, 'month');
    if (!d.isAfter(dayjs(), 'month')) {
      setCurrentMonth(d.year(), d.month() + 1);
    }
  };

  const isCurrentMonth = dayjs(`${currentMonth.year}-${currentMonth.month}-01`).isSame(dayjs(), 'month');

  return (
    <div className="min-h-screen bg-gray-50 pb-24">
      <div className="bg-gradient-to-br from-primary-500 to-primary-700 text-white px-6 pt-12 pb-8 rounded-b-3xl">
        <div className="flex items-center justify-between mb-6">
          <button onClick={handlePrevMonth} className="p-2 hover:bg-white/10 rounded-full">
            ←
          </button>
          <button
            onClick={() => setShowMonthPicker(true)}
            className="text-lg font-semibold hover:bg-white/10 px-4 py-2 rounded-full"
          >
            {formatMonth(dayjs(`${currentMonth.year}-${currentMonth.month}-01`).valueOf())}
          </button>
          <button
            onClick={handleNextMonth}
            className={`p-2 rounded-full ${isCurrentMonth ? 'opacity-30' : 'hover:bg-white/10'}`}
            disabled={isCurrentMonth}
          >
            →
          </button>
        </div>

        <div className="text-center mb-6">
          <p className="text-primary-100 text-sm mb-1">本月结余</p>
          <p className="text-4xl font-bold">
            {formatAmount(monthlyStats?.balance || 0)}
          </p>
        </div>

        <div className="flex justify-around">
          <div className="text-center">
            <p className="text-primary-100 text-sm mb-1">收入</p>
            <p className="text-xl font-semibold text-green-200">
              +{formatAmount(monthlyStats?.totalIncome || 0)}
            </p>
          </div>
          <div className="w-px bg-white/20" />
          <div className="text-center">
            <p className="text-primary-100 text-sm mb-1">支出</p>
            <p className="text-xl font-semibold text-red-200">
              -{formatAmount(monthlyStats?.totalExpense || 0)}
            </p>
          </div>
        </div>

        {budgetUsage && budgetUsage.budget > 0 && (
          <div className="mt-6 bg-white/10 rounded-xl p-4">
            <div className="flex justify-between items-center mb-2">
              <span className="text-sm text-primary-100">本月预算</span>
              <span className="text-sm font-medium">
                {budgetUsage.percentage.toFixed(0)}%
              </span>
            </div>
            <div className="h-2 bg-white/20 rounded-full overflow-hidden">
              <div
                className={`h-full rounded-full transition-all duration-500 ${
                  budgetUsage.percentage >= 100 ? 'bg-red-400' : budgetUsage.percentage >= 80 ? 'bg-yellow-400' : 'bg-green-400'
                }`}
                style={{ width: `${Math.min(100, budgetUsage.percentage)}%` }}
              />
            </div>
            <div className="flex justify-between mt-2 text-xs text-primary-100">
              <span>已用 ¥{budgetUsage.used.toFixed(2)}</span>
              <span>剩余 ¥{budgetUsage.remaining.toFixed(2)}</span>
            </div>
          </div>
        )}
      </div>

      <div className="px-4 py-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-bold text-gray-800">最近账单</h2>
          <button
            onClick={() => {
              const { start, end } = getMonthRange(currentMonth.year, currentMonth.month);
              navigate('/list', {
                state: {
                  filters: {
                    startDate: start,
                    endDate: end,
                  },
                },
              });
            }}
            className="text-primary-500 text-sm font-medium"
          >
            查看全部 →
          </button>
        </div>

        {txLoading && transactions.length === 0 ? (
          <Loading text="加载中..." />
        ) : transactions.length === 0 ? (
          <Empty
            icon="💸"
            text="本月还没有账单记录"
            action={{ text: '记一笔', onClick: () => navigate('/add') }}
          />
        ) : (
          <div className="bg-white rounded-2xl overflow-hidden shadow-sm">
            {transactions.slice(0, 10).map((tx) => (
              <TransactionItem
                key={tx.id}
                transaction={tx}
                onPress={handleTransactionPress}
              />
            ))}
          </div>
        )}
      </div>

      <button
        onClick={() => navigate('/add')}
        className="fixed bottom-24 right-6 w-14 h-14 bg-primary-500 text-white rounded-full shadow-lg flex items-center justify-center text-2xl hover:bg-primary-600 transition-colors z-10"
      >
        +
      </button>
    </div>
  );
};
