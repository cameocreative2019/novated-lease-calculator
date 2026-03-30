import { useEffect } from 'react';
import { BrowserRouter, Routes, Route, useLocation } from 'react-router-dom';
import CalculatorPage from './pages/Calculator';
import AssumptionsPage from './pages/Assumptions';
import CalculationsPage from './pages/Calculations';
import { useCalculatorStore } from './state/store';
import { decodeStateFromUrl } from './state/url-manager';

const UrlLoader = () => {
  const { hash } = useLocation();
  const loadState = useCalculatorStore((s) => s.loadState);

  useEffect(() => {
    if (hash) {
      const decoded = decodeStateFromUrl(hash);
      if (decoded) {
        loadState(decoded);
        window.history.replaceState(null, '', ' '); // Clean URL
      }
    }
  }, [hash, loadState]);

  return null;
};

function App() {
  return (
    <BrowserRouter basename="/novatedleasecalculator">
      <UrlLoader />
      <Routes>
        <Route path="/" element={<CalculatorPage />} />
        <Route path="/assumptions" element={<AssumptionsPage />} />
        <Route path="/calculations" element={<CalculationsPage />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;