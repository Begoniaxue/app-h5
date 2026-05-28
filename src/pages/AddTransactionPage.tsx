import React, { useState, useEffect } from 'react';
import { useNavigate, useParams, useLocation } from 'react-router-dom';
import { Tabs, Toast, Dialog } from 'antd-mobile';
import { useCategoryStore } from '../store/categoryStore';
import { useTransactionStore } from '../store/transactionStore';
import { CategorySelector } from '../components/CategorySelector';
import { AmountInput } from '../components/AmountInput';
import { DatePicker } from '../components/DatePicker';
import { ImageUploader } from '../components/ImageUploader';
import { Loading } from '../components/Loading';
import { TransactionType } from '../types';
import { validateAmount, validateNote } from '../utils';
import { TransactionService } from '../services/transaction';
import { TAG_COLORS } from '../constants';

export const AddTransactionPage: React.FC = () => {
  const navigate = useNavigate();
  const { id } = useParams();
  const location = useLocation();
  const isEdit = !!id;

  const { categories, fetchCategories, loading: catLoading } = useCategoryStore();
  const { addTransaction, updateTransaction } = useTransactionStore();

  const [type, setType] = useState<TransactionType>('expense');
  const [categoryId, setCategoryId] = useState<number | null>(null);
  const [subCategoryId, setSubCategoryId] = useState<number | null>(null);
  const [amount, setAmount] = useState('');
  const [date, setDate] = useState(Date.now());
  const [note, setNote] = useState('');
  const [imageUrl, setImageUrl] = useState<string | null>(null);
  const [tags, setTags] = useState<string[]>([]);
  const [errors, setErrors] = useState<{ amount?: string; note?: string }>({});
  const [loading, setLoading] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);

  const loadTransaction = async (txId: number) => {
    setLoading(true);
    try {
      const tx = await TransactionService.getById(txId);
      if (tx) {
        setType(tx.type);
        setCategoryId(tx.categoryId);
        setSubCategoryId(tx.subCategoryId);
        setAmount(tx.amount.toString());
        setDate(tx.date);
        setNote(tx.note || '');
        setImageUrl(tx.imageUrl || null);
        setTags(tx.tags || []);
      }
    } catch {
      Toast.show({ content: '加载失败', icon: 'fail' });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCategories();
  }, []);

  useEffect(() => {
    const state = location.state as {
      templateId?: number;
      type?: TransactionType;
      categoryId?: number;
      amount?: number;
      note?: string;
      tags?: string[];
    } | null;

    if (state?.templateId && !isEdit) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      if (state.type) setType(state.type);
      if (state.categoryId) setCategoryId(state.categoryId);
      if (state.amount) setAmount(state.amount.toString());
      if (state.note) setNote(state.note);
      if (state.tags) setTags(state.tags);
    }
  }, [location.state, isEdit]);

  useEffect(() => {
    if (isEdit && id) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      loadTransaction(parseInt(id));
    }
  }, [id, isEdit]);

  const validate = (): boolean => {
    const newErrors: typeof errors = {};
    const amountError = validateAmount(amount);
    if (amountError) newErrors.amount = amountError;
    const noteError = validateNote(note);
    if (noteError) newErrors.note = noteError;
    if (!categoryId) newErrors.amount = '请选择分类';
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async () => {
    if (!validate()) return;
    setLoading(true);

    try {
      const transactionData = {
        type,
        categoryId: categoryId!,
        subCategoryId,
        amount: parseFloat(amount),
        date,
        note: note.trim() || undefined,
        imageUrl: imageUrl || undefined,
        tags,
      };

      if (isEdit && id) {
        await updateTransaction(parseInt(id), transactionData);
        Toast.show({ content: '更新成功', icon: 'success' });
      } else {
        await addTransaction(transactionData);
        Toast.show({ content: '记账成功', icon: 'success' });
      }
      navigate(-1);
    } catch (error) {
      Toast.show({ content: (error as Error).message, icon: 'fail' });
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async () => {
    if (!id) return;
    setLoading(true);
    try {
      await TransactionService.delete(parseInt(id));
      Toast.show({ content: '删除成功', icon: 'success' });
      navigate(-1);
    } catch {
      Toast.show({ content: '删除失败', icon: 'fail' });
    } finally {
      setLoading(false);
      setShowDeleteConfirm(false);
    }
  };

  const getTagColor = (tagName: string): string => {
    const hash = tagName.split('').reduce((acc, char) => {
      return char.charCodeAt(0) + ((acc << 5) - acc);
    }, 0);
    return TAG_COLORS[Math.abs(hash) % TAG_COLORS.length];
  };

  const filteredCategories = categories.filter((c) => c.type === type);

  if (catLoading || (isEdit && loading)) {
    return <Loading fullScreen />;
  }

  return (
    <div className="min-h-screen bg-gray-50 pb-32">
      <div className="bg-white sticky top-0 z-10 px-4 py-4 flex items-center justify-between border-b border-gray-100">
        <button onClick={() => navigate(-1)} className="text-gray-600 text-lg">
          ✕
        </button>
        <h1 className="text-lg font-bold text-gray-800">
          {isEdit ? '编辑账单' : '记一笔'}
        </h1>
        {isEdit ? (
          <button
            onClick={() => setShowDeleteConfirm(true)}
            className="text-red-500 text-sm font-medium"
          >
            删除
          </button>
        ) : (
          <div className="w-10" />
        )}
      </div>

      <div className="bg-white">
        <Tabs
          activeKey={type}
          onChange={(key) => {
            setType(key as TransactionType);
            setCategoryId(null);
            setSubCategoryId(null);
          }}
          className="border-b border-gray-100"
        >
          <Tabs.Tab title="支出" key="expense" />
          <Tabs.Tab title="收入" key="income" />
        </Tabs>
      </div>

      <div className="bg-white py-6 px-4">
        <AmountInput
          value={amount}
          onChange={setAmount}
          error={errors.amount}
        />
      </div>

      <div className="mt-3 bg-white">
        <div className="px-4 py-3 border-b border-gray-100">
          <h3 className="text-gray-700 font-medium">选择分类</h3>
        </div>
        <CategorySelector
          categories={filteredCategories}
          selectedId={categoryId}
          selectedSubCategoryId={subCategoryId}
          onSelect={({ categoryId, subCategoryId }) => {
            setCategoryId(categoryId);
            setSubCategoryId(subCategoryId);
          }}
          type={type}
        />
      </div>

      <div className="mt-3 bg-white px-4 py-4 space-y-4">
        <DatePicker value={date} onChange={setDate} />
        
        <div>
          <label className="block text-gray-600 mb-2">备注</label>
          <textarea
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="添加备注（可选）"
            className="w-full p-4 bg-gray-50 rounded-xl text-gray-800 resize-none h-24 outline-none focus:ring-2 focus:ring-primary-200"
            maxLength={500}
          />
          {errors.note && <p className="text-red-500 text-sm mt-1">{errors.note}</p>}
          <p className="text-gray-400 text-xs text-right mt-1">{note.length}/500</p>
        </div>

        {tags.length > 0 && (
          <div>
            <label className="block text-gray-600 mb-2">标签</label>
            <div className="flex flex-wrap gap-2">
              {tags.map((tag, index) => (
                <span
                  key={`${tag}-${index}`}
                  className="px-2 py-1 text-xs rounded-full text-white"
                  style={{ backgroundColor: getTagColor(tag) }}
                >
                  {tag}
                </span>
              ))}
            </div>
          </div>
        )}

        <div>
          <label className="block text-gray-600 mb-2">小票图片（可选）</label>
          <ImageUploader value={imageUrl} onChange={setImageUrl} />
        </div>
      </div>

      <div className="fixed bottom-0 left-0 right-0 bg-white border-t border-gray-200 p-4 pb-safe">
        <button
          onClick={handleSubmit}
          disabled={loading || !categoryId || !amount}
          className={`w-full py-4 rounded-xl font-bold text-lg transition-colors ${
            loading || !categoryId || !amount
              ? 'bg-gray-300 text-gray-500'
              : 'bg-primary-500 text-white hover:bg-primary-600'
          }`}
        >
          {loading ? '保存中...' : isEdit ? '保存修改' : '保存'}
        </button>
      </div>

      <Dialog
        visible={showDeleteConfirm}
        title="确认删除"
        content="删除后无法恢复，确定要删除这条账单吗？"
        closeOnAction
        onClose={() => setShowDeleteConfirm(false)}
        actions={[
          { key: 'cancel', text: '取消', onClick: () => setShowDeleteConfirm(false) },
          { key: 'confirm', text: '删除', danger: true, onClick: handleDelete },
        ]}
      />
    </div>
  );
};
