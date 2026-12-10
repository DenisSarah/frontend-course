import { Link } from 'react-router-dom';

export default function NotFound() {
  return <section className="state-panel not-found"><h1>Страница не найдена</h1><p>По этому адресу в атласе ничего нет.</p><Link className="button button-primary" to="/">Открыть карту</Link></section>;
}
