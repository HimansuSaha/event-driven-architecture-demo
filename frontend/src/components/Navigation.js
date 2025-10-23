import React from 'react';
import { useNavigate, useLocation } from 'react-router-dom';

function Navigation() {
  const navigate = useNavigate();
  const location = useLocation();

  const pages = [
    { path: '/dashboard', label: 'Dashboard' },
    { path: '/orders', label: 'Orders' },
    { path: '/inventory', label: 'Inventory' },
    { path: '/notifications', label: 'Notifications' },
  ];

  return (
    <nav className="nav">
      {pages.map(page => (
        <button
          key={page.path}
          className={location.pathname === page.path ? 'active' : ''}
          onClick={() => navigate(page.path)}
        >
          {page.label}
        </button>
      ))}
    </nav>
  );
}

export default Navigation;
