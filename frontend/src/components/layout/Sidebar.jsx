
import { GraduationCap, LogOut, ChevronRight } from 'lucide-react';
import { navigation, roleTitles } from './navigation.js';

function initials(user) {
  return (user?.fullName || user?.username || '?')
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0])
    .join('')
    .toUpperCase();
}

export default function Sidebar({
  user,
  active,
  onNavigate,
  onLogout,
  collapsed,
  drawerOpen,
  onClose,
}) {
  const role = user?.role;

  const brandSubtitle =
    role === 'ADMIN'
      ? 'Admin Portal'
      : role === 'TEACHER'
        ? 'Teacher Portal'
        : 'Student Portal';

  const items = navigation[role] || [];

  return (
    <>
      {drawerOpen && (
        <button
          type="button"
          className="fixed inset-0 z-40 bg-slate-950/60 backdrop-blur-sm lg:hidden"
          aria-label="Close navigation"
          onClick={onClose}
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-50 flex w-64 flex-col border-r border-slate-800/80 bg-[#101d2c] text-white shadow-2xl transition-all duration-300 ${
          collapsed ? 'lg:w-[76px]' : 'lg:w-64'
        } ${
          drawerOpen
            ? 'translate-x-0'
            : '-translate-x-full lg:translate-x-0'
        }`}
      >
        {/* Brand */}
        <div className="flex h-[76px] shrink-0 items-center gap-3 border-b border-white/[0.08] px-5">
          <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-blue-500 to-blue-700 text-white shadow-lg shadow-blue-950/40">
            <GraduationCap size={25} strokeWidth={2.2} />
          </span>

          <div className={`${collapsed ? 'lg:hidden' : ''} min-w-0`}>
            <h1 className="text-[17px] font-extrabold tracking-wide">
              EduTrack
            </h1>
            <p className="mt-0.5 text-[11px] font-medium text-slate-400">
              {brandSubtitle}
            </p>
          </div>
        </div>

        {/* Navigation */}
        <nav
          className="flex-1 space-y-1 overflow-y-auto px-3 py-6"
          aria-label={`${brandSubtitle} navigation`}
        >
          <p
            className={`mb-4 px-3 text-[10px] font-bold uppercase tracking-[0.18em] text-slate-500 ${
              collapsed ? 'lg:hidden' : ''
            }`}
          >
            Main Menu
          </p>

          {items.map(([id, label, Icon]) => {
            const isActive = active === id;

            return (
              <button
                key={id}
                type="button"
                title={collapsed ? label : undefined}
                aria-current={isActive ? 'page' : undefined}
                onClick={() => {
                  onNavigate(id);
                  onClose?.();
                }}
                className={`group relative flex w-full items-center gap-3 rounded-xl px-3 py-[11px] text-left text-[13px] font-medium transition-all duration-200 ${
                  isActive
                    ? 'bg-blue-600 text-white shadow-lg shadow-blue-950/30'
                    : 'text-slate-400 hover:bg-white/[0.07] hover:text-white'
                }`}
              >
                {isActive && (
                  <span className="absolute bottom-2 left-0 top-2 w-[3px] rounded-r-full bg-blue-200" />
                )}

                <Icon
                  size={19}
                  strokeWidth={1.9}
                  className={`shrink-0 transition-colors ${
                    isActive
                      ? 'text-white'
                      : 'text-slate-400 group-hover:text-blue-300'
                  }`}
                />

                <span className={collapsed ? 'lg:hidden' : ''}>
                  {label}
                </span>

                {isActive && !collapsed && (
                  <ChevronRight
                    size={15}
                    className="ml-auto shrink-0 text-blue-100"
                  />
                )}
              </button>
            );
          })}
        </nav>

        {/* Account */}
        <div className="shrink-0 border-t border-white/[0.08] p-3">
          <div
  className={`mb-3 flex items-center gap-3 rounded-xl border border-white/[0.06] bg-white/[0.04] p-3 ${
    collapsed ? 'lg:justify-center lg:border-transparent lg:bg-transparent lg:p-1' : ''
  }`}
>
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full border border-blue-400/30 bg-gradient-to-br from-blue-500 to-indigo-600 text-sm font-bold text-white shadow-md">
              {initials(user)}
            </span>

            <div className={`${collapsed ? 'lg:hidden' : ''} min-w-0`}>
              <p className="truncate text-[13px] font-semibold text-white">
                {user?.fullName || user?.username}
              </p>
              <p className="mt-0.5 text-[11px] text-slate-400">
                {roleTitles[role] || 'User'}
              </p>
            </div>
          </div>

          <button
            type="button"
            title={collapsed ? 'Logout' : undefined}
            onClick={onLogout}
            className="group flex w-full items-center gap-3 rounded-xl px-3 py-3 text-[13px] font-semibold text-rose-300 transition-all hover:bg-rose-500/10 hover:text-rose-200"
          >
            <LogOut
              size={19}
              strokeWidth={1.9}
              className="shrink-0 transition-transform group-hover:-translate-x-0.5"
            />

            <span className={collapsed ? 'lg:hidden' : ''}>
              Logout
            </span>
          </button>
        </div>
      </aside>
    </>
  );
}
