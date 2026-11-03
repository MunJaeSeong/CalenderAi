import { colors } from '@/theme';
import type { EventCategory } from '@/types';

/** 카테고리 id에 해당하는 색. 없거나 미분류면 보조 회색을 쓴다. */
export function categoryColorOf(categories: EventCategory[], categoryId: string | null): string {
  return categories.find((category) => category.id === categoryId)?.color ?? colors.muted;
}

/** 카테고리 id에 해당하는 이름. 없으면 미분류로 보여 준다. */
export function categoryNameOf(categories: EventCategory[], categoryId: string | null): string {
  return categories.find((category) => category.id === categoryId)?.name ?? '미분류';
}
