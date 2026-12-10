import type { KeyboardEvent, MouseEvent } from 'react';
import type { Spot } from '../shared/model';
import { WardIcon } from './ui';

type Point = Pick<Spot, 'x' | 'y'>;

interface MapProps {
  spots?: Spot[];
  selected?: Point;
  onPick?: (x: number, y: number) => void;
  onOpen?: (id: string) => void;
}

const clamp = (n: number) => Math.round(Math.min(99, Math.max(1, n)));
const position = ({ x, y }: Point) => ({ left: x + '%', top: y + '%' });

export default function WardMap({ spots = [], selected, onPick, onOpen }: MapProps) {
  function pick(event: MouseEvent<HTMLButtonElement>) {
    if (event.detail === 0) {
      onPick?.(selected?.x ?? 50, selected?.y ?? 50);
      return;
    }
    const bounds = event.currentTarget.getBoundingClientRect();
    onPick?.(clamp(100 * (event.clientX - bounds.left) / bounds.width),
      clamp(100 * (event.clientY - bounds.top) / bounds.height));
  }

  function move(event: KeyboardEvent<HTMLButtonElement>) {
    const steps: Record<string, [number, number]> = {
      ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1],
    };
    const step = steps[event.key];
    if (!step) return;
    event.preventDefault();
    onPick?.(clamp((selected?.x ?? 50) + step[0]), clamp((selected?.y ?? 50) + step[1]));
  }

  const point = selected ?? (spots.length === 1 && !onOpen ? spots[0] : undefined);
  return (
    <figure className="ward-map">
      <div className="map-surface">
        <img className="terrain-image" src="/terrain.webp" width="1100" height="1100" draggable={false}
          alt="Схема поля боя: база Света на юго-западе, база Тьмы на северо-востоке. Река пересекает три линии с северо-запада на юго-восток." />
        {onPick && <button type="button" className="map-picker"
          aria-label="Выбрать координаты на карте. Используйте мышь или стрелки."
          onClick={pick} onKeyDown={move} />}
        {spots.map((spot) => {
          const marker = <WardIcon ward={spot.ward} />;
          const pinClass = 'map-pin pin-' + spot.ward;
          return onOpen
            ? <button type="button" key={spot.id} className={pinClass} style={position(spot)}
                aria-label={spot.title} title={spot.title} onClick={() => onOpen(spot.id)}>{marker}</button>
            : <span key={spot.id} className={pinClass} style={position(spot)} title={spot.title}>{marker}</span>;
        })}
        {selected && <span className="map-crosshair" style={position(selected)} aria-hidden="true" />}
      </div>
      <figcaption className="map-caption">
        <span><i aria-hidden="true" />Схема местности</span>
        <span className="map-coordinates">{point ? 'X ' + point.x + ' · Y ' + point.y : 'Шаг сетки 10%'}</span>
      </figcaption>
    </figure>
  );
}
