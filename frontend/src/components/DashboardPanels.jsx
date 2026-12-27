
import { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  CalendarClock,
  ChartNoAxesCombined,
  Clock3,
  ListChecks,
} from 'lucide-react';
import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { api } from '../api';

const isoDay = (date) => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

const statusColor = (status) => {
  if (status === 'PRESENT') {
    return 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-100';
  }

  if (status === 'ABSENT') {
    return 'bg-rose-50 text-rose-700 ring-1 ring-rose-100';
  }

  return 'bg-slate-100 text-slate-600';
};

const Panel = ({
  icon: Icon,
  title,
  action,
  onAction,
  children,
  className = '',
}) => (
  <section
    className={`min-w-0 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm transition-shadow hover:shadow-md sm:p-5 ${className}`}
  >
    <div className="mb-5 flex items-center justify-between gap-3">
      <div className="flex min-w-0 items-center gap-2.5">
        <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-blue-50 text-blue-700">
          <Icon size={18} />
        </span>
        <h2 className="truncate text-sm font-bold text-slate-900">
          {title}
        </h2>
      </div>

      {action && (
        <button
          type="button"
          onClick={onAction}
          className="inline-flex shrink-0 items-center gap-1 text-xs font-semibold text-blue-700 transition hover:text-blue-900"
        >
          {action}
          <ArrowRight size={14} />
        </button>
      )}
    </div>

    {children}
  </section>
);

const EmptyMessage = ({ children }) => (
  <div className="grid min-h-32 place-items-center rounded-xl bg-slate-50 px-4 py-6 text-center">
    <p className="text-sm text-slate-500">{children}</p>
  </div>
);

const LoadingState = () => (
  <div className="grid min-h-40 place-items-center">
    <span className="loading loading-spinner loading-md text-blue-600" />
  </div>
);

const formatDate = (date) =>
  date.toLocaleDateString('en-IN', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
  });

export default function DashboardPanels({
  role,
  summary,
  history = [],
  onNavigate,
}) {
  const [serverData, setServerData] = useState(null);
  const [schedule, setSchedule] = useState([]);
  const [error, setError] = useState('');
  const [scheduleError, setScheduleError] = useState('');
  const [loading, setLoading] = useState(true);

  const [period, setPeriod] = useState('monthly');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [dateError, setDateError] = useState('');

  useEffect(() => {
    let alive = true;

    const dashboardPath =
      role === 'ADMIN'
        ? '/admin/attendance-dashboard'
        : role === 'TEACHER'
          ? '/teacher/dashboard'
          : null;

    const schedulePath =
      role === 'ADMIN'
        ? '/admin/schedule'
        : role === 'TEACHER'
          ? '/teacher/schedule'
          : '/student/schedule';

    async function loadDashboard() {
      setLoading(true);
      setError('');
      setScheduleError('');

      const dashboardRequest = dashboardPath
        ? api(dashboardPath)
        : Promise.resolve(null);

      const scheduleRequest = api(schedulePath);

      const [dashboardResult, scheduleResult] =
        await Promise.allSettled([
          dashboardRequest,
          scheduleRequest,
        ]);

      if (!alive) return;

      if (dashboardResult.status === 'fulfilled') {
        setServerData(dashboardResult.value);
      } else {
        setServerData(null);
        setError(
          dashboardResult.reason?.message ||
            'Unable to load dashboard data.'
        );
      }

      if (scheduleResult.status === 'fulfilled') {
        setSchedule(
          Array.isArray(scheduleResult.value)
            ? scheduleResult.value
            : []
        );
      } else {
        setSchedule([]);
        setScheduleError(
          scheduleResult.reason?.message ||
            'Unable to load your schedule.'
        );
      }

      setLoading(false);
    }

    loadDashboard();

    return () => {
      alive = false;
    };
  }, [role]);

  const records = useMemo(() => {
    const data =
      role === 'STUDENT'
        ? history.map((record) => ({
            ...record,
            className: '—',
          }))
        : serverData?.recent || [];

    return [...data]
      .sort((a, b) =>
        String(b.date || '').localeCompare(String(a.date || ''))
      )
      .slice(0, 5);
  }, [history, role, serverData]);

  const trend = useMemo(() => {
    const raw =
      role === 'STUDENT'
        ? history.map((record) => ({
            date: record.date,
            present: record.status === 'PRESENT' ? 1 : 0,
            absent: record.status === 'ABSENT' ? 1 : 0,
          }))
        : serverData?.trend || [];

    const today = new Date();

    let start = null;
    let end = today;

    if (period === 'weekly') {
      start = new Date(today);
      start.setDate(today.getDate() - 55);
    } else if (period === 'monthly') {
      start = new Date(
        today.getFullYear(),
        today.getMonth() - 5,
        1
      );
    } else {
      start = from ? new Date(`${from}T00:00:00`) : null;
      end = to ? new Date(`${to}T23:59:59`) : today;
    }

    if (start && start > end) return [];

    const filtered = raw.filter((record) => {
      if (!record.date) return false;

      const date = new Date(`${record.date}T00:00:00`);

      if (Number.isNaN(date.getTime())) return false;

      return (!start || date >= start) && date <= end;
    });

    const groups = new Map();

    filtered.forEach((record) => {
      const date = new Date(`${record.date}T00:00:00`);

      let key;

      if (period === 'weekly') {
        const week = new Date(date);
        week.setDate(
          week.getDate() - ((week.getDay() + 6) % 7)
        );
        key = isoDay(week);
      } else if (period === 'monthly') {
        key = record.date.slice(0, 7);
      } else {
        key = record.date;
      }

      const value = groups.get(key) || {
        total: 0,
        attended: 0,
      };

      const present =
        Number(record.present) ||
        (record.status === 'PRESENT' ? 1 : 0);

      const absent =
        Number(record.absent) ||
        (record.status === 'ABSENT' ? 1 : 0);

      value.total += present + absent;
      value.attended += present;

      groups.set(key, value);
    });

    return [...groups.entries()]
      .sort(([a], [b]) => a.localeCompare(b))
      .slice(-12)
      .map(([label, value]) => ({
        label,
        value: value.total
          ? Math.round(
              (value.attended * 100) / value.total
            )
          : 0,
      }));
  }, [history, serverData, role, period, from, to]);

  const subjects = useMemo(() => {
    if (role === 'STUDENT') {
      return (summary?.subjects || [])
        .map((subject) => ({
          subject: subject.subject || 'Unnamed subject',
          className: '',
          percentage: Number(
            subject.stat?.percentage ?? 0
          ),
          total: Number(subject.stat?.total ?? 0),
        }))
        .sort((a, b) => b.percentage - a.percentage)
        .slice(0, 5);
    }

    return serverData?.subjects || [];
  }, [role, summary, serverData]);

  const upcoming = useMemo(() => {
    const now = new Date();
    const today = now.getDay() || 7;

    return schedule
      .map((entry) => {
        const dayOfWeek = Number(entry.dayOfWeek);

        if (dayOfWeek < 1 || dayOfWeek > 7) {
          return null;
        }

        let dayOffset =
          (dayOfWeek - today + 7) % 7;

        const endHour = Number(
          entry.endTime?.slice(0, 2) || 0
        );

        const endMinute = Number(
          entry.endTime?.slice(3, 5) || 0
        );

        if (
          dayOffset === 0 &&
          (
            endHour < now.getHours() ||
            (
              endHour === now.getHours() &&
              endMinute <= now.getMinutes()
            )
          )
        ) {
          dayOffset = 7;
        }

        const date = new Date(
          now.getFullYear(),
          now.getMonth(),
          now.getDate() + dayOffset
        );

        return {
          ...entry,
          date,
        };
      })
      .filter(Boolean)
      .sort((a, b) =>
        a.date - b.date ||
        String(a.startTime || '').localeCompare(
          String(b.startTime || '')
        )
      )
      .slice(0, 4);
  }, [schedule]);

  const applyCustom = () => {
    if (from && to && from > to) {
      setDateError(
        'Start date cannot be after the end date.'
      );
      return;
    }

    setDateError('');
    setPeriod('custom');
  };

  const navigate = (path) => {
    onNavigate?.(path);
  };

  return (
    <div className="mt-5 grid min-w-0 grid-cols-1 gap-5 xl:grid-cols-2">
      {/* Attendance Trend */}
      <Panel
        icon={ChartNoAxesCombined}
        title={
          role === 'STUDENT'
            ? 'Attendance Trend'
            : 'Attendance Overview'
        }
      >
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex rounded-xl bg-slate-100 p-1">
            {['monthly', 'weekly', 'custom'].map((item) => (
              <button
                type="button"
                key={item}
                aria-pressed={period === item}
                className={`rounded-lg px-3 py-2 text-xs font-semibold capitalize transition ${
                  period === item
                    ? 'bg-white text-blue-700 shadow-sm'
                    : 'text-slate-500 hover:text-slate-800'
                }`}
                onClick={() => {
                  setPeriod(item);
                  setDateError('');
                }}
              >
                {item}
              </button>
            ))}
          </div>
        </div>

        {period === 'custom' && (
          <div className="mb-4 flex flex-wrap items-center gap-2">
            <input
              aria-label="Trend from date"
              className="input input-bordered input-sm w-36 text-xs"
              type="date"
              value={from}
              max={to || undefined}
              onChange={(event) => {
                setFrom(event.target.value);
                setDateError('');
              }}
            />

            <span className="text-xs text-slate-400">
              to
            </span>

            <input
              aria-label="Trend to date"
              className="input input-bordered input-sm w-36 text-xs"
              type="date"
              value={to}
              min={from || undefined}
              onChange={(event) => {
                setTo(event.target.value);
                setDateError('');
              }}
            />

            <button
              type="button"
              className="rounded-lg bg-blue-600 px-3 py-2 text-xs font-semibold text-white transition hover:bg-blue-700"
              onClick={applyCustom}
            >
              Apply
            </button>
          </div>
        )}

        {dateError && (
          <p className="mb-3 text-xs text-rose-600" role="alert">
            {dateError}
          </p>
        )}

        {loading ? (
          <LoadingState />
        ) : trend.length ? (
          <div className="h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart
                data={trend}
                margin={{
                  top: 10,
                  right: 12,
                  left: -22,
                  bottom: 4,
                }}
              >
                <CartesianGrid
                  stroke="#eef2f7"
                  strokeDasharray="4 4"
                  vertical={false}
                />

                <XAxis
                  dataKey="label"
                  tick={{ fill: '#94a3b8', fontSize: 10 }}
                  tickLine={false}
                  axisLine={false}
                  tickFormatter={(value) =>
                    period === 'monthly'
                      ? value
                      : value.slice(5)
                  }
                />

                <YAxis
                  domain={[0, 100]}
                  tick={{ fill: '#94a3b8', fontSize: 10 }}
                  tickLine={false}
                  axisLine={false}
                  tickFormatter={(value) => `${value}%`}
                />

                <Tooltip
                  contentStyle={{
                    borderRadius: '12px',
                    border: '1px solid #e2e8f0',
                    boxShadow: '0 8px 24px rgba(15,23,42,0.08)',
                    fontSize: '12px',
                  }}
                  formatter={(value) => [
                    `${value}%`,
                    'Attendance',
                  ]}
                  labelStyle={{
                    color: '#334155',
                    fontWeight: 700,
                    marginBottom: 4,
                  }}
                />

                <Line
                  type="monotone"
                  dataKey="value"
                  stroke="#2563eb"
                  strokeWidth={3}
                  dot={{
                    r: 3,
                    fill: '#2563eb',
                    strokeWidth: 2,
                    stroke: '#ffffff',
                  }}
                  activeDot={{
                    r: 6,
                    fill: '#2563eb',
                    stroke: '#ffffff',
                    strokeWidth: 3,
                  }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        ) : (
          <EmptyMessage>
            No attendance records available for this date range.
          </EmptyMessage>
        )}

        {error && (
          <p className="mt-3 text-xs text-rose-600" role="alert">
            {error}
          </p>
        )}
      </Panel>

      {/* Subject-wise Attendance */}
      <Panel
        icon={ListChecks}
        title="Subject-wise Attendance"
        action="View all"
        onAction={() =>
          navigate(
            role === 'STUDENT'
              ? 'subject-wise'
              : 'attendance-records'
          )
        }
      >
        {loading ? (
          <LoadingState />
        ) : subjects.length ? (
          <div className="space-y-5">
            {subjects.map((subject, index) => {
              const percentage = Math.min(
                100,
                Math.max(
                  0,
                  Number(subject.percentage) || 0
                )
              );

              return (
                <div
                  key={`${subject.subject}-${subject.className || index}`}
                >
                  <div className="mb-2 flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-slate-700">
                        {subject.subject}
                      </p>

                      {subject.className && (
                        <p className="mt-0.5 text-xs text-slate-400">
                          {subject.className}
                        </p>
                      )}
                    </div>

                    <strong className="shrink-0 text-sm font-bold text-slate-900">
                      {percentage.toFixed(1)}%
                    </strong>
                  </div>

                  <div className="h-2 overflow-hidden rounded-full bg-slate-100">
                    <div
                      className="h-full rounded-full bg-blue-600 transition-all duration-500"
                      style={{ width: `${percentage}%` }}
                    />
                  </div>

                  <p className="mt-1.5 text-right text-[11px] text-slate-400">
                    {subject.total ?? 0} attendance records
                  </p>
                </div>
              );
            })}
          </div>
        ) : (
          <EmptyMessage>
            No subject attendance data available yet.
          </EmptyMessage>
        )}
      </Panel>

      {/* Recent Attendance */}
      <Panel
        icon={Clock3}
        title="Recent Attendance"
        action="View all"
        onAction={() =>
          navigate(
            role === 'STUDENT'
              ? 'attendance-history'
              : 'attendance-records'
          )
        }
      >
        {loading ? (
          <LoadingState />
        ) : records.length ? (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-100 text-[11px] uppercase tracking-wide text-slate-400">
                  <th className="px-2 py-3 font-semibold">
                    Date
                  </th>
                  <th className="px-2 py-3 font-semibold">
                    {role === 'STUDENT'
                      ? 'Subject'
                      : 'Class / Subject'}
                  </th>
                  <th className="px-2 py-3 font-semibold">
                    Status
                  </th>
                </tr>
              </thead>

              <tbody>
                {records.map((record, index) => (
                  <tr
                    key={`${record.date}-${record.subject}-${index}`}
                    className="border-b border-slate-50 last:border-0"
                  >
                    <td className="whitespace-nowrap px-2 py-3 text-slate-500">
                      {record.date || '—'}
                    </td>

                    <td className="max-w-40 truncate px-2 py-3 font-semibold text-slate-700">
                      {role === 'STUDENT'
                        ? record.subject || '—'
                        : `${record.className || '—'} · ${record.subject || '—'}`}
                    </td>

                    <td className="px-2 py-3">
                      <span
                        className={`inline-flex rounded-full px-2.5 py-1 text-[10px] font-bold ${statusColor(record.status)}`}
                      >
                        {record.status || '—'}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <EmptyMessage>
            No recent attendance records available.
          </EmptyMessage>
        )}
      </Panel>

      {/* Upcoming Schedule */}
      <Panel
        icon={CalendarClock}
        title="Upcoming Schedule"
        action="View schedule"
        onAction={() => navigate('my-schedule')}
      >
        {loading ? (
          <LoadingState />
        ) : upcoming.length ? (
          <div className="divide-y divide-slate-100">
            {upcoming.map((entry, index) => (
              <div
                key={
                  entry.id ||
                  `${entry.subject}-${entry.startTime}-${index}`
                }
                className="flex items-center justify-between gap-3 py-3 first:pt-0 last:pb-0"
              >
                <div className="min-w-0">
                  <strong className="block truncate text-sm text-slate-800">
                    {entry.subject || 'Class'}
                  </strong>

                  <span className="mt-1 block truncate text-xs text-slate-500">
                    {entry.className || '—'}
                    {entry.location
                      ? ` · ${entry.location}`
                      : ''}
                  </span>
                </div>

                <div className="shrink-0 text-right">
                  <div className="text-xs font-medium text-slate-500">
                    {formatDate(entry.date)}
                  </div>

                  <div className="mt-1 text-xs font-bold text-slate-800">
                    {entry.startTime?.slice(0, 5) || '—'}
                    {' – '}
                    {entry.endTime?.slice(0, 5) || '—'}
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="grid min-h-32 place-items-center rounded-xl bg-slate-50 px-5 py-6 text-center">
            <div>
              <CalendarClock
                size={25}
                className="mx-auto mb-2 text-slate-400"
              />

              <p className="text-sm font-semibold text-slate-700">
                No upcoming classes
              </p>

              <p className="mt-1 text-xs text-slate-500">
                Your timetable does not have any scheduled sessions.
              </p>

              {scheduleError && (
                <p className="mt-2 text-xs text-rose-600">
                  {scheduleError}
                </p>
              )}
            </div>
          </div>
        )}
      </Panel>
    </div>
  );
}
