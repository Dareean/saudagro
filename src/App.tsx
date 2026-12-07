import React, { useEffect, useState } from 'react';
import { LandingPage } from './components/LandingPage';
import { RegisterPage } from './components/RegisterPage';

function normalizePath(path: string): string {
  const clean = path.replace(/\/+$/, '') || '/';
  return clean === '/daftar' ? '/daftar' : '/';
}

export function App() {
  const [pathname, setPathname] = useState<string>(() =>
    normalizePath(window.location.pathname)
  );

  useEffect(() => {
    const handlePopState = () => {
      setPathname(normalizePath(window.location.pathname));
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  const navigate = (to: string) => {
    const [pathPart, hashPart] = to.split('#');
    const targetPath = normalizePath(pathPart || '/');

    if (window.location.pathname !== targetPath) {
      window.history.pushState({}, '', to);
      setPathname(targetPath);
    }

    if (hashPart) {
      requestAnimationFrame(() => {
        const el = document.getElementById(hashPart);
        if (el) {
          el.scrollIntoView({ behavior: 'smooth' });
        }
      });
    } else {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  if (pathname === '/daftar') {
    return <RegisterPage onNavigate={navigate} />;
  }

  return <LandingPage onNavigate={navigate} />;
}

export default App;
