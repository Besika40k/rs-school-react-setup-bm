import { Navigate, Route, Routes } from 'react-router';
import { RootLayout } from './layouts/RootLayout';
import { AboutPage } from './pages/AboutPage';
import { CharacterDetail } from './pages/CharacterDetail';
import { CharactersPage } from './pages/CharactersPage';
import { NotFoundPage } from './pages/NotFoundPage';

export function App() {
  return (
    <Routes>
      <Route path="/" element={<RootLayout />}>
        <Route index element={<Navigate replace to="/characters?page=1" />} />
        <Route path="characters" element={<CharactersPage />}>
          <Route path=":id" element={<CharacterDetail />} />
        </Route>
        <Route path="about" element={<AboutPage />} />
        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  );
}
