import { useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import { phaseLabels, sideLabels, spotSchema, wardLabels } from '../../shared/model';
import type { Spot, SpotInput } from '../../shared/model';
import { ApiError, useMutation, useResource } from '../api';
import { BackLink, Loading, RequestError, useNotice } from '../ui';
import WardMap from '../WardMap';

type Draft = Omit<SpotInput, 'x' | 'y'> & { x: string; y: string };
type Errors = Partial<Record<keyof Draft, string>>;
const blank: Draft = { title: '', side: 'radiant', ward: 'observer', phase: 'lane', note: '', x: '', y: '' };

function initialDraft(spot?: Spot): Draft {
  if (!spot) return blank;
  const { title, side, ward, phase, note, x, y } = spot;
  return { title, side, ward, phase, note, x: String(x), y: String(y) };
}

function SpotForm({ spot }: { spot?: Spot }) {
  const [draft, setDraft] = useState(() => initialDraft(spot));
  const [errors, setErrors] = useState<Errors>({});
  const [message, setMessage] = useState('');
  const { run, pending } = useMutation();
  const notify = useNotice();
  const { search } = useLocation();
  const navigate = useNavigate();
  const detailPath = spot ? '/spots/' + encodeURIComponent(spot.id) : '/';
  const cancelUrl = detailPath + search;
  const title = spot ? 'Редактирование точки' : 'Новая точка';
  useEffect(() => { document.title = title + ' — Атлас обзора'; }, [title]);

  function change<K extends keyof Draft>(key: K, value: Draft[K]) {
    setDraft((previous) => ({ ...previous, [key]: value }));
    setErrors((previous) => ({ ...previous, [key]: undefined }));
    setMessage('');
  }

  function pick(x: number, y: number) {
    setDraft((previous) => ({ ...previous, x: String(x), y: String(y) }));
    setErrors((previous) => ({ ...previous, x: undefined, y: undefined }));
    setMessage('');
  }

  async function save(event: FormEvent) {
    event.preventDefault();
    if (pending) return;
    const checked = spotSchema.safeParse({ ...draft, x: draft.x === '' ? undefined : Number(draft.x), y: draft.y === '' ? undefined : Number(draft.y) });
    if (!checked.success) {
      const next: Errors = {};
      for (const issue of checked.error.issues) next[issue.path[0] as keyof Draft] ??= issue.message;
      setErrors(next);
      document.getElementById('field-' + Object.keys(next)[0])?.focus();
      return;
    }
    setMessage('');
    setErrors({});
    try {
      const saved = await run<Spot>(spot ? detailPath : '/spots', spot ? 'PUT' : 'POST', checked.data);
      if (saved) {
        notify(spot ? 'Изменения сохранены.' : 'Точка добавлена в атлас.');
        navigate('/spots/' + encodeURIComponent(saved.data.id) + search, { replace: true });
      }
    } catch (error) {
      if (error instanceof ApiError) setErrors(error.fields);
      setMessage((error as Error).message);
    }
  }

  function field(key: keyof Draft) {
    return { id: 'field-' + key, 'aria-labelledby': 'label-' + key, 'aria-invalid': !!errors[key], 'aria-describedby': errors[key] ? 'error-' + key : undefined };
  }
  function errorFor(key: keyof Draft) {
    return errors[key] && <small className="field-error" id={'error-' + key}>{errors[key]}</small>;
  }
  const x = Number(draft.x);
  const y = Number(draft.y);
  const selected = x >= 1 && x <= 99 && y >= 1 && y <= 99 ? { x, y } : undefined;

  return <>
    <BackLink to={cancelUrl}>{spot ? 'К точке' : 'К карте'}</BackLink>
    <div className="page-heading"><h1>{title}</h1></div>
    <form noValidate onSubmit={save} className="spot-form">
      <fieldset className="edit-layout" disabled={pending} aria-label="Данные точки">
        <section className="form-fields" aria-labelledby="spot-heading">
          <h2 id="spot-heading">Описание точки</h2>
          <label className="field"><span id="label-title">Название</span>
            <input {...field('title')} value={draft.title} onChange={(e) => change('title', e.target.value)} placeholder="Например, вход в лес у реки" required />
            {errorFor('title')}
          </label>
          <div className="field-row">
            <label className="field"><span id="label-ward">Тип варда</span>
              <select {...field('ward')} value={draft.ward} onChange={(e) => change('ward', e.target.value as Draft['ward'])}>
                {Object.entries(wardLabels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
              </select>{errorFor('ward')}
            </label>
            <label className="field"><span id="label-side">Сторона</span>
              <select {...field('side')} value={draft.side} onChange={(e) => change('side', e.target.value as Draft['side'])}>
                {Object.entries(sideLabels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
              </select>{errorFor('side')}
            </label>
          </div>
          <label className="field"><span id="label-phase">Стадия игры</span>
            <select {...field('phase')} value={draft.phase} onChange={(e) => change('phase', e.target.value as Draft['phase'])}>
              {Object.entries(phaseLabels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
            </select>{errorFor('phase')}
          </label>
          <label className="field"><span id="label-note">Как использовать</span>
            <textarea {...field('note')} rows={5} value={draft.note} onChange={(e) => change('note', e.target.value)} placeholder="Какой проход видно с этой позиции? Когда стоит поставить вард?" required />
            {errorFor('note')}
          </label>
        </section>
        <section className="location-panel" aria-labelledby="location-heading">
          <h2 id="location-heading">Положение на карте</h2>
          <p>Нажмите на карту или введите координаты от 1 до 99.</p>
          <WardMap selected={selected} onPick={pick} />
          <div className="field-row coordinates">
            {(['x', 'y'] as const).map((key) => <label key={key} className="field">
              <span id={'label-' + key}>Координата {key.toUpperCase()}</span>
              <input {...field(key)} type="number" min="1" max="99" step="any" placeholder="1–99" value={draft[key]} onChange={(e) => change(key, e.target.value)} required />
              {errorFor(key)}
            </label>)}
          </div>
        </section>
      </fieldset>
      {message && <p className="field-error form-error" role="alert">{message}</p>}
      <div className="form-actions">
        <button className="button button-primary" type="submit" disabled={pending}>{pending ? 'Сохранение…' : spot ? 'Сохранить изменения' : 'Сохранить точку'}</button>
        {pending ? <button type="button" className="button button-secondary" disabled>Отмена</button> : <Link className="button button-secondary" to={cancelUrl}>Отмена</Link>}
      </div>
    </form>
  </>;
}

function EditSavedSpot({ id }: { id: string }) {
  const { search } = useLocation();
  const { result, retry } = useResource<Spot>('/spots/' + encodeURIComponent(id));
  if (result?.data) return <SpotForm key={id} spot={result.data} />;
  return <><BackLink to={'/' + search}>К карте</BackLink>{result?.error ? <RequestError error={result.error} retry={retry} /> : <Loading />}</>;
}

export default function SpotEditor() {
  const { id } = useParams();
  return id ? <EditSavedSpot id={id} /> : <SpotForm />;
}
