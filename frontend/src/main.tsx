import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './app/App';
import './styles/tokens.css';
import './styles/global.css';
import './styles/theme.css';
import './styles/theme-enhancements.css';

const root = document.getElementById('root');
if (!root) throw new Error('No se encontró el contenedor de EcoInvest.');

createRoot(root).render(<StrictMode><App /></StrictMode>);
