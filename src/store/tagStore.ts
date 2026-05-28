import { create } from 'zustand';
import { Tag } from '../types';
import { TagService } from '../services/tag';

interface TagState {
  tags: Tag[];
  loading: boolean;
  error: string | null;
  fetchTags: () => Promise<void>;
  addTag: (tag: Omit<Tag, 'id' | 'createdAt' | 'updatedAt' | 'usageCount'>) => Promise<number>;
  updateTag: (id: number, updates: Partial<Omit<Tag, 'id' | 'createdAt' | 'usageCount'>>) => Promise<void>;
  deleteTag: (id: number) => Promise<void>;
  getTagById: (id: number) => Tag | undefined;
  getTagByName: (name: string) => Promise<Tag | null>;
  getOrCreateTag: (name: string, color?: string) => Promise<number>;
}

export const useTagStore = create<TagState>((set, get) => ({
  tags: [],
  loading: false,
  error: null,

  fetchTags: async () => {
    set({ loading: true, error: null });
    try {
      const tags = await TagService.getAll();
      set({ tags, loading: false });
    } catch (error) {
      set({ error: (error as Error).message, loading: false });
    }
  },

  addTag: async (tag) => {
    const id = await TagService.create(tag);
    await get().fetchTags();
    return id;
  },

  updateTag: async (id, updates) => {
    await TagService.update(id, updates);
    await get().fetchTags();
  },

  deleteTag: async (id) => {
    await TagService.delete(id);
    const { tags } = get();
    set({ tags: tags.filter(t => t.id !== id) });
  },

  getTagById: (id) => {
    return get().tags.find(t => t.id === id);
  },

  getTagByName: async (name) => {
    return await TagService.getByName(name);
  },

  getOrCreateTag: async (name, color) => {
    const id = await TagService.getOrCreate(name, color);
    await get().fetchTags();
    return id;
  },
}));
