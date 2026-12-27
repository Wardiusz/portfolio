import React, { useEffect } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.jsx';
import './styles.css';
import { watchTheme } from '../../src/portfolioTheme.js';

watchTheme(window, document.documentElement);

function BlogRoot() {
  useEffect(() => { window.dispatchEvent(new Event('portfolio:ready')); }, []);
  return <App />;
}

createRoot(document.getElementById('root')).render(<BlogRoot />);
