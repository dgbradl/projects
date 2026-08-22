import type { Category, QuestionPack } from '@/domain/types';

import { categories, seedPacks } from '../seed';
import type { PackRepository } from '../repositories';

// Bundled seed content only, for now. The future store screen adds purchased
// packs on top; entitlements will live on the user doc, not here.
export class LocalPackRepository implements PackRepository {
  async listPacks(): Promise<QuestionPack[]> {
    return seedPacks;
  }

  async listCategories(): Promise<Category[]> {
    return [...categories].sort((a, b) => a.sortOrder - b.sortOrder);
  }
}
