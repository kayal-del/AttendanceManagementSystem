
import { useEffect, useMemo, useState } from 'react';
import { api } from './api';
import {
  ArrowDownToLine,
  CalendarDays,
  Check,
  ChevronLeft,
  ChevronRight,
  Clock3,
  Download,
  KeyRound,
  Mail,
  MapPin,
  Phone,
  Search,
  ShieldCheck,
  UserRound,
  BookOpen,
  GraduationCap,
  LockKeyhole,
} from 'lucide-react';

const localIso = (date) =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;

const todayIso = () => localIso(new Date());

const dateLabel = (
  value,
  options = { day: 'numeric', month: 'short', year: 'numeric' }
) =>
  value
    ? new Date(`${value}T00:00:00`).toLocaleDateString(undefined, options)
    : '—';

const statusStyle = {
  PRESENT: 'bg-emerald-100 text-emerald-700',
  ABSENT: 'bg-rose-100 text-rose-700',
};

const statusDot = {
  PRESENT: 'bg-emerald-500',
  ABSENT: 'bg-rose-500',
};

const qs = (params) => {
  const query = new URLSearchParams();

  Object.entries(params).forEach(([key, value]) => {
    if (value !== '' && value != null) {
      query.set(key, value);
    }
  });

  return query.size ? `?${query}` : '';
};

const getErrorMessage = (error, fallback) =>
  error?.message || fallback;

const Panel = ({ title, icon: Icon, children, action }) => (
  <section className="min-w-0 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm sm:p-5">
    <div className="mb-4 flex items-center justify-between gap-3">
      <h2 className="flex items-center gap-2 text-sm font-bold text-slate-900">
        <Icon size={18} className="shrink-0 text-blue-600" />
        {title}
      </h2>
      {action}
    </div>
    {children}
  </section>
);

const PageTitle = ({ extra }) => (
  extra ? (
    <div className="mb-5 flex justify-end">
      {extra}
    </div>
  ) : null
);

const ErrorBox = ({ children }) =>
  children ? (
    <div className="alert alert-error mb-4 py-2 text-sm" role="alert">
      {children}
    </div>
  ) : null;

const Loading = () => (
  <div className="grid min-h-48 place-items-center">
    <span
      className="loading loading-spinner loading-md text-primary"
      aria-label="Loading"
    />
  </div>
);

const Empty = ({ children }) => (
  <div className="rounded-xl bg-slate-50 px-4 py-8 text-center text-sm text-slate-500">
    {children}
  </div>
);

function downloadBlob(blob, name) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');

  link.href = url;
  link.download = name;
  document.body.appendChild(link);
  link.click();
  link.remove();

  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function TrendChart({ data = [], title = 'Monthly attendance trend' }) {
  const values = data
    .filter((item) => item?.month)
    .map((item) => ({
      label: item.month,
      value: Math.min(
        100,
        Math.max(0, Number(item.stat?.percentage) || 0)
      ),
    }));

  const points = values
    .map((point, index) => {
      const x =
        values.length < 2
          ? 50
          : 8 + (index * 84) / (values.length - 1);

      return `${x},${88 - point.value * 0.72}`;
    })
    .join(' ');

  return (
    <Panel title={title} icon={Clock3}>
      {values.length ? (
        <div className="overflow-x-auto">
          <svg
            viewBox="0 0 100 100"
            preserveAspectRatio="none"
            role="img"
            aria-label={title}
            className="h-44 min-w-[360px] w-full"
          >
            <defs>
              <linearGradient
                id="attendanceTrendFill"
                x1="0"
                x2="0"
                y1="0"
                y2="1"
              >
                <stop
                  offset="0%"
                  stopColor="#3b82f6"
                  stopOpacity=".2"
                />
                <stop
                  offset="100%"
                  stopColor="#3b82f6"
                  stopOpacity="0"
                />
              </linearGradient>
            </defs>

            {[16, 34, 52, 70, 88].map((y) => (
              <line
                key={y}
                x1="5"
                x2="95"
                y1={y}
                y2={y}
                stroke="#e7edf5"
                strokeWidth=".5"
              />
            ))}

            {values.length > 1 && (
              <polygon
                points={`8,88 ${points} 92,88`}
                fill="url(#attendanceTrendFill)"
              />
            )}

            <polyline
              points={points}
              fill="none"
              stroke="#2563eb"
              strokeWidth="1.5"
              vectorEffect="non-scaling-stroke"
              strokeLinejoin="round"
              strokeLinecap="round"
            />

            {values.map((point, index) => {
              const x =
                values.length < 2
                  ? 50
                  : 8 + (index * 84) / (values.length - 1);

              return (
                <circle
                  key={point.label}
                  cx={x}
                  cy={88 - point.value * 0.72}
                  r="1.3"
                  fill="#2563eb"
                >
                  <title>
                    {point.label}: {point.value}%
                  </title>
                </circle>
              );
            })}
          </svg>

          <div className="mt-1 flex justify-between gap-2 overflow-hidden text-[10px] text-slate-500">
            {values.slice(-8).map((point) => (
              <span key={point.label} className="truncate">
                {point.label}
              </span>
            ))}
          </div>
        </div>
      ) : (
        <Empty>No attendance trend is available for this date range.</Empty>
      )}
    </Panel>
  );
}

function AttendanceCalendar({ rows }) {
  const [month, setMonth] = useState(() => {
    const date = new Date();
    return new Date(date.getFullYear(), date.getMonth(), 1);
  });

  const [selected, setSelected] = useState(todayIso());

  const first = new Date(month.getFullYear(), month.getMonth(), 1);
  const days = new Date(
    month.getFullYear(),
    month.getMonth() + 1,
    0
  ).getDate();

  const offset = (first.getDay() + 6) % 7;

  const byDate = useMemo(
    () =>
      rows.reduce((accumulator, record) => {
        if (!record.date) return accumulator;
        (accumulator[record.date] ||= []).push(record);
        return accumulator;
      }, {}),
    [rows]
  );

  const selectedRows = byDate[selected] || [];

  return (
    <Panel title="Attendance calendar" icon={CalendarDays}>
      <div className="mb-3 flex items-center justify-between">
        <button
          type="button"
          className="btn btn-ghost btn-sm btn-square"
          aria-label="Previous month"
          onClick={() =>
            setMonth(
              new Date(month.getFullYear(), month.getMonth() - 1, 1)
            )
          }
        >
          <ChevronLeft size={18} />
        </button>

        <strong className="text-sm">
          {month.toLocaleDateString(undefined, {
            month: 'long',
            year: 'numeric',
          })}
        </strong>

        <button
          type="button"
          className="btn btn-ghost btn-sm btn-square"
          aria-label="Next month"
          onClick={() =>
            setMonth(
              new Date(month.getFullYear(), month.getMonth() + 1, 1)
            )
          }
        >
          <ChevronRight size={18} />
        </button>
      </div>

      <div className="grid grid-cols-7 gap-y-1 text-center text-[11px]">
        {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map(
          (day) => (
            <span
              key={day}
              className="py-2 font-semibold text-slate-400"
            >
              {day}
            </span>
          )
        )}

        {Array.from({ length: offset }, (_, index) => (
          <span key={`blank-${index}`} />
        ))}

        {Array.from({ length: days }, (_, index) => {
          const day = index + 1;
          const iso = `${month.getFullYear()}-${String(
            month.getMonth() + 1
          ).padStart(2, '0')}-${String(day).padStart(2, '0')}`;

          const records = byDate[iso] || [];
          const kinds = [...new Set(records.map((r) => r.status).filter((status) => status === 'PRESENT' || status === 'ABSENT'))];

          return (
            <button
              type="button"
              key={iso}
              onClick={() => setSelected(iso)}
              className={`relative mx-auto grid h-9 w-9 place-items-center rounded-full text-xs transition ${
                selected === iso
                  ? 'bg-blue-600 font-bold text-white'
                  : 'text-slate-700 hover:bg-blue-50'
              }`}
              aria-label={`${iso}${
                records.length
                  ? `, ${records.map((r) => r.status.toLowerCase()).join(', ')}`
                  : ''
              }`}
            >
              <span>{day}</span>

              {kinds.length > 0 && (
                <span className="absolute bottom-1 flex gap-0.5">
                  {kinds.map((kind) => (
                    <i
                      key={kind}
                      className={`h-1 w-1 rounded-full ${
                        statusDot[kind] || 'bg-slate-400'
                      }`}
                    />
                  ))}
                </span>
              )}
            </button>
          );
        })}
      </div>

      <div className="mt-4 border-t border-slate-100 pt-3">
        <p className="mb-2 text-xs font-semibold text-slate-600">
          {dateLabel(selected)}
        </p>

        {selectedRows.length ? (
          <div className="space-y-2">
            {selectedRows
              .filter((record) => record.status === 'PRESENT' || record.status === 'ABSENT')
              .map((record, index) => (
              <div
                key={`${record.sessionNo}-${index}`}
                className="flex items-center justify-between gap-3 text-xs"
              >
                <span className="truncate">
                  {record.subject} · Session {record.sessionNo}
                </span>
                <span
                  className={`badge badge-sm ${
                    statusStyle[record.status] || 'badge-ghost'
                  }`}
                >
                  {record.status === 'PRESENT' ? 'Present' : record.status === 'ABSENT' ? 'Absent' : '—'}
                </span>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-xs text-slate-400">
            No recorded classes on this date.
          </p>
        )}
      </div>
    </Panel>
  );
}

function AttendancePage({ historyOnly = false, reportOnly = false }) {
  const [subjects, setSubjects] = useState([]);
  const [filters, setFilters] = useState({
    from: '',
    to: '',
    subjectId: '',
    status: '',
    search: '',
  });

  const [applied, setApplied] = useState({
    from: '',
    to: '',
    subjectId: '',
  });

  const [summary, setSummary] = useState(null);
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [downloading, setDownloading] = useState(false);
  const [error, setError] = useState('');
  const [page, setPage] = useState(1);

  const pageSize = 10;

  useEffect(() => {
    let alive = true;

    api('/student/subjects')
      .then((data) => {
        if (alive) {
          setSubjects(Array.isArray(data) ? data : []);
        }
      })
      .catch((err) => {
        if (alive) {
          setError(getErrorMessage(err, 'Unable to load subjects.'));
        }
      });

    return () => {
      alive = false;
    };
  }, []);

  useEffect(() => {
    let alive = true;

    async function load() {
      setLoading(true);
      setError('');

      try {
        const query = qs(applied);

        const [summaryData, historyData] = await Promise.all([
          api(`/student/summary${query}`),
          api(`/student/history${query}`),
        ]);

        if (alive) {
          setSummary(summaryData);
          setRows(Array.isArray(historyData) ? historyData : []);
          setPage(1);
        }
      } catch (err) {
        if (alive) {
          setError(
            getErrorMessage(err, 'Unable to load attendance records.')
          );
        }
      } finally {
        if (alive) setLoading(false);
      }
    }

    load();

    return () => {
      alive = false;
    };
  }, [applied]);

  const filtered = useMemo(
    () =>
      rows.filter((record) => {
        const matchesStatus =
          !filters.status || record.status === filters.status;

        const searchable = [
          record.subject,
          record.sessionNo,
          record.date,
        ]
          .join(' ')
          .toLowerCase();

        const matchesSearch =
          !filters.search ||
          searchable.includes(filters.search.toLowerCase());

        return matchesStatus && matchesSearch;
      }),
    [rows, filters.status, filters.search]
  );

  const pages = Math.max(1, Math.ceil(filtered.length / pageSize));

  const visible = filtered.slice(
    (page - 1) * pageSize,
    page * pageSize
  );

  useEffect(() => {
    if (page > pages) setPage(pages);
  }, [page, pages]);

  const apply = () => {
    if (filters.from && filters.to && filters.from > filters.to) {
      setError('Start date must be on or before end date.');
      return;
    }

    setError('');
    setPage(1);

    setApplied({
      from: filters.from,
      to: filters.to,
      subjectId: filters.subjectId,
    });
  };

  const reset = () => {
    setFilters({
      from: '',
      to: '',
      subjectId: '',
      status: '',
      search: '',
    });

    setApplied({
      from: '',
      to: '',
      subjectId: '',
    });

    setPage(1);
    setError('');
  };

  const exportCsv = async () => {
    setDownloading(true);
    setError('');

    try {
      const response = await api(
        `/student/report.csv${qs(applied)}`,
        { raw: true }
      );

      downloadBlob(
        await response.blob(),
        historyOnly ? 'attendance-history.csv' : 'my-attendance.csv'
      );
    } catch (err) {
      setError(getErrorMessage(err, 'Unable to download report.'));
    } finally {
      setDownloading(false);
    }
  };

  return (
    <div>
      <PageTitle
        icon={historyOnly ? Clock3 : Check}
        title={
          reportOnly
            ? 'Attendance Reports'
            : historyOnly
              ? 'Attendance History'
              : 'My Attendance'
        }
        description={
          historyOnly
            ? 'Search, filter, and download your recorded attendance.'
            : 'Track your attendance totals and performance over time.'
        }
        extra={
          <button
            type="button"
            onClick={exportCsv}
            className="btn btn-primary btn-sm gap-2"
            disabled={loading || downloading}
          >
            <Download size={16} />
            {downloading ? 'Downloading…' : 'Download CSV'}
          </button>
        }
      />

      <ErrorBox>{error}</ErrorBox>

      <section className="mb-4 grid grid-cols-1 gap-3 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm sm:grid-cols-2 xl:grid-cols-5">
        <label className="form-control">
          <span className="label-text mb-1 text-xs">From</span>
          <input
            className="input input-bordered input-sm"
            type="date"
            max={filters.to || todayIso()}
            value={filters.from}
            onChange={(event) =>
              setFilters({ ...filters, from: event.target.value })
            }
          />
        </label>

        <label className="form-control">
          <span className="label-text mb-1 text-xs">To</span>
          <input
            className="input input-bordered input-sm"
            type="date"
            min={filters.from}
            max={todayIso()}
            value={filters.to}
            onChange={(event) =>
              setFilters({ ...filters, to: event.target.value })
            }
          />
        </label>

        <label className="form-control">
          <span className="label-text mb-1 text-xs">Subject</span>
          <select
            className="select select-bordered select-sm"
            value={filters.subjectId}
            onChange={(event) =>
              setFilters({ ...filters, subjectId: event.target.value })
            }
          >
            <option value="">All subjects</option>
            {subjects.map((subject) => (
              <option
                key={subject.subjectId}
                value={subject.subjectId}
              >
                {subject.subject}
              </option>
            ))}
          </select>
        </label>

        <label className="form-control">
          <span className="label-text mb-1 text-xs">Status</span>
          <select
            className="select select-bordered select-sm"
            value={filters.status}
            onChange={(event) => {
              setFilters({ ...filters, status: event.target.value });
              setPage(1);
            }}
          >
            <option value="">All statuses</option>
            <option value="PRESENT">Present</option>
            <option value="ABSENT">Absent</option>
          </select>
        </label>

        <div className="flex items-end gap-2">
          <button
            type="button"
            onClick={apply}
            className="btn btn-primary btn-sm flex-1"
          >
            Apply
          </button>
          <button
            type="button"
            onClick={reset}
            className="btn btn-ghost btn-sm"
          >
            Reset
          </button>
        </div>
      </section>

      {loading ? (
        <Loading />
      ) : (
        <>
          {!historyOnly && summary && (
            <div className="mb-4 grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-5">
              {[
                [
                  'Overall attendance',
                  `${summary.overall?.percentage ?? 0}%`,
                  'text-emerald-700',
                ],
                [
                  'Total classes',
                  summary.overall?.total ?? 0,
                  'text-slate-900',
                ],
                [
                  'Present',
                  summary.overall?.present ?? 0,
                  'text-blue-700',
                ],
                [
                  'Absent',
                  summary.overall?.absent ?? 0,
                  'text-rose-700',
                ],
              ].map(([label, value, color]) => (
                <div
                  key={label}
                  className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm"
                >
                  <p className="text-xs font-semibold text-slate-500">
                    {label}
                  </p>
                  <p className={`mt-2 text-2xl font-extrabold ${color}`}>
                    {value}
                  </p>
                </div>
              ))}
            </div>
          )}

          {summary?.warning && !historyOnly && (
            <div className="alert alert-warning mb-4 text-sm">
              {summary.message}
            </div>
          )}

          <div className="grid grid-cols-1 gap-4 xl:grid-cols-[minmax(0,1.5fr)_minmax(300px,1fr)]">
            <Panel
              title={
                historyOnly
                  ? 'Attendance records'
                  : 'Recent attendance records'
              }
              icon={Clock3}
            >
              <label className="mb-3 flex h-9 items-center gap-2 rounded-lg border border-slate-200 px-3 text-slate-400">
                <Search size={15} />
                <input
                  aria-label="Search attendance records"
                  className="w-full bg-transparent text-xs text-slate-700 outline-none"
                  placeholder="Search subject, date, or session"
                  value={filters.search}
                  onChange={(event) => {
                    setFilters({
                      ...filters,
                      search: event.target.value,
                    });
                    setPage(1);
                  }}
                />
              </label>

              {visible.length ? (
                <div className="overflow-x-auto">
                  <table className="table table-sm">
                    <thead>
                      <tr>
                        <th>Date</th>
                        <th>Session</th>
                        <th>Subject</th>
                        <th>Status</th>
                      </tr>
                    </thead>

                    <tbody>
                      {visible.map((record, index) => (
                        <tr
                          key={`${record.date}-${record.sessionNo}-${index}`}
                        >
                          <td className="whitespace-nowrap">
                            {dateLabel(record.date)}
                          </td>
                          <td>{record.sessionNo ?? '—'}</td>
                          <td>{record.subject || '—'}</td>
                          <td>
                            <span
                              className={`badge badge-sm ${
                                statusStyle[record.status] || 'badge-ghost'
                              }`}
                            >
                              {record.status === 'PRESENT' ? 'Present' : record.status === 'ABSENT' ? 'Absent' : '—'}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <Empty>
                  No attendance records match these filters.
                </Empty>
              )}

              <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3 text-xs text-slate-500">
                <span>
                  {filtered.length
                    ? `Showing ${(page - 1) * pageSize + 1}–${Math.min(
                        page * pageSize,
                        filtered.length
                      )} of ${filtered.length}`
                    : '0 records'}
                </span>

                <div className="join">
                  <button
                    type="button"
                    className="join-item btn btn-xs"
                    disabled={page <= 1}
                    onClick={() => setPage((value) => value - 1)}
                  >
                    Previous
                  </button>

                  <span className="join-item btn btn-xs btn-ghost pointer-events-none">
                    {page} / {pages}
                  </span>

                  <button
                    type="button"
                    className="join-item btn btn-xs"
                    disabled={page >= pages}
                    onClick={() => setPage((value) => value + 1)}
                  >
                    Next
                  </button>
                </div>
              </div>
            </Panel>

            {!historyOnly && (
              <div className="space-y-4">
                {summary && (
                  <TrendChart data={summary.monthly || []} />
                )}
                <AttendanceCalendar rows={rows} />
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}

function SubjectsPage() {
  const [range, setRange] = useState({ from: '', to: '' });
  const [applied, setApplied] = useState({ from: '', to: '' });

  const [subjects, setSubjects] = useState([]);
  const [selected, setSelected] = useState(null);
  const [history, setHistory] = useState([]);
  const [detailSummary, setDetailSummary] = useState(null);

  const [loading, setLoading] = useState(true);
  const [detailLoading, setDetailLoading] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const [error, setError] = useState('');

  const [page, setPage] = useState(1);
  const size = 8;

  useEffect(() => {
    let alive = true;

    async function loadSubjects() {
      setLoading(true);
      setError('');

      try {
        const list = await api(`/student/subjects${qs(applied)}`);

        if (!alive) return;

        const safeList = Array.isArray(list) ? list : [];
        setSubjects(safeList);

        setSelected((current) => {
          if (!safeList.length) return null;

          return (
            safeList.find(
              (subject) =>
                subject.subjectId === current?.subjectId
            ) || safeList[0]
          );
        });
      } catch (err) {
        if (alive) {
          setError(
            getErrorMessage(err, 'Unable to load subjects.')
          );
        }
      } finally {
        if (alive) setLoading(false);
      }
    }

    loadSubjects();

    return () => {
      alive = false;
    };
  }, [applied]);

  useEffect(() => {
    if (!selected) {
      setHistory([]);
      setDetailSummary(null);
      return;
    }

    let alive = true;

    async function loadDetails() {
      setDetailLoading(true);
      setError('');

      try {
        const [records, summary] = await Promise.all([
          api(
            `/student/subjects/${selected.subjectId}/history${qs(applied)}`
          ),
          api(
            `/student/summary${qs({
              ...applied,
              subjectId: selected.subjectId,
            })}`
          ),
        ]);

        if (alive) {
          setHistory(Array.isArray(records) ? records : []);
          setDetailSummary(summary);
          setPage(1);
        }
      } catch (err) {
        if (alive) {
          setError(
            getErrorMessage(err, 'Unable to load subject details.')
          );
        }
      } finally {
        if (alive) setDetailLoading(false);
      }
    }

    loadDetails();

    return () => {
      alive = false;
    };
  }, [selected?.subjectId, applied]);

  const attended = subjects.filter(
    (subject) => !subject.low && subject.stat?.total > 0
  ).length;

  const low = subjects.filter((subject) => subject.low).length;

  const pages = Math.max(1, Math.ceil(history.length / size));

  useEffect(() => {
    if (page > pages) setPage(pages);
  }, [page, pages]);

  const download = async () => {
    if (!selected) return;

    setDownloading(true);
    setError('');

    try {
      const response = await api(
        `/student/report.csv${qs({
          ...applied,
          subjectId: selected.subjectId,
        })}`,
        { raw: true }
      );

      downloadBlob(
        await response.blob(),
        `${selected.code || 'subject'}-attendance.csv`
      );
    } catch (err) {
      setError(
        getErrorMessage(err, 'Unable to download subject report.')
      );
    } finally {
      setDownloading(false);
    }
  };

  const applyRange = () => {
    if (range.from && range.to && range.from > range.to) {
      setError('Start date must be on or before end date.');
      return;
    }

    setError('');
    setApplied(range);
    setPage(1);
  };

  const resetRange = () => {
    setRange({ from: '', to: '' });
    setApplied({ from: '', to: '' });
    setPage(1);
    setError('');
  };

  return (
    <div>
      <PageTitle
        icon={BookOpen}
        title="Subject-wise Attendance"
        description="Compare attendance by subject and review individual class records."
        extra={
          <button
            type="button"
            className="btn btn-primary btn-sm gap-2"
            disabled={!selected || downloading}
            onClick={download}
          >
            <ArrowDownToLine size={16} />
            {downloading ? 'Downloading…' : 'Download subject report'}
          </button>
        }
      />

      <ErrorBox>{error}</ErrorBox>

      <div className="mb-4 flex flex-wrap items-end gap-3 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm">
        <label className="form-control">
          <span className="label-text mb-1 text-xs">From</span>
          <input
            type="date"
            className="input input-bordered input-sm"
            value={range.from}
            max={range.to || todayIso()}
            onChange={(event) =>
              setRange({ ...range, from: event.target.value })
            }
          />
        </label>

        <label className="form-control">
          <span className="label-text mb-1 text-xs">To</span>
          <input
            type="date"
            className="input input-bordered input-sm"
            value={range.to}
            min={range.from}
            max={todayIso()}
            onChange={(event) =>
              setRange({ ...range, to: event.target.value })
            }
          />
        </label>

        <button
          type="button"
          className="btn btn-primary btn-sm"
          onClick={applyRange}
        >
          Apply range
        </button>

        <button
          type="button"
          className="btn btn-ghost btn-sm"
          onClick={resetRange}
        >
          Reset
        </button>
      </div>

      {loading ? (
        <Loading />
      ) : (
        <>
          <div className="mb-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
              <p className="text-xs text-slate-500">Total subjects</p>
              <p className="mt-1 text-2xl font-extrabold">
                {subjects.length}
              </p>
            </div>

            <div className="rounded-2xl border border-emerald-100 bg-emerald-50/50 p-4 shadow-sm">
              <p className="text-xs text-slate-500">
                At or above threshold
              </p>
              <p className="mt-1 text-2xl font-extrabold text-emerald-700">
                {attended}
              </p>
            </div>

            <div className="rounded-2xl border border-rose-100 bg-rose-50/50 p-4 shadow-sm">
              <p className="text-xs text-slate-500">Needs attention</p>
              <p className="mt-1 text-2xl font-extrabold text-rose-700">
                {low}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 xl:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)]">
            <Panel title="Your subjects" icon={BookOpen}>
              {subjects.length ? (
                <div className="space-y-3">
                  {subjects.map((subject) => {
                    const percentage = Math.min(
                      100,
                      Math.max(
                        0,
                        Number(subject.stat?.percentage) || 0
                      )
                    );

                    return (
                      <button
                        type="button"
                        key={subject.subjectId}
                        onClick={() => {
                          setSelected(subject);
                          setPage(1);
                        }}
                        className={`w-full rounded-xl border p-4 text-left transition hover:border-blue-300 hover:bg-blue-50/40 ${
                          selected?.subjectId === subject.subjectId
                            ? 'border-blue-300 bg-blue-50/50'
                            : 'border-slate-200'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div className="min-w-0">
                            <p className="truncate text-sm font-bold text-slate-800">
                              {subject.subject}
                            </p>
                            <p className="mt-1 text-xs text-slate-500">
                              {subject.code} · {subject.course}
                            </p>
                          </div>

                          <span
                            className={`badge ${
                              subject.low
                                ? 'badge-error'
                                : subject.stat?.total
                                  ? 'badge-success'
                                  : 'badge-ghost'
                            }`}
                          >
                            {subject.stat?.total
                              ? `${percentage}%`
                              : 'No records'}
                          </span>
                        </div>

                        <progress
                          className={`progress mt-3 w-full ${
                            subject.low
                              ? 'progress-error'
                              : 'progress-primary'
                          }`}
                          value={percentage}
                          max="100"
                        />

                        <p className="mt-1 text-[11px] text-slate-500">
                          {subject.stat?.total ?? 0} classes ·{' '}
                          {subject.stat?.present ?? 0} present ·{' '}
                          {subject.stat?.absent ?? 0} absent ·{' '}
                          {subject.teacher || 'Teacher not assigned'}
                        </p>
                      </button>
                    );
                  })}
                </div>
              ) : (
                <Empty>
                  No subjects are configured for your course yet.
                </Empty>
              )}
            </Panel>

            <div className="space-y-4">
              {selected ? (
                <>
                  <Panel
                    title={`${selected.subject} details`}
                    icon={GraduationCap}
                  >
                    <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                      {[
                        ['Total classes', selected.stat?.total ?? 0],
                        ['Present', selected.stat?.present ?? 0],
                        ['Absent', selected.stat?.absent ?? 0],
                      ].map(([label, value]) => (
                        <div
                          key={label}
                          className="rounded-lg bg-slate-50 p-3"
                        >
                          <p className="text-[11px] text-slate-500">
                            {label}
                          </p>
                          <p className="mt-1 text-lg font-bold">
                            {value}
                          </p>
                        </div>
                      ))}
                    </div>

                    <div className="mt-4">
                      <div className="mb-1 flex justify-between text-xs">
                        <span>Attendance percentage</span>
                        <strong>
                          {selected.stat?.percentage ?? 0}%
                        </strong>
                      </div>

                      <progress
                        className={`progress w-full ${
                          selected.low
                            ? 'progress-error'
                            : 'progress-success'
                        }`}
                        value={Math.min(
                          100,
                          Number(selected.stat?.percentage) || 0
                        )}
                        max="100"
                      />
                    </div>

                    <p className="mt-3 text-xs text-slate-500">
                      {selected.code} · {selected.course} ·{' '}
                      {selected.teacher || 'Teacher not assigned'}
                    </p>

                    {selected.low && (
                      <p className="mt-3 rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-800">
                        Attendance is below the configured requirement of{' '}
                        {selected.threshold}%.
                      </p>
                    )}
                  </Panel>

                  <Panel title="Class history" icon={CalendarDays}>
                    {detailLoading ? (
                      <Loading />
                    ) : history.length ? (
                      <>
                        <div className="overflow-x-auto">
                          <table className="table table-sm">
                            <thead>
                              <tr>
                                <th>Date</th>
                                <th>Session</th>
                                <th>Marked by</th>
                                <th>Status</th>
                              </tr>
                            </thead>

                            <tbody>
                              {history
                                .slice(
                                  (page - 1) * size,
                                  page * size
                                )
                                .map((record, index) => (
                                  <tr
                                    key={`${record.date}-${record.sessionNo}-${index}`}
                                  >
                                    <td>{dateLabel(record.date)}</td>
                                    <td>{record.sessionNo ?? '—'}</td>
                                    <td>{record.teacher || '—'}</td>
                                    <td>
                                      <span
                                        className={`badge badge-sm ${
                                          statusStyle[record.status] ||
                                          'badge-ghost'
                                        }`}
                                      >
                                        {record.status === 'PRESENT' ? 'Present' : record.status === 'ABSENT' ? 'Absent' : '—'}
                                      </span>
                                    </td>
                                  </tr>
                                ))}
                            </tbody>
                          </table>
                        </div>

                        <div className="mt-3 flex items-center justify-between text-xs text-slate-500">
                          <span>{history.length} records</span>

                          <div className="join">
                            <button
                              type="button"
                              className="join-item btn btn-xs"
                              disabled={page <= 1}
                              onClick={() =>
                                setPage((value) => value - 1)
                              }
                            >
                              Previous
                            </button>

                            <span className="join-item btn btn-xs btn-ghost">
                              {page}/{pages}
                            </span>

                            <button
                              type="button"
                              className="join-item btn btn-xs"
                              disabled={page >= pages}
                              onClick={() =>
                                setPage((value) => value + 1)
                              }
                            >
                              Next
                            </button>
                          </div>
                        </div>
                      </>
                    ) : (
                      <Empty>
                        No records for this subject and date range.
                      </Empty>
                    )}
                  </Panel>

                  {detailSummary && (
                    <TrendChart
                      data={detailSummary.monthly || []}
                      title={`Trend · ${selected.subject}`}
                    />
                  )}
                </>
              ) : (
                <Empty>Select a subject to view its attendance detail.</Empty>
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
}

function SchedulePage() {
  const [entries, setEntries] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [month, setMonth] = useState(() => {
    const date = new Date();
    return new Date(date.getFullYear(), date.getMonth(), 1);
  });

  const [selectedDate, setSelectedDate] = useState(todayIso());

  useEffect(() => {
    let alive = true;

    async function loadSchedule() {
      setLoading(true);
      setError('');

      try {
        const data = await api('/student/schedule');

        if (alive) {
          setEntries(Array.isArray(data) ? data : []);
        }
      } catch (err) {
        if (alive) {
          setError(
            getErrorMessage(err, 'Unable to load your schedule.')
          );
        }
      } finally {
        if (alive) setLoading(false);
      }
    }

    loadSchedule();

    return () => {
      alive = false;
    };
  }, []);

  const dates = useMemo(() => {
    const map = {};
    const start = new Date(
      month.getFullYear(),
      month.getMonth(),
      1
    );
    const end = new Date(
      month.getFullYear(),
      month.getMonth() + 1,
      0
    );

    for (
      let date = new Date(start);
      date <= end;
      date.setDate(date.getDate() + 1)
    ) {
      const key = localIso(date);
      const dayOfWeek = ((date.getDay() + 6) % 7) + 1;

      map[key] = entries.filter(
        (entry) => Number(entry.dayOfWeek) === dayOfWeek
      );
    }

    return map;
  }, [month, entries]);

  const todays = dates[selectedDate] || [];

  const selectedDay = new Date(`${selectedDate}T00:00:00`);
  const monday = new Date(selectedDay);

  monday.setDate(
    selectedDay.getDate() - ((selectedDay.getDay() + 6) % 7)
  );

  const weekDates = Array.from({ length: 7 }, (_, index) => {
    const date = new Date(monday);
    date.setDate(monday.getDate() + index);
    return localIso(date);
  });

  const first = new Date(month.getFullYear(), month.getMonth(), 1);
  const count = new Date(
    month.getFullYear(),
    month.getMonth() + 1,
    0
  ).getDate();

  const offset = (first.getDay() + 6) % 7;

  const weekCount = weekDates.reduce((total, date) => {
    const day = new Date(`${date}T00:00:00`);
    const dayOfWeek = ((day.getDay() + 6) % 7) + 1;

    return (
      total +
      entries.filter(
        (entry) => Number(entry.dayOfWeek) === dayOfWeek
      ).length
    );
  }, 0);

  const timeSlots = [
    ...new Set(
      entries.map(
        (entry) => `${entry.startTime}|${entry.endTime}`
      )
    ),
  ].sort();

  return (
    <div>
      <PageTitle
        icon={CalendarDays}
        title="My Schedule"
        description="View your weekly timetable and upcoming classes."
        extra={
          <div className="flex items-center gap-2">
            <div className="join">
              <button
                type="button"
                className="join-item btn btn-sm"
                onClick={() => {
                  const date = new Date(`${selectedDate}T00:00:00`);
                  date.setDate(date.getDate() - 1);
                  setSelectedDate(localIso(date));
                }}
                aria-label="Previous day"
              >
                <ChevronLeft size={16} />
              </button>

              <span className="join-item btn btn-sm btn-ghost pointer-events-none">
                {dateLabel(selectedDate, {
                  weekday: 'short',
                  day: 'numeric',
                  month: 'short',
                })}
              </span>

              <button
                type="button"
                className="join-item btn btn-sm"
                onClick={() => {
                  const date = new Date(`${selectedDate}T00:00:00`);
                  date.setDate(date.getDate() + 1);
                  setSelectedDate(localIso(date));
                }}
                aria-label="Next day"
              >
                <ChevronRight size={16} />
              </button>
            </div>

            <button
              type="button"
              className="btn btn-outline btn-sm"
              onClick={() => setSelectedDate(todayIso())}
            >
              Today
            </button>
          </div>
        }
      />

      <ErrorBox>{error}</ErrorBox>

      {loading ? (
        <Loading />
      ) : (
        <>
          <div className="mb-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
            {[
              ['Classes selected day', todays.length],
              ['Classes this week', weekCount],
              [
                'Subjects',
                new Set(entries.map((entry) => entry.code)).size,
              ],
            ].map(([label, value]) => (
              <div
                key={label}
                className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm"
              >
                <p className="text-xs text-slate-500">{label}</p>
                <p className="mt-1 text-2xl font-extrabold">{value}</p>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 gap-4 xl:grid-cols-[minmax(280px,.8fr)_minmax(0,1.4fr)]">
            <Panel title="Calendar" icon={CalendarDays}>
              <div className="mb-3 flex items-center justify-between">
                <button
                  type="button"
                  className="btn btn-ghost btn-sm btn-square"
                  onClick={() =>
                    setMonth(
                      new Date(
                        month.getFullYear(),
                        month.getMonth() - 1,
                        1
                      )
                    )
                  }
                  aria-label="Previous month"
                >
                  <ChevronLeft size={18} />
                </button>

                <strong className="text-sm">
                  {month.toLocaleDateString(undefined, {
                    month: 'long',
                    year: 'numeric',
                  })}
                </strong>

                <button
                  type="button"
                  className="btn btn-ghost btn-sm btn-square"
                  onClick={() =>
                    setMonth(
                      new Date(
                        month.getFullYear(),
                        month.getMonth() + 1,
                        1
                      )
                    )
                  }
                  aria-label="Next month"
                >
                  <ChevronRight size={18} />
                </button>
              </div>

              <div className="grid grid-cols-7 gap-1 text-center text-[11px]">
                {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map(
                  (day) => (
                    <span
                      key={day}
                      className="py-2 font-semibold text-slate-400"
                    >
                      {day}
                    </span>
                  )
                )}

                {Array.from({ length: offset }, (_, index) => (
                  <span key={`blank-${index}`} />
                ))}

                {Array.from({ length: count }, (_, index) => {
                  const number = index + 1;
                  const date = `${month.getFullYear()}-${String(
                    month.getMonth() + 1
                  ).padStart(2, '0')}-${String(number).padStart(2, '0')}`;

                  const hasClasses = (dates[date] || []).length > 0;

                  return (
                    <button
                      type="button"
                      key={date}
                      onClick={() => setSelectedDate(date)}
                      className={`relative mx-auto grid h-9 w-9 place-items-center rounded-full text-xs ${
                        date === selectedDate
                          ? 'bg-blue-600 font-bold text-white'
                          : 'text-slate-700 hover:bg-blue-50'
                      }`}
                    >
                      {number}

                      {hasClasses && (
                        <i
                          className={`absolute bottom-1 h-1 w-1 rounded-full ${
                            date === selectedDate
                              ? 'bg-white'
                              : 'bg-blue-500'
                          }`}
                        />
                      )}
                    </button>
                  );
                })}
              </div>

              <p className="mt-4 border-t border-slate-100 pt-3 text-xs text-slate-500">
                Blue dots indicate scheduled class days.
              </p>
            </Panel>

            <Panel
              title={`Classes · ${dateLabel(selectedDate, {
                weekday: 'long',
                day: 'numeric',
                month: 'long',
              })}`}
              icon={Clock3}
            >
              {todays.length ? (
                <div className="divide-y divide-slate-100">
                  {todays.map((entry, index) => (
                    <div
                      key={
                        entry.id ||
                        `${entry.subject}-${entry.startTime}-${index}`
                      }
                      className="flex flex-wrap items-center gap-3 py-3"
                    >
                      <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-blue-50 text-blue-700">
                        <Clock3 size={19} />
                      </span>

                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-bold">
                          {entry.subject}
                        </p>

                        <p className="mt-1 text-xs text-slate-500">
                          {entry.code} · {entry.className} ·{' '}
                          {entry.teacher}
                        </p>

                        <p className="mt-1 flex flex-wrap gap-x-3 text-xs text-slate-500">
                          <span>
                            {entry.startTime}–{entry.endTime}
                          </span>

                          {entry.location && (
                            <span className="inline-flex items-center gap-1">
                              <MapPin size={12} />
                              {entry.location}
                            </span>
                          )}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <Empty>No classes are scheduled for this date.</Empty>
              )}
            </Panel>
          </div>

          <div className="mt-4">
            <Panel title="Weekly timetable" icon={CalendarDays}>
              {entries.length ? (
                <div className="overflow-x-auto">
                  <table className="table table-sm min-w-[700px]">
                    <thead>
                      <tr>
                        <th>Time</th>
                        {weekDates.map((date) => (
                          <th
                            key={date}
                            className={
                              date === selectedDate
                                ? 'bg-blue-50 text-blue-700'
                                : ''
                            }
                          >
                            {dateLabel(date, {
                              weekday: 'short',
                              day: 'numeric',
                            })}
                          </th>
                        ))}
                      </tr>
                    </thead>

                    <tbody>
                      {timeSlots.map((slot) => {
                        const [start, end] = slot.split('|');

                        return (
                          <tr key={slot}>
                            <th>
                              {start}–{end}
                            </th>

                            {weekDates.map((date) => {
                              const day = new Date(`${date}T00:00:00`);
                              const dayOfWeek =
                                ((day.getDay() + 6) % 7) + 1;

                              const list = entries.filter(
                                (entry) =>
                                  Number(entry.dayOfWeek) === dayOfWeek &&
                                  entry.startTime === start &&
                                  entry.endTime === end
                              );

                              return (
                                <td key={date}>
                                  {list.map((entry, index) => (
                                    <div
                                      key={
                                        entry.id ||
                                        `${entry.subject}-${index}`
                                      }
                                      className="mb-1 rounded-lg bg-blue-50 px-2 py-1.5 text-xs"
                                    >
                                      <strong>{entry.subject}</strong>
                                      <span className="block text-slate-500">
                                        {entry.location || entry.className}
                                      </span>
                                    </div>
                                  ))}
                                </td>
                              );
                            })}
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              ) : (
                <Empty>
                  No timetable entries have been published for your class yet.
                </Empty>
              )}
            </Panel>
          </div>
        </>
      )}
    </div>
  );
}

function ProfilePage({ user, onUserUpdate }) {
  const [profile, setProfile] = useState(null);

  const [form, setForm] = useState({
    fullName: '',
    email: '',
    phone: '',
  });

  const [editing, setEditing] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const [password, setPassword] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  });

  const [passwordBusy, setPasswordBusy] = useState(false);

  useEffect(() => {
    let alive = true;

    async function loadProfile() {
      setLoading(true);
      setError('');

      try {
        const data = await api('/student/profile');

        if (alive) {
          setProfile(data);

          setForm({
            fullName: data.fullName || '',
            email: data.email || '',
            phone: data.phone || '',
          });
        }
      } catch (err) {
        if (alive) {
          setError(
            getErrorMessage(err, 'Unable to load profile.')
          );
        }
      } finally {
        if (alive) setLoading(false);
      }
    }

    loadProfile();

    return () => {
      alive = false;
    };
  }, []);

  const save = async (event) => {
    event.preventDefault();
    setError('');
    setNotice('');

    if (form.phone && !/^[6-9]\d{9}$/.test(form.phone)) {
      setError('Enter a valid 10-digit mobile number.');
      return;
    }

    setSaving(true);

    try {
      const updated = await api('/student/profile', {
        method: 'PUT',
        body: form,
      });

      setProfile(updated);

      onUserUpdate?.({
        ...user,
        fullName: updated.fullName,
        email: updated.email,
      });

      setEditing(false);
      setNotice('Profile updated successfully.');
    } catch (err) {
      setError(
        getErrorMessage(err, 'Unable to update profile.')
      );
    } finally {
      setSaving(false);
    }
  };

  const changePassword = async (event) => {
    event.preventDefault();
    setError('');
    setNotice('');

    if (password.newPassword.length < 8) {
      setError('Use at least 8 characters for your new password.');
      return;
    }

    if (password.newPassword !== password.confirmPassword) {
      setError('New password and confirmation do not match.');
      return;
    }

    setPasswordBusy(true);

    try {
      await api('/student/change-password', {
        method: 'POST',
        body: password,
      });

      setPassword({
        currentPassword: '',
        newPassword: '',
        confirmPassword: '',
      });

      setNotice('Password changed successfully.');
    } catch (err) {
      setError(
        getErrorMessage(err, 'Unable to change password.')
      );
    } finally {
      setPasswordBusy(false);
    }
  };

  return (
    <div>
      <PageTitle
        icon={UserRound}
        title="My Profile"
        description="View and manage your personal, academic, and account information."
        extra={
          !loading && profile && (
            <button
              type="button"
              className="btn btn-primary btn-sm"
              onClick={() => {
                if (editing) {
                  setForm({
                    fullName: profile.fullName || '',
                    email: profile.email || '',
                    phone: profile.phone || '',
                  });
                }

                setEditing((value) => !value);
                setError('');
                setNotice('');
              }}
            >
              {editing ? 'Cancel editing' : 'Edit profile'}
            </button>
          )
        }
      />

      <ErrorBox>{error}</ErrorBox>

      {notice && (
        <div
          className="alert alert-success mb-4 py-2 text-sm"
          role="status"
        >
          <Check size={17} />
          {notice}
        </div>
      )}

      {loading ? (
        <Loading />
      ) : profile ? (
        <>
          <div className="grid grid-cols-1 gap-4 xl:grid-cols-[minmax(230px,.7fr)_minmax(0,1.5fr)]">
            <section className="rounded-2xl border border-blue-100 bg-gradient-to-b from-blue-50 to-white p-6 text-center shadow-sm">
              <div className="mx-auto grid h-28 w-28 place-items-center rounded-full border-4 border-white bg-blue-100 text-3xl font-extrabold text-blue-700 shadow">
                {(profile.fullName || user?.username || 'S')
                  .split(/\s+/)
                  .slice(0, 2)
                  .map((part) => part[0])
                  .join('')
                  .toUpperCase()}
              </div>

              <h3 className="mt-4 text-xl font-extrabold text-slate-900">
                {profile.fullName}
              </h3>

              <p className="mt-1 text-sm text-slate-600">
                {profile.course}
                {profile.semester
                  ? ` · Semester ${profile.semester}`
                  : ''}
              </p>

              <p className="mt-2 text-xs text-slate-500">
                Student ID · {profile.rollNo}
              </p>

              <span
                className={`badge mt-4 ${
                  profile.active ? 'badge-success' : 'badge-error'
                }`}
              >
                {profile.active ? 'Active account' : 'Inactive account'}
              </span>
            </section>

            <div className="space-y-4">
              <Panel title="Personal information" icon={UserRound}>
                {editing ? (
                  <form
                    onSubmit={save}
                    className="grid grid-cols-1 gap-3 sm:grid-cols-2"
                  >
                    <label className="form-control">
                      <span className="label-text mb-1 text-xs">
                        Full name
                      </span>
                      <input
                        className="input input-bordered input-sm"
                        required
                        maxLength={120}
                        value={form.fullName}
                        onChange={(event) =>
                          setForm({
                            ...form,
                            fullName: event.target.value,
                          })
                        }
                      />
                    </label>

                    <label className="form-control">
                      <span className="label-text mb-1 text-xs">
                        Email address
                      </span>
                      <input
                        className="input input-bordered input-sm"
                        type="email"
                        required
                        maxLength={254}
                        value={form.email}
                        onChange={(event) =>
                          setForm({
                            ...form,
                            email: event.target.value,
                          })
                        }
                      />
                    </label>

                    <label className="form-control">
                      <span className="label-text mb-1 text-xs">
                        Phone number
                      </span>
                      <input
                        className="input input-bordered input-sm"
                        inputMode="numeric"
                        maxLength={10}
                        value={form.phone}
                        onChange={(event) =>
                          setForm({
                            ...form,
                            phone: event.target.value
                              .replace(/\D/g, '')
                              .slice(0, 10),
                          })
                        }
                      />
                      <span className="label-text-alt mt-1">
                        Optional · 10 digit Indian mobile
                      </span>
                    </label>

                    <div className="flex items-end">
                      <button
                        type="submit"
                        disabled={saving}
                        className="btn btn-primary btn-sm"
                      >
                        {saving ? 'Saving…' : 'Save changes'}
                      </button>
                    </div>
                  </form>
                ) : (
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                    {[
                      [UserRound, 'Full name', profile.fullName],
                      [Mail, 'Email address', profile.email],
                      [
                        Phone,
                        'Phone number',
                        profile.phone || 'Not provided',
                      ],
                      [ShieldCheck, 'Roll number', profile.rollNo],
                    ].map(([Icon, label, value]) => (
                      <div
                        key={label}
                        className="flex min-w-0 items-center gap-3 rounded-xl bg-slate-50 p-3"
                      >
                        <Icon
                          size={17}
                          className="shrink-0 text-blue-600"
                        />
                        <span className="min-w-0 flex-1 text-xs text-slate-500">
                          {label}
                        </span>
                        <strong className="max-w-[55%] truncate text-right text-xs text-slate-800">
                          {value || '—'}
                        </strong>
                      </div>
                    ))}
                  </div>
                )}
              </Panel>

              <Panel title="Academic information" icon={GraduationCap}>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {[
                    ['Course', profile.course],
                    ['Department', profile.department],
                    [
                      'Semester',
                      profile.semester
                        ? `Semester ${profile.semester}`
                        : 'Not recorded',
                    ],
                    [
                      'Class / section',
                      [profile.className, profile.section]
                        .filter(Boolean)
                        .join(' · ') || '—',
                    ],
                  ].map(([label, value]) => (
                    <div
                      key={label}
                      className="flex items-center justify-between gap-3 rounded-xl bg-slate-50 p-3"
                    >
                      <span className="text-xs text-slate-500">
                        {label}
                      </span>
                      <strong className="text-right text-xs text-slate-800">
                        {value || '—'}
                      </strong>
                    </div>
                  ))}
                </div>
              </Panel>
            </div>
          </div>

          <div className="mt-4">
            <Panel
              title="Account security · Change password"
              icon={LockKeyhole}
            >
              <form
                onSubmit={changePassword}
                className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4"
              >
                <label className="form-control">
                  <span className="label-text mb-1 text-xs">
                    Current password
                  </span>
                  <input
                    className="input input-bordered input-sm"
                    type="password"
                    autoComplete="current-password"
                    required
                    value={password.currentPassword}
                    onChange={(event) =>
                      setPassword({
                        ...password,
                        currentPassword: event.target.value,
                      })
                    }
                  />
                </label>

                <label className="form-control">
                  <span className="label-text mb-1 text-xs">
                    New password
                  </span>
                  <input
                    className="input input-bordered input-sm"
                    type="password"
                    autoComplete="new-password"
                    minLength={8}
                    required
                    value={password.newPassword}
                    onChange={(event) =>
                      setPassword({
                        ...password,
                        newPassword: event.target.value,
                      })
                    }
                  />
                </label>

                <label className="form-control">
                  <span className="label-text mb-1 text-xs">
                    Confirm new password
                  </span>
                  <input
                    className="input input-bordered input-sm"
                    type="password"
                    autoComplete="new-password"
                    minLength={8}
                    required
                    value={password.confirmPassword}
                    onChange={(event) =>
                      setPassword({
                        ...password,
                        confirmPassword: event.target.value,
                      })
                    }
                  />
                </label>

                <div className="flex items-end">
                  <button
                    type="submit"
                    disabled={passwordBusy}
                    className="btn btn-primary btn-sm gap-2"
                  >
                    <KeyRound size={15} />
                    {passwordBusy ? 'Updating…' : 'Change password'}
                  </button>
                </div>
              </form>

              <p className="mt-3 text-xs text-slate-500">
                Use at least 8 characters. Your current password is
                required to authorize the change.
              </p>
            </Panel>
          </div>
        </>
      ) : (
        <Empty>Profile information is not available.</Empty>
      )}
    </div>
  );
}

export default function StudentPortal({ view, user, onUserUpdate }) {
  if (view === 'attendance') return <AttendancePage />;
  if (view === 'history') return <AttendancePage historyOnly />;
  if (view === 'reports') return <AttendancePage historyOnly reportOnly />;
  if (view === 'subject-wise') return <SubjectsPage />;
  if (view === 'schedule') return <SchedulePage />;
  if (view === 'profile') {
    return (
      <ProfilePage
        user={user}
        onUserUpdate={onUserUpdate}
      />
    );
  }

  return null;
}
