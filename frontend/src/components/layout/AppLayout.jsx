
import { useEffect, useState } from 'react';
import { navigation, rolePath } from './navigation.js';
import Navbar from './Navbar.jsx';
import Sidebar from './Sidebar.jsx';

function routeFromHash(role) {
  const parts = window.location.hash
    .replace(/^#\/?/, '')
    .split('/');

  const path = rolePath(role);

  if (parts[0] !== path) return 'dashboard';

  return navigation[role]?.some(
    ([id]) => id === parts[1]
  )
    ? parts[1]
    : 'dashboard';
}

export default function AppLayout({
  user,
  onLogout,
  children,
  activeOverride,
}) {
  const [active, setActive] = useState(() =>
    routeFromHash(user?.role)
  );

  const [collapsed, setCollapsed] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);

  useEffect(() => {
    const sync = () => {
      setActive(routeFromHash(user?.role));
      setDrawerOpen(false);
    };

    window.addEventListener('hashchange', sync);

    return () => {
      window.removeEventListener('hashchange', sync);
    };
  }, [user?.role]);

  useEffect(() => {
    const handleResize = () => {
      if (window.innerWidth >= 1024) {
        setDrawerOpen(false);
      }
    };

    window.addEventListener('resize', handleResize);

    return () => {
      window.removeEventListener('resize', handleResize);
    };
  }, []);

  const navigate = (id) => {
    const nextHash = `#/${rolePath(user.role)}/${id}`;

    if (window.location.hash === nextHash) {
      setActive(id);
    } else {
      window.location.hash = nextHash;
    }

    setDrawerOpen(false);
  };

  const current = activeOverride ?? active;

  const toggleSidebar = () => {
    if (window.innerWidth >= 1024) {
      setCollapsed((value) => !value);
    } else {
      setDrawerOpen((value) => !value);
    }
  };

  return (
    <div className="min-h-screen bg-[#f5f7fb]">

      {/* Sidebar */}
      <Sidebar
        user={user}
        active={current}
        onNavigate={navigate}
        onLogout={onLogout}
        collapsed={collapsed}
        drawerOpen={drawerOpen}
        onClose={() => setDrawerOpen(false)}
      />

      {/* Main Application */}
      <div
        className={`min-h-screen min-w-0 transition-[margin] duration-300 ease-in-out ${
          collapsed ? 'lg:ml-[76px]' : 'lg:ml-64'
        }`}
      >
        {/* Top Navbar */}
        <Navbar
          user={user}
          onToggleSidebar={toggleSidebar}
          onLogout={onLogout}
          onNavigate={navigate}
        />

        {/* Page Content */}
        <main className="min-h-[calc(100vh-76px)] min-w-0 px-4 py-5 sm:px-6 sm:py-6 lg:px-8 lg:py-7">
          <div className="mx-auto w-full max-w-[1600px]">
            {children({ active, navigate })}
          </div>
        </main>
      </div>
    </div>
  );
}
