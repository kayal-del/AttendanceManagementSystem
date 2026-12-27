
import { useCallback, useEffect, useState } from 'react';
import { api } from './api';
import {
  ArrowRight,
  BookOpenCheck,
  CalendarCheck,
  Percent,
  Users,
  AlertTriangle,
  Download,
  RefreshCw,
  BookOpen,
  CalendarDays,
} from 'lucide-react';
import DashboardPanels from './components/DashboardPanels.jsx';

const qs = (from, to) => {
  const params = new URLSearchParams();

  if (from) params.set('from', from);
  if (to) params.set('to', to);

  const query = params.toString();
  return query ? `?${query}` : '';
};

const formatDate = (value) => {
  if (!value) return '—';

  const date = new Date(`${value}T00:00:00`);

  if (Number.isNaN(date.getTime())) return value;

  return date.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
};

const StatRow = ({ stat = {} }) => (
  <>
    <td className="px-4 py-3 text-sm text-slate-600">
      {stat.total ?? 0}
    </td>

    <td className="px-4 py-3 text-sm font-medium text-emerald-700">
      {stat.present ?? 0}
    </td>

    <td className="px-4 py-3 text-sm font-medium text-rose-700">
      {stat.absent ?? 0}
    </td>

    <td className="px-4 py-3 text-sm font-bold text-slate-800">
      {stat.percentage ?? 0}%
    </td>
  </>
);

const TableHead = ({ first }) => (
  <thead className="bg-slate-50">
    <tr>
      {[first, 'Total', 'Present', 'Absent', 'Attendance'].map(
        (heading) => (
          <th
            key={heading}
            className="whitespace-nowrap px-4 py-3 text-left text-xs font-bold uppercase tracking-wide text-slate-500"
          >
            {heading}
          </th>
        )
      )}
    </tr>
  </thead>
);

function EmptyState({ icon: Icon, title, description }) {
  return (
    <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-5 py-10 text-center">
      <div className="mx-auto mb-3 grid h-12 w-12 place-items-center rounded-xl bg-blue-50 text-blue-600">
        <Icon size={23} />
      </div>

      <h3 className="text-sm font-bold text-slate-800">
        {title}
      </h3>

      <p className="mx-auto mt-1 max-w-sm text-xs leading-relaxed text-slate-500">
        {description}
      </p>
    </div>
  );
}

function MetricCard({
  title,
  value,
  detail,
  icon: Icon,
  color,
  route,
  onNavigate,
  progress,
}) {
  return (
    <button
      type="button"
      onClick={() => route && onNavigate?.(route)}
      className="group min-w-0 rounded-2xl border border-slate-200 bg-white p-4 text-left shadow-sm transition duration-200 hover:-translate-y-0.5 hover:border-blue-200 hover:shadow-md focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-blue-500/20 sm:p-5"
    >
      <div className="flex items-center justify-between gap-3">
        <span
          className={`grid h-10 w-10 place-items-center rounded-xl ring-1 ${color}`}
        >
          <Icon size={20} strokeWidth={2} />
        </span>

        <ArrowRight
          size={17}
          className="text-slate-300 transition group-hover:translate-x-1 group-hover:text-blue-600"
        />
      </div>

      <p className="mb-1 mt-4 text-[11px] font-bold uppercase tracking-wider text-slate-500">
        {title}
      </p>

      <p className="truncate text-2xl font-extrabold tracking-tight text-slate-900">
        {value}
      </p>

      <p className="mt-1 min-h-5 text-xs text-slate-500">
        {detail}
      </p>

      {progress !== undefined && (
        <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-slate-100">
          <div
            className="h-full rounded-full bg-emerald-500 transition-all"
            style={{
              width: `${Math.max(0, Math.min(100, progress))}%`,
            }}
          />
        </div>
      )}
    </button>
  );
}

function AttendanceStat({ label, value, icon: Icon, color }) {
  return (
    <div className="flex items-center gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
      <span
        className={`grid h-10 w-10 shrink-0 place-items-center rounded-xl ${color}`}
      >
        <Icon size={19} />
      </span>

      <div className="min-w-0">
        <p className="text-xs text-slate-500">{label}</p>
        <p className="mt-0.5 text-xl font-extrabold text-slate-900">
          {value}
        </p>
      </div>
    </div>
  );
}

export default function Student({
  view = 'dashboard',
  onNavigate,
}) {
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [appliedFrom, setAppliedFrom] = useState('');
  const [appliedTo, setAppliedTo] = useState('');

  const [sum, setSum] = useState(null);
  const [hist, setHist] = useState([]);

  const [loading, setLoading] = useState(true);
  const [downloading, setDownloading] = useState(false);
  const [err, setErr] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setErr('');

    try {
      const query = qs(appliedFrom, appliedTo);

      const [summary, history] = await Promise.all([
        api(`/student/summary${query}`),
        api(`/student/history${query}`),
      ]);

      setSum(summary);
      setHist(Array.isArray(history) ? history : []);
    } catch (error) {
      setErr(
        error.message || 'Unable to load attendance information.'
      );
    } finally {
      setLoading(false);
    }
  }, [appliedFrom, appliedTo]);

  useEffect(() => {
    load();
  }, [load]);

  const applyFilters = () => {
    if (from && to && from > to) {
      setErr('Start date must be on or before end date.');
      return;
    }

    setErr('');
    setAppliedFrom(from);
    setAppliedTo(to);
  };

  const resetFilters = () => {
    setFrom('');
    setTo('');
    setAppliedFrom('');
    setAppliedTo('');
    setErr('');
  };

  const download = async () => {
    setDownloading(true);
    setErr('');

    try {
      const response = await api(
        `/student/report.csv${qs(appliedFrom, appliedTo)}`,
        { raw: true }
      );

      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement('a');

      anchor.href = url;
      anchor.download = 'attendance-report.csv';

      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();

      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (error) {
      setErr(
        error.message || 'Unable to download attendance report.'
      );
    } finally {
      setDownloading(false);
    }
  };

  const overall = sum?.overall || {};
  const subjects = Array.isArray(sum?.subjects) ? sum.subjects : [];

  const lowAttendanceSubjects = subjects.filter(
    (subject) => subject.low
  );

  const dashboardCards = [
    {
      title: 'Overall Attendance',
      value: `${overall.percentage ?? 0}%`,
      detail: `${overall.present ?? 0} of ${overall.total ?? 0} classes attended`,
      icon: Percent,
      color: 'text-emerald-700 bg-emerald-50 ring-emerald-100',
      route: 'my-attendance',
      progress: Number(overall.percentage ?? 0),
    },
    {
      title: 'Total Subjects',
      value: subjects.length,
      detail: 'Subjects you are enrolled in',
      icon: BookOpenCheck,
      color: 'text-blue-700 bg-blue-50 ring-blue-100',
      route: 'subject-wise',
    },
    {
      title: 'Classes Attended',
      value: overall.present ?? 0,
      detail: `${overall.absent ?? 0} classes missed`,
      icon: CalendarCheck,
      color: 'text-violet-700 bg-violet-50 ring-violet-100',
      route: 'attendance-history',
    },
    {
      title: 'Low Attendance',
      value: lowAttendanceSubjects.length,
      detail: lowAttendanceSubjects.length
        ? 'Subjects requiring attention'
        : 'No low attendance subjects',
      icon: AlertTriangle,
      color: lowAttendanceSubjects.length
        ? 'text-amber-700 bg-amber-50 ring-amber-100'
        : 'text-emerald-700 bg-emerald-50 ring-emerald-100',
      route: 'subject-wise',
    },
  ];

  const showOverview = view === 'attendance';
  const showSubjects = view === 'subject-wise';
  const showHistory = view === 'history';

  return (
    <section className="min-w-0 space-y-5">

      {/* Dashboard KPI cards */}
      {view === 'dashboard' && (
        loading && !sum ? (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {Array.from({ length: 4 }).map((_, index) => (
              <div
                key={index}
                className="h-36 animate-pulse rounded-2xl border border-slate-200 bg-white p-5"
              >
                <div className="h-10 w-10 rounded-xl bg-slate-100" />
                <div className="mt-5 h-3 w-28 rounded bg-slate-100" />
                <div className="mt-3 h-7 w-20 rounded bg-slate-100" />
              </div>
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {dashboardCards.map((card) => (
              <MetricCard
                key={card.title}
                {...card}
                onNavigate={onNavigate}
              />
            ))}
          </div>
        )
      )}

      {/* Attendance filters */}
      {(showOverview || showHistory) && (
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
          <div className="mb-4 flex items-center gap-2">
            <CalendarDays size={18} className="text-blue-600" />

            <h3 className="text-sm font-bold text-slate-800">
              {showHistory
                ? 'Filter attendance history'
                : 'Attendance date filters'}
            </h3>
          </div>

          <div className="flex flex-wrap items-end gap-3">
            <label className="form-control w-full sm:w-auto">
              <span className="label-text mb-1 text-xs">
                From date
              </span>

              <input
                className="input input-bordered input-sm w-full sm:w-40"
                type="date"
                value={from}
                max={to || undefined}
                onChange={(event) => setFrom(event.target.value)}
              />
            </label>

            <label className="form-control w-full sm:w-auto">
              <span className="label-text mb-1 text-xs">
                To date
              </span>

              <input
                className="input input-bordered input-sm w-full sm:w-40"
                type="date"
                value={to}
                min={from || undefined}
                onChange={(event) => setTo(event.target.value)}
              />
            </label>

            <button
              type="button"
              className="btn btn-primary btn-sm"
              onClick={applyFilters}
            >
              Apply filters
            </button>

            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={resetFilters}
            >
              Reset
            </button>

            <button
              type="button"
              className="btn btn-outline btn-sm gap-2"
              onClick={download}
              disabled={downloading}
            >
              <Download size={16} />
              {downloading ? 'Downloading...' : 'Download CSV'}
            </button>
          </div>
        </div>
      )}

      {/* Error state */}
      {err && (
        <div
          className="flex flex-wrap items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700"
          role="alert"
        >
          <AlertTriangle size={17} />

          <span className="flex-1">{err}</span>

          <button
            type="button"
            className="inline-flex items-center gap-1 font-semibold hover:underline"
            onClick={load}
          >
            <RefreshCw size={14} />
            Retry
          </button>
        </div>
      )}

      {/* Loading state */}
      {loading && sum && (
        <p className="text-xs text-slate-500">
          Updating attendance information...
        </p>
      )}

      {/* Attendance overview */}
      {sum && showOverview && (
        <>
          {sum.warning && (
            <div className="alert alert-warning text-sm">
              <AlertTriangle size={18} />
              {sum.message}
            </div>
          )}

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <AttendanceStat
              label="Overall attendance"
              value={`${overall.percentage ?? 0}%`}
              icon={Percent}
              color="bg-emerald-50 text-emerald-700"
            />

            <AttendanceStat
              label="Present"
              value={overall.present ?? 0}
              icon={CalendarCheck}
              color="bg-blue-50 text-blue-700"
            />

            <AttendanceStat
              label="Absent"
              value={overall.absent ?? 0}
              icon={AlertTriangle}
              color="bg-rose-50 text-rose-700"
            />
          </div>
        </>
      )}

      {/* Dashboard panels */}
      {sum && view === 'dashboard' && (
        <DashboardPanels
          role="STUDENT"
          summary={sum}
          history={hist}
          onNavigate={onNavigate}
        />
      )}

      {/* Subject-wise attendance */}
      {sum && showSubjects && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-lg font-bold text-slate-900">
                Subject-wise attendance
              </h3>

              <p className="mt-1 text-xs text-slate-500">
                Attendance performance across your enrolled subjects.
              </p>
            </div>

            <span className="badge badge-primary badge-outline">
              {subjects.length} subjects
            </span>
          </div>

          {subjects.length > 0 ? (
            <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-sm">
              <table className="w-full min-w-[620px] border-collapse text-left">
                <TableHead first="Subject" />

                <tbody className="divide-y divide-slate-100">
                  {subjects.map((subject) => (
                    <tr
                      key={subject.subject}
                      className={`transition hover:bg-slate-50 ${
                        subject.low ? 'bg-rose-50/40' : ''
                      }`}
                    >
                      <td className="px-4 py-3 text-sm font-semibold text-slate-800">
                        <div className="flex flex-wrap items-center gap-2">
                          {subject.subject}

                          {subject.low && (
                            <span className="badge badge-error badge-sm">
                              Low attendance
                            </span>
                          )}
                        </div>
                      </td>

                      <StatRow stat={subject.stat} />
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <EmptyState
              icon={BookOpen}
              title="No subjects found"
              description="Subject attendance will appear here once subjects and attendance records are available."
            />
          )}
        </div>
      )}

      {/* Attendance history */}
      {showHistory && sum && (
        <div className="space-y-4">
          <div>
            <h3 className="text-lg font-bold text-slate-900">
              Daily attendance history
            </h3>

            <p className="mt-1 text-xs text-slate-500">
              Review your attendance records by date and subject.
            </p>
          </div>

          {hist.length > 0 ? (
            <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-sm">
              <table className="w-full min-w-[600px] border-collapse text-left">
                <thead className="bg-slate-50">
                  <tr>
                    {['Date', 'Session', 'Subject', 'Status'].map(
                      (heading) => (
                        <th
                          key={heading}
                          className="px-4 py-3 text-xs font-bold uppercase tracking-wide text-slate-500"
                        >
                          {heading}
                        </th>
                      )
                    )}
                  </tr>
                </thead>

                <tbody className="divide-y divide-slate-100">
                  {hist.map((record, index) => {
                    const isPresent = record.status === 'PRESENT';

                    return (
                      <tr
                        key={`${record.date}-${record.sessionNo}-${index}`}
                        className="transition hover:bg-slate-50"
                      >
                        <td className="whitespace-nowrap px-4 py-3 text-sm text-slate-600">
                          {formatDate(record.date)}
                        </td>

                        <td className="px-4 py-3 text-sm text-slate-600">
                          {record.sessionNo ?? '—'}
                        </td>

                        <td className="px-4 py-3 text-sm font-medium text-slate-800">
                          {record.subject || '—'}
                        </td>

                        <td className="px-4 py-3">
                          <span
                            className={`badge badge-sm ${
                              isPresent
                                ? 'badge-success'
                                : 'badge-error'
                            }`}
                          >
                            {isPresent ? 'PRESENT' : 'ABSENT'}
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          ) : (
            <EmptyState
              icon={CalendarCheck}
              title="No attendance records found"
              description="Your daily attendance records will appear here once attendance has been marked."
            />
          )}
        </div>
      )}

      {/* Initial loading */}
      {!sum && loading && (
        <div className="grid min-h-48 place-items-center rounded-2xl border border-slate-200 bg-white">
          <div className="text-center">
            <span className="loading loading-spinner loading-lg text-primary" />

            <p className="mt-3 text-sm text-slate-500">
              Loading student attendance...
            </p>
          </div>
        </div>
      )}

      {/* Empty initial state */}
      {!sum && !loading && !err && (
        <EmptyState
          icon={Users}
          title="Attendance data is not available"
          description="Your attendance information will appear here once it is available."
        />
      )}
    </section>
  );
}
