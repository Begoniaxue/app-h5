import { create } from 'zustand';
import { TransactionTemplate, TransactionType } from '../types';
import { TemplateService } from '../services/template';

interface TemplateState {
  templates: TransactionTemplate[];
  loading: boolean;
  error: string | null;
  fetchTemplates: (type?: TransactionType) => Promise<void>;
  addTemplate: (template: Omit<TransactionTemplate, 'id' | 'createdAt' | 'updatedAt'>) => Promise<number>;
  updateTemplate: (id: number, updates: Partial<TransactionTemplate>) => Promise<void>;
  deleteTemplate: (id: number) => Promise<void>;
  getTemplateById: (id: number) => TransactionTemplate | undefined;
  updateSortOrder: (ids: number[]) => Promise<void>;
}

export const useTemplateStore = create<TemplateState>((set, get) => ({
  templates: [],
  loading: false,
  error: null,

  fetchTemplates: async (type?: TransactionType) => {
    set({ loading: true, error: null });
    try {
      const templates = await TemplateService.getAll(type);
      set({ templates, loading: false });
    } catch (error) {
      set({ error: (error as Error).message, loading: false });
    }
  },

  addTemplate: async (template) => {
    const id = await TemplateService.create(template);
    await get().fetchTemplates();
    return id;
  },

  updateTemplate: async (id, updates) => {
    await TemplateService.update(id, updates);
    await get().fetchTemplates();
  },

  deleteTemplate: async (id) => {
    await TemplateService.delete(id);
    const { templates } = get();
    set({ templates: templates.filter(t => t.id !== id) });
  },

  getTemplateById: (id) => {
    return get().templates.find(t => t.id === id);
  },

  updateSortOrder: async (ids: number[]) => {
    await TemplateService.updateSortOrder(ids);
    await get().fetchTemplates();
  },
}));
