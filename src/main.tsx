// First: start listening for the browser's install offer before anything else loads.
import { leaveLineBrowser } from './lib/install';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './App';
import { applyTheme, loadTheme } from './lib/theme';
import './styles.css';

applyTheme(loadTheme());

// LINE's built-in browser cannot install apps; hop to the phone's real browser.
if (!leaveLineBrowser()) {
  createRoot(document.getElementById('root')!).render(
    <StrictMode>
      <App />
    </StrictMode>,
  );
}
