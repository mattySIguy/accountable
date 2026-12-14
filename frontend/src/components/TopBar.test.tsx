import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import TopBar from './TopBar';

test('top bar shows all five tabs', () => {
  render(
    <MemoryRouter>
      <TopBar />
    </MemoryRouter>,
  );
  for (const label of ['Dashboard', 'Pipeline', 'Deals', 'Contacts', 'Organizations']) {
    expect(screen.getByRole('link', { name: label })).toBeTruthy();
  }
});
