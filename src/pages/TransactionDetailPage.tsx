import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { TransactionService } from '../services/transaction';
import { TransactionWithCategory } from '../types';
import { Loading } from '../components/Loading';
import { formatAmount, formatDateTime } from '../utils';

export const TransactionDetailPage: React.FC = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [transaction, setTransaction] = useState<TransactionWithCategory | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (id) {
      loadTransaction(parseInt(id));
    }
  }, [id]);

  const loadTransaction = async (txId: number) => {
    setLoading(true);
    try {
      const tx = await TransactionService.getById(txId);
      setTransaction(tx);
    } catch (error) {
      console.error('Load transaction failed:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return <Loading fullScreen />;
  }

  if (!transaction) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <p className="text-gray-500 mb-4">账单不存在</p>
          <button
            onClick={() => navigate(-1)}
            className="px-4 py-2 bg-primary-500 text-white rounded-lg"
          >
            返回
          </button>
        </div>
      </div>
    );
  }

  const handleEdit = () => {
    navigate(`/edit/${transaction.id}`);
  };

  return (
    <div className="min-h-screen bg-gray-50 pb-24">
      <div className="bg-white sticky top-0 z-10 px-4 py-4 flex items-center justify-between border-b border-gray-100">
        <button onClick={() => navigate(-1)} className="text-gray-600 text-lg">
          ←
        </button>
        <h1 className="text-lg font-bold text-gray-800">账单详情</h1>
        <button onClick={handleEdit} className="text-primary-500 text-sm font-medium">
          编辑
        </button>
      </div>

      <div className="px-4 py-6">
        <div
          className={`rounded-2xl p-6 mb-4 ${
            transaction.type === 'income' ? 'bg-green-50' : 'bg-red-50'
          }`}
        >
          <div className="text-center mb-4">
            <div
              className="w-16 h-16 rounded-full flex items-center justify-center text-3xl mx-auto mb-3"
              style={{ backgroundColor: transaction.categoryColor + '30' }}
            >
              {transaction.categoryIcon}
            </div>
            <p className="text-gray-600 text-sm mb-1">{transaction.categoryName}</p>
            <p
              className={`text-4xl font-bold ${
                transaction.type === 'income' ? 'text-income' : 'text-expense'
              }`}
            >
              {formatAmount(transaction.amount, transaction.type)}
            </p>
          </div>
        </div>

        <div className="bg-white rounded-2xl overflow-hidden">
          <div className="p-4 border-b border-gray-100">
            <div className="flex justify-between">
              <span className="text-gray-500">类型</span>
              <span className={transaction.type === 'income' ? 'text-income' : 'text-expense'}>
                {transaction.type === 'income' ? '收入' : '支出'}
              </span>
            </div>
          </div>
          <div className="p-4 border-b border-gray-100">
            <div className="flex justify-between">
              <span className="text-gray-500">分类</span>
              <span className="text-gray-800">
                {transaction.categoryIcon} {transaction.categoryName}
              </span>
            </div>
          </div>
          <div className="p-4 border-b border-gray-100">
            <div className="flex justify-between">
              <span className="text-gray-500">金额</span>
              <span className="text-gray-800 font-medium">¥{transaction.amount.toFixed(2)}</span>
            </div>
          </div>
          <div className="p-4 border-b border-gray-100">
            <div className="flex justify-between">
              <span className="text-gray-500">时间</span>
              <span className="text-gray-800">{formatDateTime(transaction.date)}</span>
            </div>
          </div>
          {transaction.note && (
            <div className="p-4 border-b border-gray-100">
              <p className="text-gray-500 mb-2">备注</p>
              <p className="text-gray-800">{transaction.note}</p>
            </div>
          )}
          {transaction.imageUrl && (
            <div className="p-4">
              <p className="text-gray-500 mb-2">小票图片</p>
              <img
                src={transaction.imageUrl}
                alt="小票"
                className="w-full max-w-xs rounded-xl"
              />
            </div>
          )}
        </div>

        <div className="mt-4 text-center text-gray-400 text-xs">
          <p>创建于 {formatDateTime(transaction.createdAt)}</p>
          {transaction.updatedAt !== transaction.createdAt && (
            <p>更新于 {formatDateTime(transaction.updatedAt)}</p>
          )}
        </div>
      </div>

      <div className="fixed bottom-0 left-0 right-0 bg-white border-t border-gray-200 p-4 pb-safe">
        <div className="flex gap-3">
          <button
            onClick={() => navigate(-1)}
            className="flex-1 py-4 bg-gray-100 text-gray-700 rounded-xl font-bold text-lg hover:bg-gray-200 transition-colors"
          >
            返回
          </button>
          <button
            onClick={handleEdit}
            className="flex-1 py-4 bg-primary-500 text-white rounded-xl font-bold text-lg hover:bg-primary-600 transition-colors"
          >
            编辑
          </button>
        </div>
      </div>
    </div>
  );
};
