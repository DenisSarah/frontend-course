import type { ItemStage, Position, SituationId } from '../types';

type Option<T> = { value: T; label: string };

export const positions: Option<Position>[] = [
  { value: 1, label: 'Керри' },
  { value: 2, label: 'Мидер' },
  { value: 3, label: 'Офлейнер' },
  { value: 4, label: 'Поддержка' },
  { value: 5, label: 'Полная поддержка' },
];

export const positionById = new Map<number, Option<Position>>(positions.map((position) => [position.value, position]));

export const itemStages: Option<ItemStage>[] = [
  { value: 'start', label: 'Начальная закупка' },
  { value: 'early', label: 'Ранняя игра' },
  { value: 'core', label: 'Основные предметы' },
  { value: 'late', label: 'Поздняя игра' },
  { value: 'situational', label: 'По ситуации' },
];

export const itemStageById = new Map(itemStages.map((stage) => [stage.value, stage]));

export const situations: Option<SituationId>[] = [
  { value: 'balanced', label: 'Равная игра' },
  { value: 'ahead', label: 'Преимущество' },
  { value: 'behind', label: 'Отставание' },
  { value: 'magic', label: 'Много магического урона' },
  { value: 'physical', label: 'Много физического урона' },
  { value: 'push', label: 'Давление на линии' },
  { value: 'defense', label: 'Защита базы' },
];

export const situationById = new Map<string, Option<SituationId>>(situations.map((situation) => [situation.value, situation]));

export const emptyFilters = { search: '', heroId: '', position: '', allyId: '', enemyId: '', situationId: '' } as const;
