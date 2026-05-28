import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Tabs } from 'antd-mobile';
import {
  PieChart,
  Pie,
  Cell,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';
import { useStatsStore } from '../store/statsStore';
import { useCategoryStore } from '../store/categoryStore';
import { Loading } from '../components/Loading';
import { Empty } from '../components/Empty';
import { formatAmount, formatMonth, getDaysInMonth } from '../utils';
import dayjs from 'dayjs';

export const StatsPage: React.FC = () => {
  const navigate = useNavigate();
  const {
    monthlyStats,
    categoryStats,
    dailyStats,
    loading,
    currentMonth,
    setCurrentMonth,
    fetchCategoryStats,
    fetchDailyStats,
    fetchMonthlyStats,
    budgetUsage,
    budget,
  } = useStatsStore();
  const { fetchCategories } = useCategoryStore();
  const [activeType, setActiveType] = useState<'expense' | 'income'>('expense');

  useEffect(() => {
    fetchCategories();
    fetchMonthlyStats();
  }, [currentMonth]);

  useEffect(() => {
    fetchCategoryStats(activeType);
    fetchDailyStats(activeType);
  }, [activeType, currentMonth]);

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

  const pieData = categoryStats.map((c) => ({
    name: c.categoryName,
    value: c.totalAmount,
    color: c.categoryColor,
    icon: c.categoryIcon,
    percentage: c.percentage,
  }));

  const daysInMonth = getDaysInMonth(currentMonth.year, currentMonth.month);
  const barData = Array.from({ length: daysInMonth }, (_, i) => {
    const day = i + 1;
    const dateStr = `${currentMonth.year}-${String(currentMonth.month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
    const dayStat = dailyStats.find((d) => d.date === dateStr);
    return {
      name: String(day),
      金额: dayStat?.amount || 0,
    };
  });

  const totalAmount = activeType === 'expense' 
    ? monthlyStats?.totalExpense || 0
    : monthlyStats?.totalIncome || 0;

  return (
    <div className="min-h-screen bg-gray-50 pb-24">
      <div className="bg-gradient-to-br from-primary-500 to-primary-700 text-white px-6 pt-12 pb-8 rounded-b-3xl">
        <div className="flex items-center justify-between mb-6">
          <button onClick={handlePrevMonth} className="p-2 hover:bg-white/10 rounded-full">
            ←
          </button>
          <h1 className="text-lg font-semibold">
            {formatMonth(dayjs(`${currentMonth.year}-${currentMonth.month}-01`).valueOf())} 统计
          </h1>
          <button
            onClick={handleNextMonth}
            className={`p-2 rounded-full ${isCurrentMonth ? 'opacity-30' : 'hover:bg-white/10'}`}
            disabled={isCurrentMonth}
          >
            →
          </button>
        </div>

        <div className="text-center mb-6">
          <p className="text-primary-100 text-sm mb-1">
            {activeType === 'expense' ? '总支出' : '总收入'}
          </p>
          <p className="text-4xl font-bold">
            {formatAmount(totalAmount)}
          </p>
        </div>

        {budgetUsage && budgetUsage.budget > 0 && activeType === 'expense' && (
          <div className="bg-white/10 rounded-xl p-4 mb-4">
            <div className="flex justify-between items-center mb-2">
              <span className="text-sm text-primary-100">预算进度</span>
              <span className="text-sm font-medium">{budgetUsage.percentage.toFixed(0)}%</span>
            </div>
            <div className="h-2 bg-white/20 rounded-full overflow-hidden">
              <div
                className={`h-full rounded-full transition-all duration-500 ${
                  budgetUsage.percentage >= 100 ? 'bg-red-400' : budgetUsage.percentage >= 80 ? 'bg-yellow-400' : 'bg-green-400'
                }`}
                style={{ width: `${Math.min(100, budgetUsage.percentage)}%` }}
              />
            </div>
            <p className="text-xs text-primary-100 mt-2 text-center">
              预算 ¥{budgetUsage.budget.toFixed(2)}，已用 ¥{budgetUsage.used.toFixed(2)}
              {budgetUsage.percentage >= 100 && <span className="text-red-300 ml-2">⚠️ 已超支</span>}
            </p>
          </div>
        )}

        <div className="flex gap-4">
          <div className="flex-1 bg-white/10 rounded-xl p-4 text-center">
            <p className="text-primary-100 text-sm mb-1">结余</p>
            <p className="text-xl font-bold">{formatAmount(monthlyStats?.balance || 0)}</p>
          </div>
          <div className="flex-1 bg-white/10 rounded-xl p-4 text-center">
            <p className="text-primary-100 text-sm mb-1">日均{activeType === 'expense' ? '支出' : '收入'}</p>
            <p className="text-xl font-bold">¥{(totalAmount / daysInMonth).toFixed(2)}</p>
          </div>
        </div>
      </div>

      <div className="bg-white mt-3">
        <Tabs
          activeKey={activeType}
          onChange={(key) => setActiveType(key as 'expense' | 'income')}
        >
          <Tabs.Tab title="支出分析" key="expense" />
          <Tabs.Tab title="收入分析" key="income" />
        </Tabs>
      </div>

      {loading ? (
        <Loading text="加载中..." />
      ) : pieData.length === 0 ? (
        <Empty
          icon={activeType === 'expense' ? '📊' : '💰'}
          text={`本月暂无${activeType === 'expense' ? '支出' : '收入'}记录`}
        />
      ) : (
        <div className="px-4 py-6">
          <div className="bg-white rounded-2xl p-4 mb-4">
            <h3 className="text-gray-700 font-bold mb-4">分类占比</h3>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={pieData}
                    cx="50%"
                    cy="50%"
                    innerRadius={50}
                    outerRadius={80}
                    paddingAngle={2}
                    dataKey="value"
                  >
                    {pieData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip
                    formatter={(value) => [`¥${Number(value).toFixed(2)}`, '金额']}
                  />
                </PieChart>
              </ResponsiveContainer>
            </div>

            <div className="grid grid-cols-2 gap-3 mt-4">
              {pieData.slice(0, 6).map((item) => (
                <div key={item.name} className="flex items-center gap-2">
                  <div
                    className="w-3 h-3 rounded-full"
                    style={{ backgroundColor: item.color }}
                  />
                  <span className="text-sm text-gray-600 truncate">{item.icon} {item.name}</span>
                  <span className="text-sm text-gray-800 font-medium ml-auto">
                    {item.percentage.toFixed(1)}%
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div className="bg-white rounded-2xl p-4">
            <h3 className="text-gray-700 font-bold mb-4">每日趋势</h3>
            <div className="h-48">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={barData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                  <XAxis
                    dataKey="name"
                    tick={{ fontSize: 10, fill: '#9ca3af' }}
                    tickLine={false}
                    axisLine={false}
                  />
                  <YAxis
                    tick={{ fontSize: 10, fill: '#9ca3af' }}
                    tickLine={false}
                    axisLine={false}
                    tickFormatter={(value) => value >= 1000 ? `${(value / 1000).toFixed(0)}k` : value}
                  />
                  <Tooltip
                    formatter={(value) => [`¥${Number(value).toFixed(2)}`, activeType === 'expense' ? '支出' : '收入']}
                  />
                  <Bar
                    dataKey="金额"
                    fill={activeType === 'expense' ? '#ef4444' : '#10b981'}
                    radius={[4, 4, 0, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="bg-white rounded-2xl p-4 mt-4">
            <h3 className="text-gray-700 font-bold mb-4">分类明细</h3>
            <div className="space-y-3">
              {pieData.map((item) => (
                <div key={item.name} className="flex items-center gap-3">
                  <div
                    className="w-10 h-10 rounded-full flex items-center justify-center text-xl"
                    style={{ backgroundColor: item.color + '20' }}
                  >
                    {item.icon}
                  </div>
                  <div className="flex-1">
                    <div className="flex justify-between items-center mb-1">
                      <span className="text-gray-800 font-medium">{item.name}</span>
                      <span className="text-gray-800 font-bold">¥{item.value.toFixed(2)}</span>
                    </div>
                    <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
                      <div
                        className="h-full rounded-full"
                        style={{ width: `${item.percentage}%`, backgroundColor: item.color }}
                      />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      <button
        onClick={() => navigate('/budget')}
        className="fixed bottom-24 right-6 w-14 h-14 bg-primary-500 text-white rounded-full shadow-lg flex items-center justify-center text-xl hover:bg-primary-600 transition-colors z-10"
      >
        🎯
      </button>
    </div>
  );
};
