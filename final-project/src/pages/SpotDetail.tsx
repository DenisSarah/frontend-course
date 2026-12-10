import { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import { phaseLabels, sideLabels, wardLabels } from '../../shared/model';
import type { Spot } from '../../shared/model';
import { useMutation, useResource } from '../api';
import { BackLink, Loading, RequestError, useNotice, WardIcon } from '../ui';
import WardMap from '../WardMap';

function SpotView({ spot }: { spot: Spot }) {
  const { search } = useLocation();
  const navigate = useNavigate();
  const notify = useNotice();
  const dialog = useRef<HTMLDialogElement>(null);
  const [error, setError] = useState('');
  const { run, pending } = useMutation();

  useEffect(() => { document.title = spot.title + ' — Атлас обзора'; }, [spot.title]);

  async function remove() {
    setError('');
    try {
      const response = await run('/spots/' + encodeURIComponent(spot.id), 'DELETE');
      if (response) {
        dialog.current?.close();
        notify('Точка удалена.');
        navigate('/' + search, { replace: true });
      }
    } catch (error) {
      setError((error as Error).message);
    }
  }

  return <>
    <div className="page-heading"><h1>{spot.title}</h1></div>
    <div className="detail-layout">
      <section className="detail-map" aria-label="Расположение точки">
        <div className="map-heading"><h2>Положение на карте</h2></div>
        <WardMap spots={[spot]} />
      </section>
      <section className="detail-panel">
        <div className={'spot-icon ward-' + spot.ward}><WardIcon ward={spot.ward} /></div>
        <dl className="spot-facts">
          <div><dt>Тип варда</dt><dd>{wardLabels[spot.ward]}</dd></div>
          <div><dt>Сторона</dt><dd>{sideLabels[spot.side]}</dd></div>
          <div><dt>Стадия</dt><dd>{phaseLabels[spot.phase]}</dd></div>
        </dl>
        <h2>Как использовать</h2>
        <p className="note">{spot.note}</p>
        <div className="actions"><Link className="button button-secondary" to={'/spots/' + encodeURIComponent(spot.id) + '/edit' + search}>Редактировать</Link>
          <button type="button" className="text-button danger-text" onClick={() => { setError(''); dialog.current?.showModal(); }}>Удалить</button></div>
      </section>
    </div>
    <dialog ref={dialog} className="confirm-dialog" aria-labelledby="delete-title" aria-describedby="delete-note" onCancel={(event) => { if (pending) event.preventDefault(); }}>
      <h2 id="delete-title">Удалить точку?</h2>
      <p id="delete-note">«{spot.title}» исчезнет из атласа. Восстановить запись нельзя.</p>
      {error && <p className="field-error" role="alert">{error}</p>}
      <div className="actions"><button autoFocus type="button" className="button button-secondary" disabled={pending} onClick={() => dialog.current?.close()}>Отмена</button>
        <button type="button" className="button button-danger" disabled={pending} onClick={remove}>{pending ? 'Удаление…' : 'Удалить точку'}</button></div>
    </dialog>
  </>;
}

export default function SpotDetail() {
  const id = useParams().id!;
  const { search } = useLocation();
  const { result, retry } = useResource<Spot>('/spots/' + encodeURIComponent(id));
  return <>
    <BackLink to={'/' + search}>К карте</BackLink>
    {!result ? <Loading /> : result.error ? <RequestError error={result.error} retry={retry} /> : <SpotView key={id} spot={result.data} />}
  </>;
}
