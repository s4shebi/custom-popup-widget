import React from 'react';
import { createRoot } from 'react-dom/client';
import CustomPopup from './components/CustomPopup';
import './style.css';
import './styles/popup.css';

const container = document.getElementById('root');
if (container) {
  const root = createRoot(container);
  root.render(<CustomPopup />);
}
