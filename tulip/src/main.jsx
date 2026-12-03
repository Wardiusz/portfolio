import { useEffect } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.jsx';
import './styles.css';
import { watchTheme } from '../../src/portfolioTheme.js';

// Shared palette before rendering the timetable
watchTheme(window, document.documentElement);

function TulipRoot() {
  useEffect(() => { window.dispatchEvent(new Event('portfolio:ready')); }, []);
  return <App />;
}

createRoot(document.getElementById('root')).render(<TulipRoot />);
