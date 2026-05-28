import React, { useState, useMemo } from 'react';
import { TransactionType, Category } from '../types';

interface CategorySelectorProps {
  categories: Category[];
  selectedId: number | null;
  onSelect: (result: { categoryId: number; subCategoryId: number | null }) => void;
  type?: TransactionType;
  selectedSubCategoryId?: number | null;
}

export const CategorySelector: React.FC<CategorySelectorProps> = ({
  categories,
  selectedId,
  onSelect,
  type,
  selectedSubCategoryId,
}) => {
  const getInitialExpandedId = (): number | null => {
    const mainCategory = categories.find((c) => c.id === selectedId);
    if (mainCategory && mainCategory.parentId === null) {
      return selectedId;
    }
    if (selectedSubCategoryId) {
      const subCategory = categories.find((c) => c.id === selectedSubCategoryId);
      if (subCategory && subCategory.parentId !== null) {
        return subCategory.parentId;
      }
    }
    return null;
  };

  const [expandedMainCategoryId, setExpandedMainCategoryId] = useState<number | null>(() =>
    getInitialExpandedId()
  );

  const filteredCategories = useMemo(
    () => (type ? categories.filter((c) => c.type === type) : categories),
    [categories, type]
  );

  const mainCategories = useMemo(
    () => filteredCategories.filter((c) => c.parentId === null),
    [filteredCategories]
  );

  const subCategories = useMemo(
    () =>
      expandedMainCategoryId
        ? filteredCategories.filter((c) => c.parentId === expandedMainCategoryId)
        : [],
    [filteredCategories, expandedMainCategoryId]
  );

  const isMainCategorySelected = (categoryId: number): boolean => {
    if (selectedId === categoryId && !selectedSubCategoryId) {
      return true;
    }
    if (selectedSubCategoryId) {
      const subCategory = categories.find((c) => c.id === selectedSubCategoryId);
      return subCategory?.parentId === categoryId;
    }
    return false;
  };

  const handleMainCategoryClick = (categoryId: number) => {
    const hasSubCategories = filteredCategories.some((c) => c.parentId === categoryId);
    if (hasSubCategories) {
      setExpandedMainCategoryId(categoryId);
    } else {
      setExpandedMainCategoryId(categoryId);
      onSelect({ categoryId, subCategoryId: null });
    }
  };

  const handleSubCategoryClick = (subCategoryId: number | null) => {
    if (expandedMainCategoryId === null) return;
    onSelect({
      categoryId: expandedMainCategoryId,
      subCategoryId,
    });
  };

  return (
    <div>
      <div className="px-4 pt-3 pb-2 border-b border-gray-100">
        <h4 className="text-sm text-gray-500">主分类</h4>
      </div>
      <div className="grid grid-cols-4 gap-3 p-4">
        {mainCategories.map((category) => {
          const isSelected = isMainCategorySelected(category.id);
          const isExpanded = expandedMainCategoryId === category.id;
          return (
            <button
              key={category.id}
              onClick={() => handleMainCategoryClick(category.id)}
              className={`flex flex-col items-center p-3 rounded-xl transition-all duration-200 ${
                isSelected || isExpanded
                  ? 'bg-primary-100 border-2 border-primary-500 scale-105'
                  : 'bg-gray-50 border-2 border-transparent hover:bg-gray-100'
              }`}
            >
              <span className="text-2xl mb-1">{category.icon}</span>
              <span
                className={`text-xs ${
                  isSelected || isExpanded ? 'text-primary-700 font-medium' : 'text-gray-600'
                }`}
              >
                {category.name}
              </span>
            </button>
          );
        })}
      </div>

      {subCategories.length > 0 && (
        <>
          <div className="px-4 pt-3 pb-2 border-t border-gray-100">
            <h4 className="text-sm text-gray-500">子分类（可选）</h4>
          </div>
          <div className="grid grid-cols-4 gap-3 p-4">
            <button
              onClick={() => handleSubCategoryClick(null)}
              className={`flex flex-col items-center p-3 rounded-xl transition-all duration-200 ${
                expandedMainCategoryId !== null &&
                selectedId === expandedMainCategoryId &&
                selectedSubCategoryId === null
                  ? 'bg-primary-100 border-2 border-primary-500 scale-105'
                  : 'bg-gray-50 border-2 border-transparent hover:bg-gray-100'
              }`}
            >
              <span className="text-2xl mb-1">✓</span>
              <span
                className={`text-xs ${
                  expandedMainCategoryId !== null &&
                  selectedId === expandedMainCategoryId &&
                  selectedSubCategoryId === null
                    ? 'text-primary-700 font-medium'
                    : 'text-gray-600'
                }`}
              >
                不选
              </span>
            </button>
            {subCategories.map((category) => {
              const isSelected = selectedSubCategoryId === category.id;
              return (
                <button
                  key={category.id}
                  onClick={() => handleSubCategoryClick(category.id)}
                  className={`flex flex-col items-center p-3 rounded-xl transition-all duration-200 ${
                    isSelected
                      ? 'bg-primary-100 border-2 border-primary-500 scale-105'
                      : 'bg-gray-50 border-2 border-transparent hover:bg-gray-100'
                  }`}
                >
                  <span className="text-2xl mb-1">{category.icon}</span>
                  <span
                    className={`text-xs ${
                      isSelected ? 'text-primary-700 font-medium' : 'text-gray-600'
                    }`}
                  >
                    {category.name}
                  </span>
                </button>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
};
