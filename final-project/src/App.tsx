import { lazy, Suspense, useEffect, useState } from 'react';
import { Link, Route, Routes, useLocation } from 'react-router-dom';
import { Loading, NoticeContext } from './ui';

const Atlas = lazy(() => import('./pages/Atlas'));
const SpotDetail = lazy(() => import('./pages/SpotDetail'));
const SpotEditor = lazy(() => import('./pages/SpotEditor'));
const NotFound = lazy(() => import('./pages/NotFound'));

export default function App() {
  const location = useLocation();
  const [notice, setNotice] = useState('');
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [location.pathname]);
  useEffect(() => {
    if (!notice) return;
    const timer = window.setTimeout(() => setNotice(''), 6500);
    return () => window.clearTimeout(timer);
  }, [notice]);
  return (
    <div className="app-shell">
      <a className="skip-link" href="#content">К содержимому</a>
      <header className="site-header">
        <div className="header-inner">
          <Link className="brand" to="/" aria-label="Атлас обзора — главная">
            <svg className="brand-emblem" viewBox="0 0 40 40" width="39" height="39" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round"><path d="m20 2 17 18-17 18L3 20Z"/><path d="M7 20s6-7.2 13-7.2S33 20 33 20s-6 7.2-13 7.2S7 20 7 20Z"/><path d="m20 14 4 6-4 6-4-6Z" fill="currentColor"/></svg>
            <span className="brand-name">Атлас обзора</span>
            <span className="brand-game">Dota 2</span>
          </Link>
          <nav className="main-nav" aria-label="Основная навигация">
            <Link className="nav-map" to="/" aria-current={location.pathname === '/' ? 'page' : undefined}>Карта</Link>
            <Link className="button button-primary add-spot" to={'/spots/new' + location.search}><span aria-hidden="true">+</span> Добавить точку</Link>
          </nav>
        </div>
      </header>
      <NoticeContext.Provider value={setNotice}>
        <main id="content" className="main-content">
          {notice && <div className="notice" role="status"><span>{notice}</span><button type="button" className="notice-close" aria-label="Закрыть уведомление" onClick={() => setNotice('')}>×</button></div>}
          <Suspense fallback={<Loading />}>
            <Routes>
              <Route path="/" element={<Atlas />} />
              <Route path="/spots/new" element={<SpotEditor />} />
              <Route path="/spots/:id/edit" element={<SpotEditor />} />
              <Route path="/spots/:id" element={<SpotDetail />} />
              <Route path="*" element={<NotFound />} />
            </Routes>
          </Suspense>
        </main>
      </NoticeContext.Provider>
    </div>
  );
}
