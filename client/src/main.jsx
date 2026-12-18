import React from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import './styles.css';
createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <a className="skip-link" href="#main-content">
      Skip to content
    </a>
    <App />
  </React.StrictMode>,
);
