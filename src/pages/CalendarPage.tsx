import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTransactionStore } from '../store/transactionStore';
import { useStatsStore } from '../store/statsStore';
import { formatDate, formatMonth, getMonthRange } from '../utils';
import { TransactionWithCategory } from '../types';
import dayjs from 'dayjs';

interface DayData {
  date: dayjs.Dayjs;
  isCurrentMonth: boolean;
  isToday: boolean;
  income: number;
  expense: number;
  hasTransactions: boolean;
}

export const CalendarPage: React.FC = () => {
  const navigate = useNavigate();
  const { transactions, fetchTransactions } = useTransactionStore();
  const { monthlyStats, setCurrentMonth } = useStatsStore();
  const [selectedMonth, setSelectedMonth] = useState(dayjs());

  const weekDays = ['日', '一', '二', '三', '四', '五', '六'];

  const loadData = useCallback(() => {
    const year = selectedMonth.year();
    const month = selectedMonth.month() + 1;
    setCurrentMonth(year, month);
    const { start, end } = getMonthRange(year, month);
    fetchTransactions({ startDate: start, endDate: end }, 1000);
  }, [selectedMonth, setCurrentMonth, fetchTransactions]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const dailyData = useMemo(() => {
    const data: Record<string, { income: number; expense: number; hasTransactions: boolean }> = {};
    
    transactions.forEach((tx: TransactionWithCategory) => {
      const dateKey = formatDate(tx.date);
      if (!data[dateKey]) {
        data[dateKey] = { income: 0, expense: 0, hasTransactions: true };
      }
      if (tx.type === 'income') {
        data[dateKey].income += tx.amount;
      } else {
        data[dateKey].expense += tx.amount;
      }
    });
    
    return data;
  }, [transactions]);

  const calendarDays = useMemo(() => {
    const year = selectedMonth.year();
    const month = selectedMonth.month();
    const firstDay = dayjs(new Date(year, month, 1));
    const startDay = firstDay.startOf('week');
    const totalDays = 42;
    const today = dayjs().startOf('day');

    const days: DayData[] = [];
    
    for (let i = 0; i < totalDays; i++) {
      const date = startDay.add(i, 'day');
      const dateKey = date.format('YYYY-MM-DD');
      const dayData = dailyData[dateKey] || { income: 0, expense: 0, hasTransactions: false };
      
      days.push({
        date,
        isCurrentMonth: date.month() === month,
        isToday: date.isSame(today, 'day'),
        income: dayData.income,
        expense: dayData.expense,
        hasTransactions: dayData.hasTransactions,
      });
    }

    return days;
  }, [selectedMonth, dailyData]);

  const handlePrevMonth = () => {
    setSelectedMonth(prev => prev.subtract(1, 'month'));
  };

  const handleNextMonth = () => {
    const nextMonth = selectedMonth.add(1, 'month');
    if (!nextMonth.isAfter(dayjs(), 'month')) {
      setSelectedMonth(nextMonth);
    }
  };

  const handleDayClick = (day: DayData) => {
    if (!day.isCurrentMonth) return;
    
    const dateStart = day.date.startOf('day').valueOf();
    const dateEnd = day.date.endOf('day').valueOf();
    
    navigate('/list', {
      state: {
        filters: {
          startDate: dateStart,
          endDate: dateEnd,
        },
      },
    });
  };

  const isCurrentMonth = selectedMonth.isSame(dayjs(), 'month');

  return (
    <div className="min-h-screen bg-gray-50 pb-24">
      <div className="bg-gradient-to-br from-primary-500 to-primary-700 text-white px-4 pt-12 pb-6 rounded-b-3xl">
        <div className="flex items-center justify-between mb-4">
          <button onClick={() => navigate(-1)} className="p-2 hover:bg-white/10 rounded-full text-lg">
            ←
          </button>
          <h1 className="text-lg font-bold">日历视图</h1>
          <div className="w-10" />
        </div>

        <div className="flex items-center justify-between mb-6">
          <button onClick={handlePrevMonth} className="p-2 hover:bg-white/10 rounded-full text-lg">
            ←
          </button>
          <h2 className="text-xl font-bold">
            {formatMonth(selectedMonth.startOf('month').valueOf())}
          </h2>
          <button
            onClick={handleNextMonth}
            className={`p-2 rounded-full text-lg ${isCurrentMonth ? 'opacity-30' : 'hover:bg-white/10'}`}
            disabled={isCurrentMonth}
          >
            →
          </button>
        </div>

        <div className="flex justify-around">
          <div className="text-center">
            <p className="text-primary-100 text-sm mb-1">本月收入</p>
            <p className="text-xl font-semibold text-green-200">
              ¥{(monthlyStats?.totalIncome || 0).toFixed(2)}
            </p>
          </div>
          <div className="w-px bg-white/20" />
          <div className="text-center">
            <p className="text-primary-100 text-sm mb-1">本月支出</p>
            <p className="text-xl font-semibold text-red-200">
              ¥{(monthlyStats?.totalExpense || 0).toFixed(2)}
            </p>
          </div>
        </div>
      </div>

      <div className="px-4 py-4">
        <div className="bg-white rounded-2xl shadow-sm overflow-hidden">
          <div className="grid grid-cols-7 gap-1 px-2 py-3 border-b border-gray-100">
            {weekDays.map((day, index) => (
              <div
                key={day}
                className={`text-center text-sm font-medium ${
                  index === 0 ? 'text-red-400' : index === 6 ? 'text-blue-400' : 'text-gray-500'
                }`}
              >
                {day}
              </div>
            ))}
          </div>

          <div className="grid grid-cols-7 gap-1 p-2">
            {calendarDays.map((day, index) => {
              const dayOfWeek = index % 7;
              const isWeekend = dayOfWeek === 0 || dayOfWeek === 6;
              const hasIncome = day.isCurrentMonth && day.income > 0;
              const hasExpense = day.isCurrentMonth && day.expense > 0;
              const formatDayAmount = (amount: number) =>
                amount >= 10000 ? `${(amount / 10000).toFixed(0)}w` : amount >= 1000 ? `${(amount / 1000).toFixed(0)}k` : amount.toFixed(0);

              return (
                <button
                  key={index}
                  onClick={() => handleDayClick(day)}
                  disabled={!day.isCurrentMonth}
                  className={`
                    relative flex flex-col items-center rounded-xl
                    transition-all duration-200 py-1.5
                    ${!day.isCurrentMonth ? 'opacity-30 cursor-default' : 'hover:bg-gray-50 active:scale-95 cursor-pointer'}
                    ${day.isToday ? 'bg-primary-50 ring-2 ring-primary-500 ring-inset' : ''}
                  `}
                >
                  <span
                    className={`
                      text-sm font-medium leading-tight
                      ${day.isToday ? 'text-primary-600' : ''}
                      ${!day.isToday && !day.isCurrentMonth ? 'text-gray-300' : ''}
                      ${!day.isToday && day.isCurrentMonth && isWeekend && dayOfWeek === 0 ? 'text-red-400' : ''}
                      ${!day.isToday && day.isCurrentMonth && isWeekend && dayOfWeek === 6 ? 'text-blue-400' : ''}
                      ${!day.isToday && day.isCurrentMonth && !isWeekend ? 'text-gray-700' : ''}
                    `}
                  >
                    {day.date.date()}
                  </span>

                  {day.isCurrentMonth && (hasIncome || hasExpense) && (
                    <div className="w-full flex flex-col items-center mt-0.5 leading-tight">
                      {hasIncome && hasExpense ? (
                        <>
                          <span className="text-[10px] text-green-500 font-medium truncate w-full text-center leading-none">
                            +{formatDayAmount(day.income)}
                          </span>
                          <span className="text-[10px] text-red-500 font-medium truncate w-full text-center leading-none">
                            -{formatDayAmount(day.expense)}
                          </span>
                        </>
                      ) : hasIncome ? (
                        <span className="text-[10px] text-green-500 font-medium truncate w-full text-center leading-none">
                          +{formatDayAmount(day.income)}
                        </span>
                      ) : (
                        <span className="text-[10px] text-red-500 font-medium truncate w-full text-center leading-none">
                          -{formatDayAmount(day.expense)}
                        </span>
                      )}
                    </div>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        <div className="mt-4 bg-white rounded-2xl shadow-sm p-4">
          <div className="flex items-center justify-center gap-6">
            <div className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-green-500" />
              <span className="text-sm text-gray-500">收入</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-red-500" />
              <span className="text-sm text-gray-500">支出</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-primary-500 ring-2 ring-primary-200" />
              <span className="text-sm text-gray-500">今天</span>
            </div>
          </div>
        </div>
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
