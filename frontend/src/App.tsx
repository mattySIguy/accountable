import { Route, Routes } from 'react-router-dom';
import TopBar from './components/TopBar';
import Contacts from './pages/Contacts';
import Dashboard from './pages/Dashboard';
import Deals from './pages/Deals';
import Organizations from './pages/Organizations';
import Pipeline from './pages/Pipeline';
import { ContactPage, DealPage, OrganizationPage } from './pages/Records';

export default function App() {
  return (
    <>
      <TopBar />
      <main>
        <Routes>
          <Route path="/" element={<Dashboard />} />
          <Route path="/pipeline" element={<Pipeline />} />
          <Route path="/deals" element={<Deals />} />
          <Route path="/deals/:id" element={<DealPage />} />
          <Route path="/contacts" element={<Contacts />} />
          <Route path="/contacts/:id" element={<ContactPage />} />
          <Route path="/organizations" element={<Organizations />} />
          <Route path="/organizations/:id" element={<OrganizationPage />} />
        </Routes>
      </main>
    </>
  );
}
