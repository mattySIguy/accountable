import { NavLink } from 'react-router-dom';

const TABS = [
  ['/', 'Dashboard'],
  ['/pipeline', 'Pipeline'],
  ['/deals', 'Deals'],
  ['/contacts', 'Contacts'],
  ['/organizations', 'Organizations'],
] as const;

export default function TopBar() {
  return (
    <header>
      <strong>Accountable</strong>
      <nav>
        {TABS.map(([to, label]) => (
          <NavLink key={to} to={to} end={to === '/'}>
            {label}
          </NavLink>
        ))}
      </nav>
    </header>
  );
}
