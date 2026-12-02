import { useEffect } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.jsx';
import './styles.css';

function TulipRoot() {
  useEffect(() => { window.dispatchEvent(new Event('portfolio:ready')); }, []);
  return <App />;
}

createRoot(document.getElementById('root')).render(<TulipRoot />);
