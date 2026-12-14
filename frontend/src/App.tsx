import { Route, Routes } from 'react-router-dom';
import TopBar from './components/TopBar';

function Blank({ title }: { title: string }) {
  return <h1>{title}</h1>;
}

export default function App() {
  return (
    <>
      <TopBar />
      <main>
        <Routes>
          <Route path="/" element={<Blank title="Dashboard" />} />
          <Route path="/pipeline" element={<Blank title="Pipeline" />} />
          <Route path="/deals" element={<Blank title="Deals" />} />
          <Route path="/contacts" element={<Blank title="Contacts" />} />
          <Route path="/organizations" element={<Blank title="Organizations" />} />
        </Routes>
      </main>
    </>
  );
}
