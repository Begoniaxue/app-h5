import React, { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { Picker, DatePicker as AntDatePicker, CheckList, Modal } from 'antd-mobile';
import { useCategoryStore } from '../store/categoryStore';
import { useTransactionStore } from '../store/transactionStore';
import { useTagStore } from '../store/tagStore';
import { FilterOptions, TransactionType } from '../types';
import dayjs from 'dayjs';

export const FilterPage: React.FC = () => {
  const navigate = useNavigate();
  const { fetchCategories, categoryTree, fetchCategoryTree } = useCategoryStore();
  const { tags, fetchTags } = useTagStore();
  const { filters, setFilters } = useTransactionStore();

  const [type, setType] = useState<string>(filters.type || '');
  const [mainCategoryId, setMainCategoryId] = useState<number>(filters.categoryId || 0);
  const [subCategoryId, setSubCategoryId] = useState<number>(filters.subCategoryId || 0);
  const [startDate, setStartDate] = useState<number | undefined>(filters.startDate);
  const [endDate, setEndDate] = useState<number | undefined>(filters.endDate);
  const [keyword, setKeyword] = useState<string>(filters.keyword || '');
  const [minAmount, setMinAmount] = useState<string>(filters.minAmount?.toString() || '');
  const [maxAmount, setMaxAmount] = useState<string>(filters.maxAmount?.toString() || '');
  const [selectedTags, setSelectedTags] = useState<string[]>(filters.tags || []);

  const [showTypePicker, setShowTypePicker] = useState(false);
  const [showMainCategoryPicker, setShowMainCategoryPicker] = useState(false);
  const [showSubCategoryPicker, setShowSubCategoryPicker] = useState(false);
  const [showStartDatePicker, setShowStartDatePicker] = useState(false);
  const [showEndDatePicker, setShowEndDatePicker] = useState(false);
  const [showTagPicker, setShowTagPicker] = useState(false);

  useEffect(() => {
    fetchCategories();
    fetchCategoryTree();
    fetchTags();
  }, []);

  const typeOptions = [
    { label: '全部', value: '' },
    { label: '支出', value: 'expense' },
    { label: '收入', value: 'income' },
  ];

  const mainCategoryOptions = useMemo(() => {
    const filteredTree = categoryTree.filter((c) => !type || c.type === type);
    return [
      { label: '全部主分类', value: 0 },
      ...filteredTree.map((c) => ({ label: `${c.icon} ${c.name}`, value: c.id })),
    ];
  }, [categoryTree, type]);

  const subCategoryOptions = useMemo(() => {
    if (!mainCategoryId || mainCategoryId === 0) return [];
    const mainCategory = categoryTree.find((c) => c.id === mainCategoryId);
    const children = mainCategory?.children || [];
    return [
      { label: '全部子分类', value: 0 },
      ...children.map((c) => ({ label: `${c.icon} ${c.name}`, value: c.id })),
    ];
  }, [categoryTree, mainCategoryId]);

  const tagOptions = useMemo(() => {
    return tags.map((tag) => ({
      label: tag.name,
      value: tag.name,
    }));
  }, [tags]);

  const handleTypeChange = (newType: string) => {
    setType(newType);
    setMainCategoryId(0);
    setSubCategoryId(0);
  };

  const handleMainCategoryChange = (newMainCategoryId: number) => {
    setMainCategoryId(newMainCategoryId);
    setSubCategoryId(0);
  };

  const handleReset = () => {
    setType('');
    setMainCategoryId(0);
    setSubCategoryId(0);
    setStartDate(undefined);
    setEndDate(undefined);
    setKeyword('');
    setMinAmount('');
    setMaxAmount('');
    setSelectedTags([]);
  };

  const handleApply = () => {
    const newFilters: FilterOptions = {};
    if (type) newFilters.type = type as TransactionType;
    if (mainCategoryId && mainCategoryId !== 0) newFilters.categoryId = mainCategoryId;
    if (subCategoryId && subCategoryId !== 0) newFilters.subCategoryId = subCategoryId;
    if (startDate) newFilters.startDate = startDate;
    if (endDate) newFilters.endDate = endDate;
    if (keyword.trim()) newFilters.keyword = keyword.trim();
    if (minAmount && !isNaN(parseFloat(minAmount))) newFilters.minAmount = parseFloat(minAmount);
    if (maxAmount && !isNaN(parseFloat(maxAmount))) newFilters.maxAmount = parseFloat(maxAmount);
    if (selectedTags.length > 0) newFilters.tags = selectedTags;

    setFilters(newFilters);
    navigate(-1);
  };

  const hasFilters =
    type ||
    mainCategoryId ||
    subCategoryId ||
    startDate ||
    endDate ||
    keyword ||
    minAmount ||
    maxAmount ||
    selectedTags.length > 0;

  return (
    <div className="min-h-screen bg-gray-50 pb-24">
      <div className="bg-white sticky top-0 z-10 px-4 py-4 flex items-center justify-between border-b border-gray-100">
        <button onClick={() => navigate(-1)} className="text-gray-600 text-lg">
          ✕
        </button>
        <h1 className="text-lg font-bold text-gray-800">筛选</h1>
        <button
          onClick={handleReset}
          className={`text-sm font-medium ${hasFilters ? 'text-primary-500' : 'text-gray-300'}`}
          disabled={!hasFilters}
        >
          重置
        </button>
      </div>

      <div className="mt-3 bg-white">
        <div className="px-4 py-4 border-b border-gray-100">
          <label className="block text-gray-600 mb-2 text-sm">类型</label>
          <button
            onClick={() => setShowTypePicker(true)}
            className="w-full p-4 bg-gray-50 rounded-xl text-left flex items-center justify-between"
          >
            <span className={type ? 'text-gray-800' : 'text-gray-400'}>
              {typeOptions.find((o) => o.value === type)?.label || '全部'}
            </span>
            <span className="text-gray-400">›</span>
          </button>
        </div>

        <div className="px-4 py-4 border-b border-gray-100">
          <label className="block text-gray-600 mb-2 text-sm">主分类</label>
          <button
            onClick={() => setShowMainCategoryPicker(true)}
            className="w-full p-4 bg-gray-50 rounded-xl text-left flex items-center justify-between"
          >
            <span className={mainCategoryId ? 'text-gray-800' : 'text-gray-400'}>
              {mainCategoryOptions.find((o) => o.value === mainCategoryId)?.label || '全部主分类'}
            </span>
            <span className="text-gray-400">›</span>
          </button>
        </div>

        {mainCategoryId && mainCategoryId !== 0 && subCategoryOptions.length > 0 && (
          <div className="px-4 py-4 border-b border-gray-100">
            <label className="block text-gray-600 mb-2 text-sm">子分类</label>
            <button
              onClick={() => setShowSubCategoryPicker(true)}
              className="w-full p-4 bg-gray-50 rounded-xl text-left flex items-center justify-between"
            >
              <span className={subCategoryId ? 'text-gray-800' : 'text-gray-400'}>
                {subCategoryOptions.find((o) => o.value === subCategoryId)?.label || '全部子分类'}
              </span>
              <span className="text-gray-400">›</span>
            </button>
          </div>
        )}

        <div className="px-4 py-4 border-b border-gray-100">
          <label className="block text-gray-600 mb-2 text-sm">标签</label>
          <button
            onClick={() => setShowTagPicker(true)}
            className="w-full p-4 bg-gray-50 rounded-xl text-left flex items-center justify-between"
          >
            <span className={selectedTags.length > 0 ? 'text-gray-800' : 'text-gray-400'}>
              {selectedTags.length > 0 ? `已选 ${selectedTags.length} 个标签` : '选择标签（可多选）'}
            </span>
            <span className="text-gray-400">›</span>
          </button>
          {selectedTags.length > 0 && (
            <div className="flex flex-wrap gap-2 mt-3">
              {selectedTags.map((tag) => (
                <span
                  key={tag}
                  className="inline-flex items-center px-3 py-1 bg-primary-100 text-primary-700 rounded-full text-sm"
                >
                  {tag}
                  <button
                    onClick={() => setSelectedTags(selectedTags.filter((t) => t !== tag))}
                    className="ml-2 text-primary-500 hover:text-primary-700"
                  >
                    ×
                  </button>
                </span>
              ))}
            </div>
          )}
        </div>

        <div className="px-4 py-4 border-b border-gray-100">
          <label className="block text-gray-600 mb-2 text-sm">日期范围</label>
          <div className="flex gap-3">
            <button
              onClick={() => setShowStartDatePicker(true)}
              className="flex-1 p-4 bg-gray-50 rounded-xl text-left"
            >
              <span className="text-gray-400 text-xs">开始日期</span>
              <p className={startDate ? 'text-gray-800' : 'text-gray-400'}>
                {startDate ? dayjs(startDate).format('YYYY-MM-DD') : '不限'}
              </p>
            </button>
            <span className="self-center text-gray-300">—</span>
            <button
              onClick={() => setShowEndDatePicker(true)}
              className="flex-1 p-4 bg-gray-50 rounded-xl text-left"
            >
              <span className="text-gray-400 text-xs">结束日期</span>
              <p className={endDate ? 'text-gray-800' : 'text-gray-400'}>
                {endDate ? dayjs(endDate).format('YYYY-MM-DD') : '不限'}
              </p>
            </button>
          </div>
        </div>

        <div className="px-4 py-4 border-b border-gray-100">
          <label className="block text-gray-600 mb-2 text-sm">关键词</label>
          <input
            type="text"
            value={keyword}
            onChange={(e) => setKeyword(e.target.value)}
            placeholder="搜索备注或分类"
            className="w-full p-4 bg-gray-50 rounded-xl text-gray-800 outline-none focus:ring-2 focus:ring-primary-200"
          />
        </div>

        <div className="px-4 py-4">
          <label className="block text-gray-600 mb-2 text-sm">金额范围</label>
          <div className="flex gap-3 items-center">
            <input
              type="text"
              value={minAmount}
              onChange={(e) => setMinAmount(e.target.value.replace(/[^\d.]/g, ''))}
              placeholder="最小"
              className="flex-1 p-4 bg-gray-50 rounded-xl text-gray-800 text-center outline-none focus:ring-2 focus:ring-primary-200"
            />
            <span className="text-gray-400">—</span>
            <input
              type="text"
              value={maxAmount}
              onChange={(e) => setMaxAmount(e.target.value.replace(/[^\d.]/g, ''))}
              placeholder="最大"
              className="flex-1 p-4 bg-gray-50 rounded-xl text-gray-800 text-center outline-none focus:ring-2 focus:ring-primary-200"
            />
          </div>
        </div>
      </div>

      <div className="fixed bottom-0 left-0 right-0 bg-white border-t border-gray-200 p-4 pb-safe">
        <button
          onClick={handleApply}
          className="w-full py-4 bg-primary-500 text-white rounded-xl font-bold text-lg hover:bg-primary-600 transition-colors"
        >
          应用筛选
        </button>
      </div>

      <Picker
        visible={showTypePicker}
        columns={[typeOptions]}
        onClose={() => setShowTypePicker(false)}
        onConfirm={(value) => handleTypeChange(String(value[0] || ''))}
        value={[type]}
      />

      <Picker
        visible={showMainCategoryPicker}
        columns={[mainCategoryOptions]}
        onClose={() => setShowMainCategoryPicker(false)}
        onConfirm={(value) => handleMainCategoryChange(Number(value[0]) || 0)}
        value={[mainCategoryId]}
      />

      {mainCategoryId && mainCategoryId !== 0 && subCategoryOptions.length > 0 && (
        <Picker
          visible={showSubCategoryPicker}
          columns={[subCategoryOptions]}
          onClose={() => setShowSubCategoryPicker(false)}
          onConfirm={(value) => setSubCategoryId(Number(value[0]) || 0)}
          value={[subCategoryId]}
        />
      )}

      <Modal
        visible={showTagPicker}
        content={
          <div className="max-h-96 overflow-y-auto">
            <CheckList
              value={selectedTags}
              onChange={(val) => setSelectedTags(val as string[])}
              multiple
            >
              {tagOptions.length > 0 ? (
                tagOptions.map((option) => (
                  <CheckList.Item key={option.value} value={option.value}>
                    {option.label}
                  </CheckList.Item>
                ))
              ) : (
                <p className="text-center text-gray-400 py-8">暂无标签</p>
              )}
            </CheckList>
          </div>
        }
        title="选择标签"
        closeOnAction
        onClose={() => setShowTagPicker(false)}
        actions={[
          { key: 'cancel', text: '取消', onClick: () => setShowTagPicker(false) },
          { key: 'confirm', text: '确定', onClick: () => setShowTagPicker(false), primary: true },
        ]}
      />

      <AntDatePicker
        visible={showStartDatePicker}
        onClose={() => setShowStartDatePicker(false)}
        onConfirm={(date) => setStartDate(date.getTime())}
        max={endDate ? new Date(endDate) : new Date()}
      />

      <AntDatePicker
        visible={showEndDatePicker}
        onClose={() => setShowEndDatePicker(false)}
        onConfirm={(date) => setEndDate(date.getTime())}
        min={startDate ? new Date(startDate) : undefined}
        max={new Date()}
      />
    </div>
  );
};
