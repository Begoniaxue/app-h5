import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Tabs, Dialog, Toast, Input } from 'antd-mobile';
import { useCategoryStore } from '../store/categoryStore';
import { CategoryService } from '../services/category';
import { useConfirm } from '../hooks/useCommon';
import { Loading } from '../components/Loading';
import { Empty } from '../components/Empty';
import { Category, TransactionType, CategoryWithChildren } from '../types';
import { EMOJI_ICONS, CATEGORY_COLORS } from '../constants';

interface EditModalProps {
  visible: boolean;
  title: string;
  category: Partial<Category> | null;
  type: TransactionType;
  parentId: number | null;
  onClose: () => void;
  onSave: (data: Omit<Category, 'id' | 'createdAt' | 'updatedAt'>) => void;
}

const EditModal: React.FC<EditModalProps> = ({
  visible,
  title,
  category,
  type,
  parentId,
  onClose,
  onSave,
}) => {
  const [name, setName] = useState(category?.name || '');
  const [icon, setIcon] = useState(category?.icon || '📦');
  const [color, setColor] = useState(category?.color || '#6b7280');
  const [errors, setErrors] = useState<{ name?: string }>({});

  const handleSave = () => {
    const newErrors: typeof errors = {};
    if (!name.trim()) {
      newErrors.name = '请输入分类名称';
    }
    setErrors(newErrors);
    if (Object.keys(newErrors).length > 0) return;

    onSave({
      name: name.trim(),
      type,
      icon,
      color,
      isDefault: 0,
      sortOrder: category?.sortOrder || 999,
      parentId: category?.parentId ?? parentId,
    });
  };

  return (
    <Dialog
      visible={visible}
      title={title}
      closeOnAction={false}
      onClose={onClose}
      content={
        <div className="space-y-4 pt-2">
        <div>
          <label className="block text-gray-600 mb-2 text-sm">分类名称</label>
          <Input
            value={name}
            onChange={setName}
            placeholder="请输入分类名称"
            className="w-full px-4 py-3 bg-gray-50 rounded-xl"
            maxLength={10}
          />
          {errors.name && <p className="text-red-500 text-xs mt-1">{errors.name}</p>}
        </div>

        <div>
          <label className="block text-gray-600 mb-2 text-sm">选择图标</label>
          <div className="grid grid-cols-8 gap-2 max-h-48 overflow-y-auto p-2 bg-gray-50 rounded-xl">
            {EMOJI_ICONS.map((emoji) => (
              <button
                key={emoji}
                onClick={() => setIcon(emoji)}
                className={`w-8 h-8 flex items-center justify-center text-lg rounded-lg transition-all ${
                  icon === emoji
                    ? 'bg-primary-100 ring-2 ring-primary-500'
                    : 'hover:bg-gray-100'
                }`}
              >
                {emoji}
              </button>
            ))}
          </div>
        </div>

        <div>
          <label className="block text-gray-600 mb-2 text-sm">选择颜色</label>
          <div className="grid grid-cols-10 gap-2 p-2 bg-gray-50 rounded-xl">
            {CATEGORY_COLORS.map((c) => (
              <button
                key={c}
                onClick={() => setColor(c)}
                className={`w-6 h-6 rounded-full transition-all ${
                  color === c ? 'ring-2 ring-offset-2 ring-gray-400' : ''
                }`}
                style={{ backgroundColor: c }}
              />
            ))}
          </div>
        </div>

        <div className="flex items-center p-3 bg-gray-50 rounded-xl">
          <span
            className="w-10 h-10 flex items-center justify-center text-xl rounded-xl mr-3"
            style={{ backgroundColor: color + '20' }}
          >
            {icon}
          </span>
          <div>
            <p className="text-gray-800 font-medium">{name || '分类名称'}</p>
            <p className="text-gray-400 text-xs">预览效果</p>
          </div>
        </div>
      </div>
      }
      actions={[
        { key: 'cancel', text: '取消', onClick: onClose },
        { key: 'confirm', text: '保存', onClick: handleSave },
      ]}
    />
  );
};

export const CategoryManagerPage: React.FC = () => {
  const navigate = useNavigate();
  const { fetchCategories } = useCategoryStore();
  const { visible, config, show, hide, handleConfirm, handleCancel } = useConfirm();

  const [type, setType] = useState<TransactionType>('expense');
  const [categoryTree, setCategoryTree] = useState<CategoryWithChildren[]>([]);
  const [loading, setLoading] = useState(false);
  const [editModalVisible, setEditModalVisible] = useState(false);
  const [editingCategory, setEditingCategory] = useState<Partial<Category> | null>(null);
  const [editingTitle, setEditingTitle] = useState('');
  const [editingParentId, setEditingParentId] = useState<number | null>(null);
  const [draggedId, setDraggedId] = useState<number | null>(null);
  const [dragParentId, setDragParentId] = useState<number | null>(null);

  const loadCategoryTree = async (currentType: TransactionType) => {
    setLoading(true);
    try {
      const tree = await CategoryService.getTree(currentType);
      setCategoryTree(tree);
    } catch {
      Toast.show({ content: '加载失败', icon: 'fail' });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void loadCategoryTree(type);
  }, [type]);

  const handleAddCategory = (parentId: number | null = null) => {
    setEditingCategory(null);
    setEditingParentId(parentId);
    setEditingTitle(parentId ? '添加二级分类' : '添加主分类');
    setEditModalVisible(true);
  };

  const handleEditCategory = (category: Category) => {
    setEditingCategory(category);
    setEditingParentId(category.parentId);
    setEditingTitle('编辑分类');
    setEditModalVisible(true);
  };

  const handleDeleteCategory = (category: Category) => {
    const hasChildren = categoryTree.some(
      (c) => c.id === category.id && c.children && c.children.length > 0
    );
    const message = hasChildren
      ? `删除"${category.name}"将同时删除其下所有二级分类，确定要删除吗？`
      : `确定要删除分类"${category.name}"吗？`;

    show({
      title: '确认删除',
      message,
      onConfirm: async () => {
        try {
          await CategoryService.delete(category.id);
          await loadCategoryTree(type);
          await fetchCategories();
          Toast.show({ content: '删除成功', icon: 'success' });
        } catch (error) {
          Toast.show({ content: (error as Error).message, icon: 'fail' });
        }
      },
    });
  };

  const handleSaveCategory = async (data: Omit<Category, 'id' | 'createdAt' | 'updatedAt'>) => {
    try {
      if (editingCategory?.id) {
        await CategoryService.update(editingCategory.id, data);
        Toast.show({ content: '更新成功', icon: 'success' });
      } else {
        await CategoryService.create(data);
        Toast.show({ content: '添加成功', icon: 'success' });
      }
      setEditModalVisible(false);
      await loadCategoryTree(type);
      await fetchCategories();
    } catch (error) {
      Toast.show({ content: (error as Error).message, icon: 'fail' });
    }
  };

  const handleRestoreDefaults = () => {
    show({
      title: '恢复默认分类',
      message: '此操作将删除所有自定义分类，恢复为系统默认分类，确定要继续吗？',
      onConfirm: async () => {
        try {
          await CategoryService.restoreDefaults();
          await loadCategoryTree(type);
          await fetchCategories();
          Toast.show({ content: '已恢复默认分类', icon: 'success' });
        } catch {
          Toast.show({ content: '恢复失败', icon: 'fail' });
        }
      },
    });
  };

  const handleDragStart = (id: number, parentId: number | null) => {
    setDraggedId(id);
    setDragParentId(parentId);
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
  };

  const handleDrop = async (targetId: number, targetParentId: number | null) => {
    if (!draggedId || draggedId === targetId || dragParentId !== targetParentId) {
      setDraggedId(null);
      setDragParentId(null);
      return;
    }

    let items: Category[] = [];
    if (targetParentId === null) {
      items = categoryTree.map((c) => ({
        id: c.id,
        name: c.name,
        type: c.type,
        icon: c.icon,
        color: c.color,
        isDefault: c.isDefault,
        sortOrder: c.sortOrder,
        parentId: c.parentId,
        createdAt: c.createdAt,
        updatedAt: c.updatedAt,
      }));
    } else {
      const parent = categoryTree.find((c) => c.id === targetParentId);
      if (parent?.children) {
        items = parent.children;
      }
    }

    const dragIndex = items.findIndex((item) => item.id === draggedId);
    const targetIndex = items.findIndex((item) => item.id === targetId);

    if (dragIndex === -1 || targetIndex === -1) {
      setDraggedId(null);
      setDragParentId(null);
      return;
    }

    const newItems = [...items];
    const [removed] = newItems.splice(dragIndex, 1);
    newItems.splice(targetIndex, 0, removed);

    const orderedIds = newItems.map((item) => item.id);

    try {
      await CategoryService.updateSortOrder(orderedIds);
      await loadCategoryTree(type);
      await fetchCategories();
    } catch {
      Toast.show({ content: '排序失败', icon: 'fail' });
    } finally {
      setDraggedId(null);
      setDragParentId(null);
    }
  };

  const renderCategoryItem = (category: CategoryWithChildren, isChild: boolean = false) => (
    <div
      key={category.id}
      draggable
      onDragStart={() => handleDragStart(category.id, category.parentId)}
      onDragOver={handleDragOver}
      onDrop={() => handleDrop(category.id, category.parentId)}
      className={`flex items-center p-3 border-b border-gray-50 active:bg-gray-50 transition-all ${
        draggedId === category.id ? 'opacity-50 bg-primary-50' : ''
      } ${isChild ? 'pl-12 bg-gray-50/50' : ''}`}
    >
      <div
        className="w-10 h-10 flex items-center justify-center text-xl rounded-xl mr-3 flex-shrink-0"
        style={{ backgroundColor: category.color + '20' }}
      >
        {category.icon}
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-gray-800 font-medium truncate">{category.name}</p>
        {!isChild && category.children && category.children.length > 0 && (
          <p className="text-gray-400 text-xs">{category.children.length} 个二级分类</p>
        )}
      </div>
      <div className="flex items-center gap-1 flex-shrink-0">
        {!isChild && (
          <button
            onClick={(e) => {
              e.stopPropagation();
              handleAddCategory(category.id);
            }}
            className="w-8 h-8 flex items-center justify-center text-primary-500 hover:bg-primary-50 rounded-lg"
            title="添加二级分类"
          >
            +
          </button>
        )}
        <button
          onClick={(e) => {
            e.stopPropagation();
            handleEditCategory(category);
          }}
          className="w-8 h-8 flex items-center justify-center text-gray-400 hover:bg-gray-100 rounded-lg"
          title="编辑"
        >
          ✏️
        </button>
        {category.isDefault !== 1 || category.parentId !== null ? (
          <button
            onClick={(e) => {
              e.stopPropagation();
              handleDeleteCategory(category);
            }}
            className="w-8 h-8 flex items-center justify-center text-gray-400 hover:bg-red-50 hover:text-red-500 rounded-lg"
            title="删除"
          >
            🗑️
          </button>
        ) : (
          <div className="w-8" />
        )}
        <div className="w-6 text-center text-gray-300 cursor-grab">⋮⋮</div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-gray-50 pb-24">
      <div className="bg-white sticky top-0 z-10 px-4 py-4 flex items-center justify-between border-b border-gray-100">
        <button onClick={() => navigate(-1)} className="text-gray-600 text-lg">
          ←
        </button>
        <h1 className="text-lg font-bold text-gray-800">分类管理</h1>
        <button
          onClick={handleRestoreDefaults}
          className="text-primary-500 text-sm font-medium"
        >
          恢复默认
        </button>
      </div>

      <div className="bg-white">
        <Tabs
          activeKey={type}
          onChange={(key) => setType(key as TransactionType)}
          className="border-b border-gray-100"
        >
          <Tabs.Tab title="支出" key="expense" />
          <Tabs.Tab title="收入" key="income" />
        </Tabs>
      </div>

      {loading ? (
        <Loading text="加载中..." />
      ) : categoryTree.length === 0 ? (
        <Empty icon="📁" text="暂无分类" />
      ) : (
        <div className="px-4 py-4 space-y-4">
          {categoryTree.map((parent) => (
            <div key={parent.id} className="bg-white rounded-2xl overflow-hidden shadow-sm">
              {renderCategoryItem(parent)}
              {parent.children && parent.children.length > 0 && (
                <div className="divide-y divide-gray-50">
                  {parent.children.map((child) =>
                    renderCategoryItem(child as CategoryWithChildren, true)
                  )}
                </div>
              )}
            </div>
          ))}

          <p className="text-center text-gray-400 text-xs py-2">
            💡 长按或拖拽 ⋮⋮ 图标可调整排序
          </p>
        </div>
      )}

      <button
        onClick={() => handleAddCategory(null)}
        className="fixed bottom-24 right-6 w-14 h-14 bg-primary-500 text-white rounded-full shadow-lg flex items-center justify-center text-2xl hover:bg-primary-600 transition-colors z-10"
      >
        +
      </button>

      <EditModal
        key={editModalVisible ? `${editingTitle}-${editingCategory?.id || 'new'}` : 'closed'}
        visible={editModalVisible}
        title={editingTitle}
        category={editingCategory}
        type={type}
        parentId={editingParentId}
        onClose={() => setEditModalVisible(false)}
        onSave={handleSaveCategory}
      />

      <Dialog
        visible={visible}
        title={config?.title || ''}
        content={config?.message || ''}
        closeOnAction
        onClose={hide}
        actions={[
          { key: 'cancel', text: '取消', onClick: handleCancel },
          { key: 'confirm', text: '确定', danger: true, onClick: handleConfirm },
        ]}
      />
    </div>
  );
};
