import { z } from 'zod';

export const sideLabels = { radiant: 'Силы Света', dire: 'Силы Тьмы' } as const;
export const wardLabels = { observer: 'Observer', sentry: 'Sentry' } as const;
export const phaseLabels = { lane: 'Стадия линий', mid: 'Середина игры', late: 'Поздняя игра' } as const;

const coordinate = z.number('Укажите точку на карте.').min(1, 'Точка за границей карты.').max(99, 'Точка за границей карты.');

export const spotSchema = z.strictObject({
  title: z.string('Введите название.').trim().min(3, 'Введите хотя бы 3 символа.').max(70, 'Не более 70 символов.'),
  side: z.enum(['radiant', 'dire'], 'Выберите сторону.'),
  ward: z.enum(['observer', 'sentry'], 'Выберите тип варда.'),
  phase: z.enum(['lane', 'mid', 'late'], 'Выберите стадию игры.'),
  x: coordinate,
  y: coordinate,
  note: z.string('Опишите позицию.').trim().min(10, 'Добавьте хотя бы 10 символов.').max(900, 'Не более 900 символов.'),
});

export type SpotInput = z.infer<typeof spotSchema>;
export type Spot = SpotInput & { id: string };
export type Side = SpotInput['side'];
export type Ward = SpotInput['ward'];
export type Phase = SpotInput['phase'];
