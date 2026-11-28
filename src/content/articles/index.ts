import type { Article } from '@/types/editorial';
import { articlesBatchA } from './batch-a';
import { articlesBatchB } from './batch-b';
import { articlesBatchC } from './batch-c';

export const articles: Article[] = [
  ...articlesBatchA,
  ...articlesBatchB,
  ...articlesBatchC,
];
