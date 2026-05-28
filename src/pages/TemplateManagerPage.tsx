import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Tabs, Dialog, Toast, Input, Picker } from 'antd-mobile';
import { useTemplateStore } from '../store/templateStore';
import { useCategoryStore } from '../store/categoryStore';
import { useConfirm } from '../hooks/useCommon';
import { Loading } from '../components/Loading';
import { Empty } from '../components/Empty';
import { TransactionTemplate, TransactionType, Category } from '../types';
import { formatAmount, validateAmount } from '../utils';
import { TAG_COLORS } from '../constants';

interface TemplateWithCategory extends TransactionTemplate {
  category?: Category;
}

interface EditModalProps {
  visible: boolean;
  title: string;
  template: Partial<TransactionTemplate> | null;
  type: TransactionType;
  onClose: () => void;
  onSave: (data: Omit<TransactionTemplate, 'id' | 'createdAt' | 'updatedAt'>) => void;
}

const EditModal: React.FC<EditModalProps> = ({
  visible,
  title,
  template,
  type,
  onClose,
  onSave,
}) => {
  const { categories, fetchCategories } = useCategoryStore();
  const [name, setName] = useState(template?.name || '');
  const [amount, setAmount] = useState(template?.amount?.toString() || '');
  const [categoryId, setCategoryId] = useState<number | null>(template?.categoryId || null);
  const [note, setNote] = useState(template?.note || '');
  const [tagInput, setTagInput] = useState('');
  const [tags, setTags] = useState<string[]>(template?.tags || []);
  const [errors, setErrors] = useState<{ name?: string; amount?: string; categoryId?: string }>({});

  useEffect(() => {
    if (visible) {
      fetchCategories(type);
    }
  }, [visible, type, fetchCategories]);

  useEffect(() => {
    if (visible) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setName(template?.name || '');
      setAmount(template?.amount?.toString() || '');
      setCategoryId(template?.categoryId || null);
      setNote(template?.note || '');
      setTags(template?.tags || []);
      setErrors({});
    }
  }, [visible, template]);

  const filteredCategories = categories.filter((c) => c.type === type && c.parentId === null);
  const categoryOptions = filteredCategories.map((c) => ({
    label: `${c.icon} ${c.name}`,
    value: c.id.toString(),
  }));

  const getTagColor = (tagName: string): string => {
    const hash = tagName.split('').reduce((acc, char) => {
      return char.charCodeAt(0) + ((acc << 5) - acc);
    }, 0);
    return TAG_COLORS[Math.abs(hash) % TAG_COLORS.length];
  };

  const handleAddTag = () => {
    const trimmedTag = tagInput.trim();
    if (trimmedTag && !tags.includes(trimmedTag) && tags.length < 5) {
      setTags([...tags, trimmedTag]);
      setTagInput('');
    }
  };

  const handleRemoveTag = (tagToRemove: string) => {
    setTags(tags.filter((t) => t !== tagToRemove));
  };

  const handleSave = () => {
    const newErrors: typeof errors = {};
    if (!name.trim()) {
      newErrors.name = '请输入模板名称';
    }
    const amountError = validateAmount(amount);
    if (amountError) {
      newErrors.amount = amountError;
    }
    if (!categoryId) {
      newErrors.categoryId = '请选择分类';
    }
    setErrors(newErrors);
    if (Object.keys(newErrors).length > 0) return;

    onSave({
      name: name.trim(),
      type,
      categoryId: categoryId!,
      subCategoryId: template?.subCategoryId ?? null,
      amount: parseFloat(amount),
      note: note.trim() || undefined,
      tags,
      sortOrder: template?.sortOrder || 999,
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
        <div className="flex items-center gap-3">
          <label className="text-gray-600 text-sm w-20 flex-shrink-0">模板名称</label>
          <div className="flex-1">
            <Input
              value={name}
              onChange={setName}
              placeholder="请输入模板名称"
              className="w-full px-4 py-2.5 bg-gray-50 rounded-xl text-sm"
              maxLength={20}
            />
            {errors.name && <p className="text-red-500 text-xs mt-1">{errors.name}</p>}
          </div>
        </div>

        <div className="flex items-center gap-3">
          <label className="text-gray-600 text-sm w-20 flex-shrink-0">金额</label>
          <div className="flex-1">
            <Input
              value={amount}
              onChange={setAmount}
              placeholder="请输入金额"
              type="number"
              className="w-full px-4 py-2.5 bg-gray-50 rounded-xl text-sm"
            />
            {errors.amount && <p className="text-red-500 text-xs mt-1">{errors.amount}</p>}
          </div>
        </div>

        <div className="flex items-center gap-3">
          <label className="text-gray-600 text-sm w-20 flex-shrink-0">选择分类</label>
          <div className="flex-1">
            <Picker
              columns={[categoryOptions]}
              value={categoryId ? [categoryId.toString()] : undefined}
              onConfirm={(value) => setCategoryId(parseInt(value[0] as string))}
            >
              {(_, { open }) => (
                <div
                  onClick={open}
                  className="w-full px-4 py-2.5 bg-gray-50 rounded-xl flex items-center justify-between text-sm"
                >
                  {categoryId ? (
                    <span className="text-gray-800">
                      {filteredCategories.find((c) => c.id === categoryId)?.icon}{' '}
                      {filteredCategories.find((c) => c.id === categoryId)?.name}
                    </span>
                  ) : (
                    <span className="text-gray-400">请选择分类</span>
                  )}
                  <span className="text-gray-400">›</span>
                </div>
              )}
            </Picker>
            {errors.categoryId && <p className="text-red-500 text-xs mt-1">{errors.categoryId}</p>}
          </div>
        </div>

        <div className="flex items-start gap-3">
          <label className="text-gray-600 text-sm w-20 flex-shrink-0 pt-2.5">备注（可选）</label>
          <div className="flex-1">
            <textarea
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="添加备注"
              className="w-full px-4 py-2.5 bg-gray-50 rounded-xl text-gray-800 resize-none h-16 outline-none focus:ring-2 focus:ring-primary-200 text-sm"
              maxLength={200}
            />
          </div>
        </div>

        <div className="flex items-start gap-3">
          <label className="text-gray-600 text-sm w-20 flex-shrink-0 pt-2">标签（可选）</label>
          <div className="flex-1">
            <div className="flex gap-2 mb-2">
              <Input
                value={tagInput}
                onChange={setTagInput}
                placeholder="输入标签，最多5个"
                className="flex-1 px-4 py-2 bg-gray-50 rounded-xl text-sm"
                maxLength={10}
                onEnterPress={handleAddTag}
              />
              <button
                onClick={handleAddTag}
                disabled={!tagInput.trim() || tags.length >= 5}
                className="px-4 py-2 bg-primary-500 text-white rounded-xl disabled:bg-gray-300 text-sm"
              >
                添加
              </button>
            </div>
            {tags.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {tags.map((tag) => (
                  <span
                    key={tag}
                    className="px-2 py-1 text-xs rounded-full text-white flex items-center gap-1"
                    style={{ backgroundColor: getTagColor(tag) }}
                  >
                    {tag}
                    <button
                      onClick={() => handleRemoveTag(tag)}
                      className="w-4 h-4 flex items-center justify-center hover:bg-white/20 rounded-full"
                    >
                      ×
                    </button>
                  </span>
                ))}
              </div>
            )}
          </div>
        </div>

        {categoryId && (
          <div className="flex items-center p-3 bg-gray-50 rounded-xl ml-[5.75rem]">
            <span
              className="w-10 h-10 flex items-center justify-center text-xl rounded-xl mr-3"
              style={{
                backgroundColor:
                  (filteredCategories.find((c) => c.id === categoryId)?.color || '#6b7280') + '20',
              }}
            >
              {filteredCategories.find((c) => c.id === categoryId)?.icon}
            </span>
            <div>
              <p className="text-gray-800 font-medium text-sm">
                {name || '模板名称'} - {formatAmount(parseFloat(amount) || 0, type)}
              </p>
              <p className="text-gray-400 text-xs">预览效果</p>
            </div>
          </div>
        )}

        <div className="flex gap-3 pt-2">
          <button
            onClick={onClose}
            className="flex-1 py-3 bg-gray-100 text-gray-600 rounded-xl font-medium text-sm hover:bg-gray-200 transition-colors"
          >
            取消
          </button>
          <button
            onClick={handleSave}
            className="flex-1 py-3 bg-primary-500 text-white rounded-xl font-medium text-sm hover:bg-primary-600 transition-colors"
          >
            保存
          </button>
        </div>
      </div>
      }
      actions={[]}
    />
  );
};

export const TemplateManagerPage: React.FC = () => {
  const navigate = useNavigate();
  const { templates, loading, fetchTemplates, addTemplate, updateTemplate, deleteTemplate, updateSortOrder } =
    useTemplateStore();
  const { categories, fetchCategories } = useCategoryStore();
  const { visible, config, show, hide, handleConfirm, handleCancel } = useConfirm();

  const [type, setType] = useState<TransactionType>('expense');
  const [editModalVisible, setEditModalVisible] = useState(false);
  const [editingTemplate, setEditingTemplate] = useState<Partial<TransactionTemplate> | null>(null);
  const [editingTitle, setEditingTitle] = useState('');
  const [draggedId, setDraggedId] = useState<number | null>(null);

  useEffect(() => {
    fetchTemplates(type);
    fetchCategories(type);
  }, [type, fetchTemplates, fetchCategories]);

  const templatesWithCategory: TemplateWithCategory[] = templates
    .filter((t) => t.type === type)
    .sort((a, b) => a.sortOrder - b.sortOrder)
    .map((t) => ({
      ...t,
      category: categories.find((c) => c.id === t.categoryId),
    }));

  const handleAddTemplate = () => {
    setEditingTemplate(null);
    setEditingTitle('新增模板');
    setEditModalVisible(true);
  };

  const handleEditTemplate = (template: TransactionTemplate) => {
    setEditingTemplate(template);
    setEditingTitle('编辑模板');
    setEditModalVisible(true);
  };

  const handleDeleteTemplate = (template: TransactionTemplate) => {
    show({
      title: '确认删除',
      message: `确定要删除模板"${template.name}"吗？`,
      onConfirm: async () => {
        try {
          await deleteTemplate(template.id);
          Toast.show({ content: '删除成功', icon: 'success' });
        } catch (error) {
          Toast.show({ content: (error as Error).message, icon: 'fail' });
        }
      },
    });
  };

  const handleSaveTemplate = async (
    data: Omit<TransactionTemplate, 'id' | 'createdAt' | 'updatedAt'>
  ) => {
    try {
      if (editingTemplate?.id) {
        await updateTemplate(editingTemplate.id, data);
        Toast.show({ content: '更新成功', icon: 'success' });
      } else {
        await addTemplate(data);
        Toast.show({ content: '添加成功', icon: 'success' });
      }
      setEditModalVisible(false);
    } catch (error) {
      Toast.show({ content: (error as Error).message, icon: 'fail' });
    }
  };

  const handleTemplateClick = (template: TransactionTemplate) => {
    navigate('/add', {
      state: {
        templateId: template.id,
        type: template.type,
        categoryId: template.categoryId,
        amount: template.amount,
        note: template.note,
        tags: template.tags,
      },
    });
  };

  const handleDragStart = (id: number) => {
    setDraggedId(id);
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
  };

  const handleDrop = async (targetId: number) => {
    if (!draggedId || draggedId === targetId) {
      setDraggedId(null);
      return;
    }

    const items = [...templatesWithCategory];
    const dragIndex = items.findIndex((item) => item.id === draggedId);
    const targetIndex = items.findIndex((item) => item.id === targetId);

    if (dragIndex === -1 || targetIndex === -1) {
      setDraggedId(null);
      return;
    }

    const newItems = [...items];
    const [removed] = newItems.splice(dragIndex, 1);
    newItems.splice(targetIndex, 0, removed);

    const orderedIds = newItems.map((item) => item.id);

    try {
      await updateSortOrder(orderedIds);
    } catch {
      Toast.show({ content: '排序失败', icon: 'fail' });
    } finally {
      setDraggedId(null);
    }
  };

  const getTagColor = (tagName: string): string => {
    const hash = tagName.split('').reduce((acc, char) => {
      return char.charCodeAt(0) + ((acc << 5) - acc);
    }, 0);
    return TAG_COLORS[Math.abs(hash) % TAG_COLORS.length];
  };

  return (
    <div className="min-h-screen bg-gray-50 pb-24">
      <div className="bg-white sticky top-0 z-10 px-4 py-4 flex items-center justify-between border-b border-gray-100">
        <button onClick={() => navigate(-1)} className="text-gray-600 text-lg">
          ←
        </button>
        <h1 className="text-lg font-bold text-gray-800">模板管理</h1>
        <div className="w-10" />
      </div>

      <div className="bg-white">
        <Tabs
          activeKey={type}
          onChange={(key) => setType(key as TransactionType)}
          className="border-b border-gray-100"
        >
          <Tabs.Tab title="支出模板" key="expense" />
          <Tabs.Tab title="收入模板" key="income" />
        </Tabs>
      </div>

      {loading ? (
        <Loading text="加载中..." />
      ) : templatesWithCategory.length === 0 ? (
        <Empty
          icon="📑"
          text="暂无模板"
          action={{ text: '添加模板', onClick: handleAddTemplate }}
        />
      ) : (
        <div className="px-4 py-4 space-y-3">
          {templatesWithCategory.map((template) => (
            <div
              key={template.id}
              draggable
              onDragStart={() => handleDragStart(template.id)}
              onDragOver={handleDragOver}
              onDrop={() => handleDrop(template.id)}
              className={`bg-white rounded-2xl p-4 shadow-sm transition-all ${
                draggedId === template.id ? 'opacity-50 bg-primary-50' : ''
              }`}
            >
              <div className="flex items-center">
                <div
                  className="w-12 h-12 rounded-full flex items-center justify-center text-2xl mr-4 flex-shrink-0"
                  style={{ backgroundColor: (template.category?.color || '#6b7280') + '20' }}
                >
                  {template.category?.icon || '📦'}
                </div>
                <div className="flex-1 min-w-0" onClick={() => handleTemplateClick(template)}>
                  <div className="flex items-center justify-between mb-1">
                    <span className="font-medium text-gray-800 truncate">{template.name}</span>
                    <span
                      className={`font-bold ${
                        template.type === 'income' ? 'text-income' : 'text-expense'
                      }`}
                    >
                      {formatAmount(template.amount, template.type)}
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-sm text-gray-500 mb-2">
                    <span className="truncate">
                      {template.category?.name || '未分类'}
                      {template.note ? ` · ${template.note}` : ''}
                    </span>
                  </div>
                  {template.tags && template.tags.length > 0 && (
                    <div className="flex flex-wrap gap-1">
                      {template.tags.map((tag, index) => (
                        <span
                          key={`${tag}-${index}`}
                          className="px-2 py-0.5 text-xs rounded-full text-white"
                          style={{ backgroundColor: getTagColor(tag) }}
                        >
                          {tag}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
                <div className="flex items-center gap-1 ml-3 flex-shrink-0">
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      handleEditTemplate(template);
                    }}
                    className="w-8 h-8 flex items-center justify-center text-gray-400 hover:bg-gray-100 rounded-lg"
                    title="编辑"
                  >
                    ✏️
                  </button>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      handleDeleteTemplate(template);
                    }}
                    className="w-8 h-8 flex items-center justify-center text-gray-400 hover:bg-red-50 hover:text-red-500 rounded-lg"
                    title="删除"
                  >
                    🗑️
                  </button>
                  <div className="w-6 text-center text-gray-300 cursor-grab">⋮⋮</div>
                </div>
              </div>
            </div>
          ))}

          <p className="text-center text-gray-400 text-xs py-2">
            💡 点击模板快速记账，拖拽 ⋮⋮ 图标可调整排序
          </p>
        </div>
      )}

      <button
        onClick={handleAddTemplate}
        className="fixed bottom-24 right-6 w-14 h-14 bg-primary-500 text-white rounded-full shadow-lg flex items-center justify-center text-2xl hover:bg-primary-600 transition-colors z-10"
      >
        +
      </button>

      <EditModal
        key={editModalVisible ? `${editingTitle}-${editingTemplate?.id || 'new'}` : 'closed'}
        visible={editModalVisible}
        title={editingTitle}
        template={editingTemplate}
        type={type}
        onClose={() => setEditModalVisible(false)}
        onSave={handleSaveTemplate}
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
