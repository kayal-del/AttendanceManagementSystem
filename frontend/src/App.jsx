
import { useEffect, useState } from 'react';
import {
  BookOpen,
  Eye,
  EyeOff,
  GraduationCap,
  LockKeyhole,
  Mail,
  Phone,
  ShieldCheck,
  UserRound,
} from 'lucide-react';

import { api } from './api';
import Admin from './Admin.jsx';
import Teacher from './Teacher.jsx';
import Student from './Student.jsx';
import StudentPortal from './StudentPortal.jsx';

import AppLayout from './components/layout/AppLayout.jsx';
import { navigation, roleTitles } from './components/layout/navigation.js';

const departments = [
  'Computer Science',
  'Information Technology',
  'Electronics & Communication',
  'Electrical',
  'Mechanical',
  'Chemical',
  'Civil',
  'Data Science',
  'Internet of Things',
  'Cyber Security',
  'AI & ML',
  'Biotechnology',
  'Aerospace',
  'Robotics',
];

const initialForm = {
  firstName: '',
  lastName: '',
  email: '',
  phone: '',
  password: '',
  confirmPassword: '',
  department: '',
  semester: '',
};

function Field({
  label,
  icon: Icon,
  children,
}) {
  return (
    <label className="block min-w-0">
      <span className="mb-1.5 block text-xs font-semibold text-slate-600">
        {label}
        <span className="ml-1 text-rose-500">*</span>
      </span>

      <span className="flex h-11 items-center gap-3 rounded-xl border border-slate-200 bg-white px-3 transition focus-within:border-blue-400 focus-within:ring-4 focus-within:ring-blue-500/10">
        {Icon && (
          <Icon
            size={17}
            className="shrink-0 text-slate-400"
          />
        )}

        {children}
      </span>
    </label>
  );
}

function Login({ onLogin }) {
  const [mode, setMode] = useState('login');
  const [role, setRole] = useState('STUDENT');

  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');

  const [form, setForm] = useState(initialForm);

  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const [busy, setBusy] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);

  const update = (key) => (event) => {
    setForm((current) => ({
      ...current,
      [key]: event.target.value,
    }));
  };

  const passwordChecks = [
    form.password.length >= 6,
    /[A-Z]/.test(form.password),
    /[a-z]/.test(form.password),
    /[0-9]/.test(form.password),
    /[^A-Za-z0-9]/.test(form.password),
  ];

  const passwordStrength = passwordChecks.filter(Boolean).length;

  const strengthLabels = [
    'Very weak',
    'Weak',
    'Fair',
    'Fair',
    'Good',
    'Strong',
  ];

const handleLogin = async (event) => {
  event.preventDefault();

  setError('');
  setNotice('');
  setBusy(true);

  try {
    const response = await api('/auth/login', {
      method: 'POST',
      body: {
        username: username.trim(),
        password,
      },
    });

    // Backend sets the HttpOnly cookie.
    // JWT is not returned to or stored by frontend.
    if (!response?.role || !response?.username) {
      throw new Error('Invalid login response from server.');
    }

    onLogin(response);
  } catch (err) {
    setError(err.message || 'Unable to sign in. Please try again.');
  } finally {
    setBusy(false);
  }
};

  const handleSignup = async (event) => {
    event.preventDefault();

    setError('');
    setNotice('');

    const firstName = form.firstName.trim();
    const lastName = form.lastName.trim();
    const email = form.email.trim();

    const namePattern = /^[\p{L}][\p{L}\p{M} '\u2019-]*$/u;

    if (!namePattern.test(firstName) || !namePattern.test(lastName)) {
      setError(
        'Names must start with a letter and contain only letters, spaces, apostrophes, or hyphens.'
      );
      return;
    }

    if (!/^[^\s@]+@gmail\.com$/i.test(email)) {
      setError('Please enter a valid Gmail address.');
      return;
    }

    if (!/^[6-9]\d{9}$/.test(form.phone)) {
      setError(
        'Phone number must be 10 digits and start with 6, 7, 8, or 9.'
      );
      return;
    }

    if (!passwordChecks.every(Boolean)) {
      setError(
        'Password must contain at least 6 characters, uppercase, lowercase, a number, and a symbol.'
      );
      return;
    }

    if (form.password !== form.confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    if (!form.department) {
      setError('Please select your department.');
      return;
    }

    if (role === 'STUDENT' && !form.semester) {
      setError('Please select your semester.');
      return;
    }

    setBusy(true);

    try {
      const response = await api('/auth/signup', {
        method: 'POST',
        body: {
          ...form,
          firstName,
          lastName,
          email,
          role,
          semester: form.semester
            ? Number(form.semester)
            : null,
        },
      });

      setUsername(response.username || email);
      setPassword('');
      setForm(initialForm);
      setMode('login');

      setNotice(
        'Registration submitted successfully. Your account is pending admin approval. You can log in after approval.'
      );
    } catch (err) {
      setError(err.message || 'Unable to create your account.');
    } finally {
      setBusy(false);
    }
  };

  const switchMode = (nextMode) => {
    setMode(nextMode);
    setError('');
    setNotice('');
  };

  return (
    <main className="flex min-h-screen bg-slate-50">

      {/* Left branding section */}
      <aside className="relative hidden w-[42%] flex-col justify-between overflow-hidden bg-[#101d2c] p-10 text-white lg:flex xl:p-14">

        <div className="absolute -right-24 -top-24 h-80 w-80 rounded-full bg-blue-500/10 blur-3xl" />

        <div className="absolute -bottom-28 -left-20 h-80 w-80 rounded-full bg-teal-400/10 blur-3xl" />

        <div className="relative z-10 flex items-center gap-3">
          <span className="grid h-12 w-12 place-items-center rounded-xl bg-blue-600 shadow-lg shadow-blue-950/30">
            <GraduationCap size={27} />
          </span>

          <div>
            <h1 className="text-2xl font-extrabold tracking-wide">
              Campus<span className="text-teal-300">Track</span>
            </h1>

            <p className="mt-0.5 text-xs text-slate-400">
              College Attendance Management
            </p>
          </div>
        </div>

        <div className="relative z-10 max-w-lg">
          <span className="mb-5 inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-3 py-1.5 text-xs font-medium text-teal-200">
            <ShieldCheck size={14} />
            Secure campus platform
          </span>

          <h2 className="text-4xl font-extrabold leading-tight tracking-tight xl:text-5xl">
            Every class.
            <br />
            Every milestone.
          </h2>

          <p className="mt-5 max-w-md text-sm leading-7 text-slate-300 xl:text-base">
            A clearer way to stay connected to your campus day.
            Manage attendance, classes and academic progress
            in one place.
          </p>
        </div>

        <div className="relative z-10 flex items-center gap-3 border-t border-white/10 pt-6 text-sm text-slate-400">
          <ShieldCheck size={18} className="text-teal-300" />
          Secure access for your campus community
        </div>
      </aside>

      {/* Login and signup section */}
      <section className="flex min-h-screen flex-1 items-center justify-center px-4 py-8 sm:px-8">

        <div className="w-full max-w-xl">

          {/* Mobile brand */}
          <div className="mb-8 flex items-center justify-center gap-3 lg:hidden">
            <span className="grid h-11 w-11 place-items-center rounded-xl bg-blue-600 text-white">
              <GraduationCap size={25} />
            </span>

            <div>
              <h1 className="text-xl font-extrabold text-slate-900">
                Campus<span className="text-blue-600">Track</span>
              </h1>

              <p className="text-xs text-slate-500">
                College Attendance Management
              </p>
            </div>
          </div>

          <form
            onSubmit={mode === 'login' ? handleLogin : handleSignup}
            className="rounded-3xl border border-slate-200 bg-white p-5 shadow-xl shadow-slate-200/60 sm:p-8"
          >

            {/* Form heading */}
            <div className="mb-6">
              <h2 className="text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
                {mode === 'login'
                  ? 'Welcome back'
                  : 'Join your campus'}
              </h2>

              <p className="mt-2 text-sm text-slate-500">
                {mode === 'login'
                  ? 'Sign in to continue to your workspace.'
                  : 'Create your account to get started.'}
              </p>
            </div>

            {/* Login / Signup tabs */}
            <div className="mb-6 grid grid-cols-2 rounded-xl bg-slate-100 p-1">
              <button
                type="button"
                onClick={() => switchMode('login')}
                className={`rounded-lg px-3 py-2.5 text-sm font-semibold transition ${
                  mode === 'login'
                    ? 'bg-white text-blue-700 shadow-sm'
                    : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                Sign in
              </button>

              <button
                type="button"
                onClick={() => switchMode('signup')}
                className={`rounded-lg px-3 py-2.5 text-sm font-semibold transition ${
                  mode === 'signup'
                    ? 'bg-white text-blue-700 shadow-sm'
                    : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                Create account
              </button>
            </div>

            {/* Signup role selection */}
            {mode === 'signup' && (
              <div className="mb-5 grid grid-cols-2 gap-3">
                {['STUDENT', 'TEACHER'].map((item) => (
                  <button
                    key={item}
                    type="button"
                    aria-pressed={role === item}
                    onClick={() => setRole(item)}
                    className={`rounded-xl border px-4 py-3 text-sm font-semibold transition ${
                      role === item
                        ? 'border-blue-500 bg-blue-50 text-blue-700'
                        : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    {item === 'STUDENT' ? 'Student' : 'Teacher'}
                  </button>
                ))}
              </div>
            )}

            {/* Login form */}
            {mode === 'login' ? (
              <div className="space-y-4">

                <Field label="Email or username" icon={UserRound}>
                  <input
                    type="text"
                    autoComplete="username"
                    placeholder="Enter your email or username"
                    value={username}
                    onChange={(event) =>
                      setUsername(event.target.value)
                    }
                    className="min-w-0 flex-1 bg-transparent text-sm text-slate-800 outline-none placeholder:text-slate-400"
                    required
                  />
                </Field>

                <Field label="Password" icon={LockKeyhole}>
                  <input
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="current-password"
                    placeholder="Enter your password"
                    value={password}
                    onChange={(event) =>
                      setPassword(event.target.value)
                    }
                    className="min-w-0 flex-1 bg-transparent text-sm text-slate-800 outline-none placeholder:text-slate-400"
                    required
                  />

                  <button
                    type="button"
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    onClick={() =>
                      setShowPassword((value) => !value)
                    }
                    className="shrink-0 text-slate-400 hover:text-blue-600"
                  >
                    {showPassword
                      ? <EyeOff size={18} />
                      : <Eye size={18} />}
                  </button>
                </Field>

              </div>
            ) : (

              /* Signup form */
              <div className="space-y-4">

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">

                  <Field label="First name" icon={UserRound}>
                    <input
                      type="text"
                      placeholder="First name"
                      value={form.firstName}
                      onChange={update('firstName')}
                      className="min-w-0 flex-1 bg-transparent text-sm outline-none"
                      required
                    />
                  </Field>

                  <Field label="Last name" icon={UserRound}>
                    <input
                      type="text"
                      placeholder="Last name"
                      value={form.lastName}
                      onChange={update('lastName')}
                      className="min-w-0 flex-1 bg-transparent text-sm outline-none"
                      required
                    />
                  </Field>

                </div>

                <Field label="Gmail address" icon={Mail}>
                  <input
                    type="email"
                    placeholder="name@gmail.com"
                    value={form.email}
                    onChange={update('email')}
                    className="min-w-0 flex-1 bg-transparent text-sm outline-none"
                    required
                  />
                </Field>

                <Field label="Phone number" icon={Phone}>
                  <input
                    type="tel"
                    inputMode="numeric"
                    maxLength={10}
                    placeholder="10-digit mobile number"
                    value={form.phone}
                    onChange={(event) =>
                      setForm((current) => ({
                        ...current,
                        phone: event.target.value
                          .replace(/\D/g, '')
                          .slice(0, 10),
                      }))
                    }
                    className="min-w-0 flex-1 bg-transparent text-sm outline-none"
                    required
                  />
                </Field>

                <Field label="Department" icon={BookOpen}>
                  <select
                    value={form.department}
                    onChange={update('department')}
                    className="min-w-0 flex-1 bg-transparent text-sm text-slate-700 outline-none"
                    required
                  >
                    <option value="">Select department / branch</option>

                    {departments.map((department) => (
                      <option key={department} value={department}>
                        {department}
                      </option>
                    ))}
                  </select>
                </Field>

                {role === 'STUDENT' && (
                  <Field label="Semester" icon={GraduationCap}>
                    <select
                      value={form.semester}
                      onChange={update('semester')}
                      className="min-w-0 flex-1 bg-transparent text-sm text-slate-700 outline-none"
                      required
                    >
                      <option value="">Select semester</option>

                      {Array.from({ length: 8 }, (_, index) => (
                        <option
                          key={index + 1}
                          value={index + 1}
                        >
                          {index + 1}
                          {['st', 'nd', 'rd'][index] || 'th'} semester
                        </option>
                      ))}
                    </select>
                  </Field>
                )}

                <Field label="Password" icon={LockKeyhole}>
                  <input
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="new-password"
                    minLength={6}
                    placeholder="Create a strong password"
                    value={form.password}
                    onChange={update('password')}
                    className="min-w-0 flex-1 bg-transparent text-sm outline-none"
                    required
                  />

                  <button
                    type="button"
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    onClick={() =>
                      setShowPassword((value) => !value)
                    }
                    className="shrink-0 text-slate-400 hover:text-blue-600"
                  >
                    {showPassword
                      ? <EyeOff size={18} />
                      : <Eye size={18} />}
                  </button>
                </Field>

                {/* Password strength */}
                <div className="space-y-2">
                  <div className="flex h-1.5 gap-1 overflow-hidden rounded-full bg-slate-100">
                    {passwordChecks.map((passed, index) => (
                      <span
                        key={index}
                        className={`flex-1 rounded-full transition ${
                          passed ? 'bg-emerald-500' : 'bg-slate-200'
                        }`}
                      />
                    ))}
                  </div>

                  <div className="flex flex-wrap justify-between gap-2 text-[11px]">
                    <span className="text-slate-500">
                      Password strength
                    </span>

                    <span className="font-semibold text-slate-700">
                      {strengthLabels[passwordStrength]}
                    </span>
                  </div>

                  <p className="text-[11px] leading-5 text-slate-400">
                    At least 6 characters, uppercase, lowercase,
                    number and symbol.
                  </p>
                </div>

                <Field label="Confirm password" icon={LockKeyhole}>
                  <input
                    type={showConfirm ? 'text' : 'password'}
                    autoComplete="new-password"
                    minLength={6}
                    placeholder="Enter password again"
                    value={form.confirmPassword}
                    onChange={update('confirmPassword')}
                    className="min-w-0 flex-1 bg-transparent text-sm outline-none"
                    required
                  />

                  <button
                    type="button"
                    aria-label={showConfirm ? 'Hide confirm password' : 'Show confirm password'}
                    onClick={() =>
                      setShowConfirm((value) => !value)
                    }
                    className="shrink-0 text-slate-400 hover:text-blue-600"
                  >
                    {showConfirm
                      ? <EyeOff size={18} />
                      : <Eye size={18} />}
                  </button>
                </Field>

              </div>
            )}

            {/* Error and success messages */}
            {error && (
              <div
                role="alert"
                className="mt-5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700"
              >
                {error}
              </div>
            )}

            {notice && (
              <div
                role="status"
                className="mt-5 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm leading-6 text-emerald-700"
              >
                {notice}
              </div>
            )}

            {/* Submit */}
            <button
              type="submit"
              disabled={busy}
              className="mt-6 flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 text-sm font-bold text-white shadow-lg shadow-blue-600/20 transition hover:bg-blue-700 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-blue-500/20 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {busy
                ? 'Please wait...'
                : mode === 'login'
                  ? 'Sign in'
                  : `Create ${role.toLowerCase()} account`}
            </button>

            <p className="mt-5 text-center text-xs text-slate-400">
              Secure access for your campus community
            </p>

          </form>

        </div>
      </section>
    </main>
  );
}

export default function App() {
  const [user, setUser] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);

  // Restore authentication using the HttpOnly cookie.
  useEffect(() => {
    let mounted = true;

    const restoreSession = async () => {
      try {
        const response = await api('/auth/me');

        if (mounted) {
          setUser(response);
        }
      } catch {
        if (mounted) {
          setUser(null);
        }
      } finally {
        if (mounted) {
          setAuthLoading(false);
        }
      }
    };

    restoreSession();

    return () => {
      mounted = false;
    };
  }, []);

  // Handle expired or invalid authentication.
  useEffect(() => {
    const handleExpired = () => {
      setUser(null);
    };

    window.addEventListener('auth:expired', handleExpired);

    return () => {
      window.removeEventListener('auth:expired', handleExpired);
    };
  }, []);

  // Keep open tabs synced when another tab switches accounts or logs out.
  useEffect(() => {
    if (!user) return;
    let active = true;

    const syncSession = async () => {
      try {
        const current = await api('/auth/me');
        if (!active) return;
        if (current?.username !== user.username || current?.role !== user.role) {
          window.location.hash = '';
          setUser(current);
        }
      } catch {
        if (active) {
          setUser(null);
          window.location.hash = '';
        }
      }
    };

    window.addEventListener('focus', syncSession);
    return () => {
      active = false;
      window.removeEventListener('focus', syncSession);
    };
  }, [user]);

  // Logout through backend.
  const logout = async () => {
    try {
      await api('/auth/logout', {
        method: 'POST',
      });
    } catch (error) {
      console.error('Logout request failed:', error);
    } finally {
      setUser(null);
      window.location.hash = '';
    }
  };

  // Avoid showing login page before checking the cookie.
  if (authLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50">
        <div className="text-center">
          <div className="mx-auto h-9 w-9 animate-spin rounded-full border-4 border-blue-100 border-t-blue-600" />
          <p className="mt-3 text-sm font-medium text-slate-500">
            Restoring your session...
          </p>
        </div>
      </div>
    );
  }

  if (!user) {
    return <Login onLogin={setUser} />;
  }

  return (
    <AppLayout user={user} onLogout={logout}>
      {({ active, navigate }) => {
        const item = navigation[user.role]?.find(
          ([id]) => id === active
        );

        const title = item?.[1] || 'Dashboard';

        const adminSections = {
          dashboard: 'dashboard',
          students: 'students',
          teachers: 'teachers',
          departments: 'departments',
          courses: 'courses',
          subjects: 'subjects',
          classes: 'classes',
          'teacher-assignments': 'assignments',
          schedule: 'schedule',
          'attendance-records': 'attendance-records',
          reports: 'reports',
          settings: 'settings',
        };

        const studentViews = {
          dashboard: 'dashboard',
          'my-attendance': 'attendance',
          'subject-wise': 'subject-wise',
          'attendance-history': 'history',
          'my-schedule': 'schedule',
          reports: 'reports',
          profile: 'profile',
        };

        const teacherViews = [
          'dashboard',
          'mark-attendance',
          'my-classes',
          'my-schedule',
          'attendance-records',
          'students',
          'reports',
          'profile',
        ];

        const supported =
          user.role === 'ADMIN'
            ? Object.hasOwn(adminSections, active)
            : user.role === 'TEACHER'
              ? teacherViews.includes(active)
              : Object.hasOwn(studentViews, active);

        const firstName = (
          user.fullName ||
          user.username ||
          ''
        ).trim().split(/\s+/)[0];

        return (
          <>
            {/* Page heading */}
            {user.role !== 'TEACHER' && (
              <div className="mb-6">
                <p className="mb-1 text-xs font-bold uppercase tracking-wider text-blue-600">
                  {roleTitles[user.role]} workspace
                </p>

                <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
                  {active === 'dashboard'
                    ? `Good ${
                        new Date().getHours() < 12
                          ? 'morning'
                          : new Date().getHours() < 17
                            ? 'afternoon'
                            : 'evening'
                      }, ${firstName}! 👋`
                    : title}
                </h1>

                <p className="mt-1 text-sm text-slate-500">
                  {user.role === 'ADMIN'
                    ? 'Manage your campus, track attendance, and monitor activity.'
                    : 'Your attendance progress and academic activity.'}
                </p>
              </div>
            )}

            {/* Admin module */}
            {supported && user.role === 'ADMIN' && (
              <Admin
                section={adminSections[active]}
                onNavigate={navigate}
                user={user}
                onUserUpdate={setUser}
              />
            )}

            {/* Teacher module */}
            {supported && user.role === 'TEACHER' && (
              <Teacher
                view={active}
                user={user}
                onUserUpdate={setUser}
                onNavigate={navigate}
              />
            )}

            {/* Student module */}
            {supported && user.role === 'STUDENT' && (
              active === 'dashboard' ? (
                <Student
                  view="dashboard"
                  onNavigate={navigate}
                />
              ) : (
                <StudentPortal
                  view={studentViews[active]}
                  user={user}
                  onUserUpdate={setUser}
                />
              )
            )}

            {/* Unsupported page */}
            {!supported && (
              <section className="rounded-2xl border border-dashed border-slate-300 bg-white px-5 py-12 text-center">
                <span className="mx-auto mb-4 grid h-12 w-12 place-items-center rounded-xl bg-blue-50 text-blue-600">
                  <BookOpen size={23} />
                </span>

                <h2 className="text-lg font-bold text-slate-800">
                  {title}
                </h2>

                <p className="mt-2 text-sm text-slate-500">
                  This section has no page in the current frontend yet.
                </p>
              </section>
            )}
          </>
        );
      }}
    </AppLayout>
  );
}