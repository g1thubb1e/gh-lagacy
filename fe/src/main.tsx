import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import './index.css';
import { preloadFont } from 'troika-three-text';
import { R3F_FONTS } from './constants/font';

const STAR_LABEL_CHARS =
  'abcdefghijklmnopqrstuvwxyz' + 'ABCDEFGHIJKLMNOPQRSTUVWXYZ' + '0123456789' + ' -_.:/' + 'STARNAME'; // LABEL_PREFIX용 (중복 글자는 자동 제거됨)

preloadFont(
  {
    font: R3F_FONTS.pixelKrSmall,
    characters: STAR_LABEL_CHARS,
  },
  () => {},
);

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
