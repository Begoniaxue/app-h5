import React, { useEffect, useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { PullToRefresh, InfiniteScroll } from 'antd-mobile';
import { useTransactionStore } from '../store/transactionStore';
import { TransactionItem } from '../components/TransactionItem';
import { Loading } from '../components/Loading';
import { Empty } from '../components/Empty';
import { TransactionWithCategory, FilterOptions } from '../types';
import { groupByDate } from '../utils';

export const TransactionListPage: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { transactions, loading, filters, fetchTransactions, resetFilters, loadMore, hasMore, setFilters } = useTransactionStore();
  const [, setRefreshing] = useState(false);

  useEffect(() => {
    const state = location.state as { filters?: FilterOptions } | null;
    if (state?.filters) {
      setFilters(state.filters);
    }
  }, [location.state, setFilters]);

  useEffect(() => {
    fetchTransactions(filters, 20);
  }, [filters, fetchTransactions]);

  const handleRefresh = async () => {
    setRefreshing(true);
    await fetchTransactions({}, 20);
    setRefreshing(false);
  };

  const handleLoadMore = async () => {
    await loadMore(20);
  };

  const handleTransactionPress = (tx: TransactionWithCategory) => {
    navigate(`/transaction/${tx.id}`);
  };

  const handleTransactionEdit = (tx: TransactionWithCategory) => {
    navigate(`/transaction/${tx.id}`);
  };

  const handleTransactionDelete = (tx: TransactionWithCategory) => {
    navigate(`/transaction/${tx.id}`);
  };

  const handleTransactionAddTag = (tx: TransactionWithCategory) => {
    navigate(`/transaction/${tx.id}`);
  };

  const groupedTransactions = groupByDate(transactions);
  const sortedDates = Object.keys(groupedTransactions).sort((a, b) => b.localeCompare(a));

  return (
    <div className="min-h-screen bg-gray-50 pb-24">
      <div className="bg-white sticky top-0 z-10 px-4 py-4 flex items-center justify-between border-b border-gray-100">
        <button onClick={() => navigate(-1)} className="text-gray-600 text-lg">
          ←
        </button>
        <h1 className="text-lg font-bold text-gray-800">账单明细</h1>
        <button
          onClick={() => navigate('/filter')}
          className="text-primary-500 text-sm font-medium"
        >
          筛选
        </button>
      </div>

      {(Object.keys(filters).length > 0) && (
        <div className="bg-primary-50 px-4 py-3 flex items-center justify-between">
          <span className="text-primary-700 text-sm">已应用筛选条件</span>
          <button
            onClick={() => {
              resetFilters();
              fetchTransactions({}, 20);
            }}
            className="text-primary-500 text-sm font-medium"
          >
            清除筛选
          </button>
        </div>
      )}

      {loading && transactions.length === 0 ? (
        <Loading text="加载中..." />
      ) : transactions.length === 0 ? (
        <Empty
          icon="📋"
          text="没有账单记录"
          action={{ text: '去记账', onClick: () => navigate('/add') }}
        />
      ) : (
        <PullToRefresh onRefresh={handleRefresh}>
          <div className="px-4 py-4">
            {sortedDates.map((dateKey) => {
              const dayTransactions = groupedTransactions[dateKey];
              const dayIncome = dayTransactions
                .filter((t) => t.type === 'income')
                .reduce((sum, t) => sum + t.amount, 0);
              const dayExpense = dayTransactions
                .filter((t) => t.type === 'expense')
                .reduce((sum, t) => sum + t.amount, 0);

              return (
                <div key={dateKey} className="mb-4">
                  <div className="flex items-center justify-between mb-2 px-2">
                    <span className="text-gray-500 text-sm font-medium">{dateKey}</span>
                    <div className="text-xs text-gray-400">
                      {dayIncome > 0 && <span className="text-income mr-3">收 ¥{dayIncome.toFixed(2)}</span>}
                      {dayExpense > 0 && <span className="text-expense">支 ¥{dayExpense.toFixed(2)}</span>}
                    </div>
                  </div>
                  <div className="bg-white rounded-2xl overflow-hidden shadow-sm">
                    {dayTransactions.map((tx) => (
                      <TransactionItem
                        key={tx.id}
                        transaction={tx}
                        onPress={handleTransactionPress}
                        onEdit={handleTransactionEdit}
                        onDelete={handleTransactionDelete}
                        onAddTag={handleTransactionAddTag}
                      />
                    ))}
                  </div>
                </div>
              );
            })}

            <InfiniteScroll
              loadMore={handleLoadMore}
              hasMore={hasMore}
              threshold={10}
            >
              {loading && <div className="text-center py-4 text-gray-400 text-sm">加载更多...</div>}
            </InfiniteScroll>
          </div>
        </PullToRefresh>
      )}

      <button
        onClick={() => navigate('/add')}
        className="fixed bottom-24 right-6 w-14 h-14 bg-primary-500 text-white rounded-full shadow-lg flex items-center justify-center text-2xl hover:bg-primary-600 transition-colors z-10"
      >
        +
      </button>
    </div>
  );
};
