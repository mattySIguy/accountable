import { Link, NavLink } from 'react-router-dom';

const TABS = [
  ['/', 'Dashboard'],
  ['/pipeline', 'Pipeline'],
  ['/deals', 'Deals'],
  ['/contacts', 'Contacts'],
  ['/organizations', 'Organizations'],
] as const;

export default function TopBar() {
  return (
    <header className="top">
      <Link to="/" className="logo">
        <i />
        Accountable
      </Link>
      <nav className="tabs">
        {TABS.map(([to, label]) => (
          <NavLink key={to} to={to} end={to === '/'}>
            {label}
          </NavLink>
        ))}
      </nav>
    </header>
  );
}
