import { useEffect } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { phaseLabels, sideLabels, wardLabels } from '../../shared/model';
import type { Spot } from '../../shared/model';
import { useResource } from '../api';
import { Arrow, Loading, RequestError, WardIcon } from '../ui';
import WardMap from '../WardMap';

function SpotList({ spots, url }: { spots: Spot[]; url: (id: string) => string }) {
  return <ol className="spot-list">
    {spots.map((spot) => <li key={spot.id}>
      <Link className="spot-link" to={url(spot.id)}>
        <span className={'spot-icon ward-' + spot.ward}><WardIcon ward={spot.ward} /></span>
        <span className="spot-copy">
          <span className={'spot-meta ward-' + spot.ward}>{wardLabels[spot.ward]}</span>
          <strong className="spot-title">{spot.title}</strong>
          <span className="spot-phase">{sideLabels[spot.side]} · {phaseLabels[spot.phase]}</span>
        </span>
        <Arrow />
      </Link>
    </li>)}
  </ol>;
}

export default function Atlas() {
  useEffect(() => { document.title = 'Карта обзора — Атлас обзора'; }, []);
  const [params, setParams] = useSearchParams();
  const navigate = useNavigate();
  const filters = new URLSearchParams();
  const searchText = (params.get('q') || '').slice(0, 120);
  if (searchText.trim()) filters.set('q', searchText.trim());
  for (const [key, labels] of Object.entries({ side: sideLabels, phase: phaseLabels, ward: wardLabels })) {
    const value = params.get(key);
    if (value && Object.hasOwn(labels, value)) filters.set(key, value);
  }
  const query = filters.toString();
  const { result, retry } = useResource<Spot[]>('/spots' + (query ? '?' + query : ''));
  const spotUrl = (id: string) => '/spots/' + encodeURIComponent(id) + (query ? '?' + query : '');
  const hasFilters = !!query || !!searchText;
  function update(key: string, value: string) {
    setParams((current) => {
      const next = new URLSearchParams(current);
      if (value) next.set(key, value);
      else next.delete(key);
      return next;
    }, { replace: key === 'q', preventScrollReset: true });
  }
  const spots = result?.data;
  return <>
    <div className="page-heading atlas-heading">
      <h1>Карта обзора</h1>
      <p>Позиции для вардов, время установки и задачи на карте.</p>
    </div>
    <div className="atlas-toolbar" role="search" aria-label="Поиск и фильтры точек">
      <label className="search-field">
        <svg viewBox="0 0 24 24" width="19" height="19" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.6"><circle cx="10" cy="10" r="6"/><path d="m14.5 14.5 5 5"/></svg>
        <span className="sr-only">Поиск по точкам</span>
        <input type="search" placeholder="Найти точку…" maxLength={120} value={searchText} onChange={(event) => update('q', event.target.value)} />
      </label>
      <div className="ward-switch" role="group" aria-label="Тип варда">
        {(['', 'observer', 'sentry'] as const).map((ward) => <button key={ward} type="button" aria-pressed={(filters.get('ward') || '') === ward} onClick={() => update('ward', ward)}>{ward ? wardLabels[ward] : 'Все'}</button>)}
      </div>
      <label className="filter-field"><span>Сторона</span>
        <select value={filters.get('side') || ''} onChange={(e) => update('side', e.target.value)}>
          <option value="">Обе стороны</option>
          {Object.entries(sideLabels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
        </select>
      </label>
      <label className="filter-field"><span>Стадия</span>
        <select value={filters.get('phase') || ''} onChange={(e) => update('phase', e.target.value)}>
          <option value="">Весь матч</option>
          {Object.entries(phaseLabels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
        </select>
      </label>
      {hasFilters && <button type="button" className="text-button reset-filters" onClick={() => setParams({})}>Сбросить</button>}
    </div>
    <div className="atlas-layout">
      <section className="map-column" aria-labelledby="map-title">
        <div className="map-heading">
          <h2 id="map-title">Поле боя</h2>
          <div className="map-legend"><span className="legend-observer"><i/>Observer</span><span className="legend-sentry"><i/>Sentry</span></div>
        </div>
        <WardMap spots={spots || []} onOpen={(id) => navigate(spotUrl(id))} />
      </section>
      <section className="catalog-column" aria-labelledby="catalog-title">
        <div className="catalog-heading"><h2 id="catalog-title">Точки обзора</h2>{spots && <span className="count">{spots.length}</span>}</div>
        {!result ? <Loading>Загрузка точек…</Loading> : result.error ? <RequestError error={result.error} retry={retry} /> :
          spots?.length ? <SpotList spots={spots} url={spotUrl} /> :
            <div className="state-panel empty-state" role="status">
              <strong>{hasFilters ? 'Точек не найдено' : 'В атласе пока нет точек'}</strong>
              <p>{hasFilters ? 'Попробуйте другой запрос или сбросьте фильтры.' : 'Отметьте на карте первую позицию для варда.'}</p>
              {hasFilters ? <button type="button" className="button button-secondary" onClick={() => setParams({})}>Сбросить фильтры</button> :
                <Link className="button button-primary" to="/spots/new">Добавить точку</Link>}
            </div>}
      </section>
    </div>
  </>;
}
