
import { useEffect, useState } from 'react';
import {
  Bell,
  ChevronDown,
  LogOut,
  Menu,
  Search,
  UserRound
} from 'lucide-react';
import { roleTitles } from './navigation.js';

const searchText = {
  ADMIN: 'Search students, teachers, classes, subjects...',
  TEACHER: 'Search students, classes, subjects...',
  STUDENT: 'Search subjects, attendance, announcements...',
};

function initials(user) {
  return (user?.fullName || user?.username || '?')
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0])
    .join('')
    .toUpperCase();
}

function timeGreeting() {
  const hour = new Date().getHours();

  return hour < 12
    ? 'Good morning'
    : hour < 17
      ? 'Good afternoon'
      : 'Good evening';
}

export default function Navbar({
  user,
  onToggleSidebar,
  onLogout,
  onNavigate,
}) {
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [greeting, setGreeting] = useState(() => timeGreeting());

  useEffect(() => {
    const timer = window.setInterval(() => {
      setGreeting(timeGreeting());
    }, 60000);

    return () => window.clearInterval(timer);
  }, []);

  const closeMenus = () => {
    setNotificationsOpen(false);
    setProfileOpen(false);
  };

  const openProfile = () => {
    onNavigate?.('profile');
    closeMenus();
  };

  const logout = () => {
    closeMenus();
    onLogout?.();
  };

  return (
    <header className="sticky top-0 z-30 flex h-[76px] items-center justify-between gap-3 border-b border-slate-200/80 bg-white/95 px-4 shadow-sm backdrop-blur-xl sm:px-6 lg:px-8">

      {/* Left Section */}
      <div className="flex min-w-0 flex-1 items-center gap-3">

        <button
          type="button"
          aria-label="Toggle sidebar"
          onClick={onToggleSidebar}
          className="grid h-10 w-10 shrink-0 place-items-center rounded-xl text-slate-600 transition hover:bg-blue-50 hover:text-blue-700 active:scale-95"
        >
          <Menu size={22} />
        </button>

        {/* Search */}
        <label className="hidden h-10 w-full max-w-[420px] items-center gap-2.5 rounded-xl border border-slate-200 bg-slate-50 px-3.5 text-slate-400 transition-all focus-within:border-blue-300 focus-within:bg-white focus-within:ring-4 focus-within:ring-blue-50 sm:flex">
          <Search size={18} className="shrink-0" />

          <input
            type="search"
            placeholder={searchText[user?.role] || 'Search...'}
            aria-label={searchText[user?.role] || 'Search'}
            className="min-w-0 flex-1 bg-transparent text-sm text-slate-700 outline-none placeholder:text-slate-400"
          />

          <span className="hidden rounded-md border border-slate-200 bg-white px-1.5 py-0.5 text-[10px] font-medium text-slate-400 md:block">
            Search
          </span>
        </label>
      </div>

      {/* Right Section */}
      <div className="flex shrink-0 items-center gap-2 sm:gap-3">

        {/* Notifications */}
        <div className="relative">
          <button
            type="button"
            aria-label="Notifications"
            aria-expanded={notificationsOpen}
            onClick={() => {
              setNotificationsOpen((open) => !open);
              setProfileOpen(false);
            }}
            className={`relative grid h-10 w-10 place-items-center rounded-xl transition ${
              notificationsOpen
                ? 'bg-blue-50 text-blue-700'
                : 'text-slate-600 hover:bg-slate-100 hover:text-blue-700'
            }`}
          >
            <Bell size={20} />
          </button>

          {notificationsOpen && (
            <>
              <button
                type="button"
                aria-label="Close notifications"
                className="fixed inset-0 z-40 cursor-default"
                onClick={closeMenus}
              />

              <div className="absolute right-0 top-14 z-50 w-[min(320px,calc(100vw-24px))] overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xl shadow-slate-900/10 sm:w-80">
                <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3.5">
                  <div>
                    <h3 className="text-sm font-bold text-slate-900">
                      Notifications
                    </h3>
                    <p className="mt-0.5 text-[11px] text-slate-400">
                      Your latest updates
                    </p>
                  </div>

                  <span className="rounded-full bg-blue-50 px-2 py-1 text-[10px] font-semibold text-blue-700">
                    Updates
                  </span>
                </div>

                <div className="px-4 py-8 text-center">
                  <span className="mx-auto mb-3 grid h-12 w-12 place-items-center rounded-2xl bg-slate-100 text-slate-400">
                    <Bell size={22} />
                  </span>

                  <p className="text-sm font-semibold text-slate-700">
                    No notifications yet
                  </p>

                  <p className="mt-1 text-xs text-slate-400">
                    New updates will appear here.
                  </p>
                </div>
              </div>
            </>
          )}
        </div>

        {/* Profile */}
        <div className="relative">
          <button
            type="button"
            aria-expanded={profileOpen}
            onClick={() => {
              setProfileOpen((open) => !open);
              setNotificationsOpen(false);
            }}
            className={`flex items-center gap-2 rounded-xl p-1.5 transition sm:gap-3 sm:px-2 ${
              profileOpen
                ? 'bg-blue-50'
                : 'hover:bg-slate-100'
            }`}
          >
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full border-2 border-blue-100 bg-gradient-to-br from-blue-500 to-indigo-600 text-sm font-bold text-white shadow-sm">
              {initials(user)}
            </span>

            <span className="hidden min-w-0 text-left sm:block">
              <strong className="block max-w-36 truncate text-[13px] font-bold text-slate-800">
                {user?.fullName || user?.username}
              </strong>

              <small className="mt-0.5 block text-[11px] text-slate-500">
                {greeting} · {roleTitles[user?.role] || 'User'}
              </small>
            </span>

            <ChevronDown
              size={16}
              className={`hidden text-slate-400 transition-transform sm:block ${
                profileOpen ? 'rotate-180' : ''
              }`}
            />
          </button>

          {profileOpen && (
            <>
              <button
                type="button"
                aria-label="Close profile menu"
                className="fixed inset-0 z-40 cursor-default"
                onClick={closeMenus}
              />

              <div className="absolute right-0 top-14 z-50 w-[min(250px,calc(100vw-24px))] overflow-hidden rounded-2xl border border-slate-200 bg-white p-2 shadow-xl shadow-slate-900/10">
                <div className="flex items-center gap-3 border-b border-slate-100 px-3 py-3">
                  <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-blue-600 text-sm font-bold text-white">
                    {initials(user)}
                  </span>

                  <div className="min-w-0">
                    <p className="truncate text-sm font-bold text-slate-900">
                      {user?.fullName || user?.username}
                    </p>

                    <p className="mt-0.5 text-xs text-slate-500">
                      {roleTitles[user?.role] || 'User'}
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={openProfile}
                  className="mt-2 flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-slate-700 transition hover:bg-blue-50 hover:text-blue-700"
                >
                  <UserRound size={17} />
                  My Profile
                </button>

                <div className="my-1 border-t border-slate-100" />

                <button
                  type="button"
                  onClick={logout}
                  className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-rose-600 transition hover:bg-rose-50"
                >
                  <LogOut size={17} />
                  Logout
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
