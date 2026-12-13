import { createContext, useContext } from 'react';
import { Link } from 'react-router-dom';
import type { Ward } from '../shared/model';
import type { ApiError } from './api';

export const NoticeContext = createContext<(message: string) => void>(() => {});
export function useNotice() {
  return useContext(NoticeContext);
}

export function SelectOptions({ labels }: { labels: Record<string, string> }) {
  return Object.entries(labels).map(([value, label]) => <option key={value} value={value}>{label}</option>);
}

export function WardIcon({ ward }: { ward: Ward }) {
  return (
    <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {ward === 'observer' ? <>
        <path d="M2 10s3-5.5 10-5.5S22 10 22 10s-3 5.5-10 5.5S2 10 2 10Z" />
        <circle cx="12" cy="10" r="2.8" /><path d="m8 18 4 3 4-3" />
      </> : <>
        <path d="M12 2.5 20 7v6c0 3.7-4.3 6.7-8 8.5C8.3 19.7 4 16.7 4 13V7l8-4.5Z" />
        <path d="M7.5 11.7s1.8-2.6 4.5-2.6 4.5 2.6 4.5 2.6-1.8 2.6-4.5 2.6-4.5-2.6-4.5-2.6Z" /><circle cx="12" cy="11.7" r=".8" />
      </>}
    </svg>
  );
}

export function Arrow({ back = false }: { back?: boolean }) {
  return <svg className="arrow-icon" viewBox="0 0 20 20" width="17" height="17" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true"><path d={back ? 'M16 10H4m6-6-6 6 6 6' : 'M4 10h12m-6-6 6 6-6 6'} /></svg>;
}

export function BackLink({ to, children }: { to: string; children: string }) {
  return <Link className="back-link" to={to}><Arrow back />{children}</Link>;
}

export function Loading({ children = 'Загрузка…' }: { children?: string }) {
  return <p className="state-panel loading-state" role="status">{children}</p>;
}

export function RequestError({ error, retry }: { error: ApiError; retry: () => void }) {
  return <div className="state-panel error-state" role="alert"><strong>{error.status === 404 ? 'Точка не найдена' : 'Не удалось загрузить данные'}</strong><p>{error.message}</p><button type="button" className="button button-secondary" onClick={retry}>Повторить</button></div>;
}
