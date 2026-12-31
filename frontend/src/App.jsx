import { useEffect, useState } from 'react';
import Home from './Home.jsx';
import MapView from './MapView.jsx';
import Teacher from './Teacher.jsx';

// Addresses: #/  #/map/<chapter>  #/teacher  #/teacher/<chapter or new>
const read = () => window.location.hash.replace(/^#\/?/, '').split('/').map(decodeURIComponent);

export default function App() {
  const [[page, id], setRoute] = useState(read);
  useEffect(() => {
    const change = () => {
      setRoute(read());
      window.scrollTo(0, 0);
    };
    window.addEventListener('hashchange', change);
    return () => window.removeEventListener('hashchange', change);
  }, []);
  const student = page !== 'teacher';
  return (
    <>
      <header>
        <div className="in">
          <h1>Visual maps</h1>
          <p>Toppscholars Notes</p>
          <nav aria-label="Main">
            <a href="#/" aria-current={student ? 'page' : undefined}>
              Learn<small>Students</small>
            </a>
            <a href="#/teacher" aria-current={student ? undefined : 'page'}>
              Make maps<small>Teachers</small>
            </a>
          </nav>
        </div>
      </header>
      <main className="in">
        {page === 'teacher' ? <Teacher id={id} /> : page === 'map' && id ? <MapView key={id} id={id} /> : <Home />}
      </main>
    </>
  );
}
