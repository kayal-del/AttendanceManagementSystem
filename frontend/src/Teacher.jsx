import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ResponsiveContainer,
  CartesianGrid,
  XAxis,
  YAxis,
  Tooltip,
  Legend,
  LineChart,
  Line,
} from 'recharts';
import {
  ArrowDownToLine, ArrowRight, BarChart3, BookOpen, CalendarDays, Check, CheckCircle2,
  ChevronLeft, ChevronRight, Clock3, FileClock, FileText, GraduationCap, KeyRound, ListChecks,
  LoaderCircle, LockKeyhole, MapPin, Pencil, Search, ShieldCheck, Users, X, XCircle,
} from 'lucide-react';
import { api } from './api';

const todayISO = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
const localISO = (d) => [d.getFullYear(), String(d.getMonth() + 1).padStart(2, '0'), String(d.getDate()).padStart(2, '0')].join('-');
const dateLabel = (value, options = { day: 'numeric', month: 'short', year: 'numeric' }) => value ? new Date(`${value.slice(0, 10)}T00:00:00`).toLocaleDateString(undefined, options) : '—';
const timeLabel = (value) => value?.slice(0, 5) || '—';
const cx = (...parts) => parts.filter(Boolean).join(' ');
const params = (values) => { const q = new URLSearchParams(); Object.entries(values).forEach(([k, v]) => { if (v !== '' && v !== null && v !== undefined) q.set(k, v); }); return q.toString(); };
const Card = ({ title, icon: Icon, action, children, className = '' }) => <section className={cx('min-w-0 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm sm:p-5', className)}>
  <div className="mb-4 flex items-center justify-between gap-3"><h2 className="flex items-center gap-2 text-sm font-extrabold text-slate-900"><Icon size={18} className="text-blue-600" />{title}</h2>{action}</div>{children}
</section>;
const PageTitle = ({ title, description, icon: Icon, right }) => <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
  <div className="flex items-center gap-3"><span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-blue-100 text-blue-700"><Icon size={24} /></span><div><h1 className="text-2xl font-extrabold tracking-tight text-slate-950">{title}</h1><p className="mt-1 text-sm text-slate-600">{description}</p></div></div>{right}
</div>;
const Alert = ({ children, type = 'error' }) => <div role={type === 'error' ? 'alert' : 'status'} className={cx('mb-4 rounded-xl px-4 py-3 text-sm', type === 'error' ? 'bg-rose-50 text-rose-700' : 'bg-emerald-50 text-emerald-700')}>{children}</div>;
const Loading = ({ label = 'Loading data…' }) => <div className="grid min-h-44 place-items-center text-sm text-slate-500"><span className="inline-flex items-center gap-2"><LoaderCircle size={18} className="animate-spin" />{label}</span></div>;
const Empty = ({ children }) => <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50/70 px-4 py-9 text-center text-sm text-slate-500">{children}</div>;
const Stat = ({ title, value, detail, icon: Icon, tone = 'blue' }) => {
  const tones = { blue: 'bg-blue-50 text-blue-700 ring-blue-100', green: 'bg-emerald-50 text-emerald-700 ring-emerald-100', violet: 'bg-violet-50 text-violet-700 ring-violet-100', amber: 'bg-amber-50 text-amber-700 ring-amber-100', rose: 'bg-rose-50 text-rose-700 ring-rose-100' };
  return <div className="flex min-w-0 items-center gap-3 rounded-2xl border border-slate-200/70 bg-white p-4 shadow-sm"><span className={cx('grid h-12 w-12 shrink-0 place-items-center rounded-xl ring-1', tones[tone])}><Icon size={22} /></span><div className="min-w-0"><p className="truncate text-xs font-medium text-slate-500">{title}</p><p className="mt-1 truncate text-2xl font-extrabold tracking-tight text-slate-950">{value ?? '—'}</p>{detail && <p className="mt-0.5 truncate text-xs text-slate-500">{detail}</p>}</div></div>;
};
const Status = ({ value }) => <span className={cx('badge badge-sm gap-1 border-0 font-semibold', value === 'ABSENT' ? 'bg-rose-100 text-rose-700' : 'bg-emerald-100 text-emerald-700')}>
  {value === 'ABSENT' ? <XCircle size={12} /> : <CheckCircle2 size={12} />}{value === 'ABSENT' ? 'Absent' : 'Present'}
</span>;
function Pager({ data, onPage, onSize, sizes = [10, 20, 50] }) {
  const page = data?.page || 0, pages = data?.totalPages || 0, size = data?.size || 10, total = data?.totalItems || 0;
  return <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-3 text-xs text-slate-500"><span>{total ? `Showing ${page * size + 1}–${Math.min((page + 1) * size, total)} of ${total}` : 'No records'} </span><div className="flex items-center gap-2"><label className="flex items-center gap-2">Rows <select className="select select-bordered select-xs" value={size} onChange={(e) => onSize(Number(e.target.value))}>{sizes.map((s) => <option key={s}>{s}</option>)}</select></label><button className="btn btn-square btn-xs btn-ghost" aria-label="Previous page" disabled={page <= 0} onClick={() => onPage(page - 1)}><ChevronLeft size={16} /></button><span className="min-w-16 text-center">{pages ? `${page + 1} / ${pages}` : '0 / 0'}</span><button className="btn btn-square btn-xs btn-ghost" aria-label="Next page" disabled={page + 1 >= pages} onClick={() => onPage(page + 1)}><ChevronRight size={16} /></button></div></div>;
}
function DataTable({ children, minWidth = '700px' }) { return <div className="overflow-x-auto"><table className="table table-sm" style={{ minWidth }}>{children}</table></div>; }
function downloadCsv(filename, columns, rows) {
  const quote = (v) => `"${String(v ?? '').replaceAll('"', '""')}"`;
  const csv = [columns.map(quote).join(','), ...rows.map((row) => row.map(quote).join(','))].join('\r\n');
  const url = URL.createObjectURL(new Blob(['\ufeff', csv], { type: 'text/csv;charset=utf-8' }));
  const link = document.createElement('a'); link.href = url; link.download = filename; link.click(); URL.revokeObjectURL(url);
}
async function fetchAllRecords(filters) {
  const first = await api(`/teacher/records?${params({ ...filters, page: 0, size: 100 })}`);
  const rows = [...first.items];
  for (let page = 1; page < first.totalPages; page++) {
    const next = await api(`/teacher/records?${params({ ...filters, page, size: 100 })}`);
    rows.push(...next.items);
  }
  return rows;
}
function useTeacherClasses() {
  const [classes, setClasses] = useState([]), [error, setError] = useState(''), [loading, setLoading] = useState(true);
  const refresh = useCallback(() => { setLoading(true); return api('/teacher/classes').then((x) => { setClasses(x); setError(''); }).catch((e) => setError(e.message)).finally(() => setLoading(false)); }, []);
  useEffect(() => { refresh(); }, [refresh]);
  return { classes, error, loading, refresh };
}
function useAssignments() {
  const [assignments, setAssignments] = useState([]), [error, setError] = useState(''), [loading, setLoading] = useState(true);
  useEffect(() => { api('/teacher/assignments').then(setAssignments).catch((e) => setError(e.message)).finally(() => setLoading(false)); }, []);
  return { assignments, error, loading };
}
function AttendanceChart({ trend = [], compact = false }) {
  if (!trend.length) {
    return (
      <Empty>
        No attendance records are available for this date range.
      </Empty>
    );
  }

  const data = trend.map((item) => ({
    ...item,
    dateLabel: dateLabel(item.date, {
      day: 'numeric',
      month: 'short',
    }),
  }));

  return (
    <div className="w-full">
      <div className={compact ? 'h-52 w-full' : 'h-72 w-full'}>
        <ResponsiveContainer width="100%" height="100%">
          <LineChart
            data={data}
            margin={{ top: 10, right: 12, left: -18, bottom: 4 }}
          >
            <CartesianGrid
              strokeDasharray="3 3"
              vertical={false}
              stroke="#e8edf5"
            />

            <XAxis
              dataKey="dateLabel"
              tick={{ fill: '#64748b', fontSize: 11 }}
              axisLine={false}
              tickLine={false}
              minTickGap={18}
            />

            <YAxis
              allowDecimals={false}
              tick={{ fill: '#64748b', fontSize: 11 }}
              axisLine={false}
              tickLine={false}
            />

            <Tooltip
              contentStyle={{
                borderRadius: '12px',
                border: '1px solid #e2e8f0',
                fontSize: '12px',
              }}
            />

            <Legend wrapperStyle={{ fontSize: '12px' }} />

            <Line
              type="monotone"
              dataKey="present"
              name="Present"
              stroke="#10b981"
              strokeWidth={3}
              dot={{ r: 3 }}
              activeDot={{ r: 6 }}
            />

            <Line
              type="monotone"
              dataKey="absent"
              name="Absent"
              stroke="#f43f5e"
              strokeWidth={3}
              dot={{ r: 3 }}
              activeDot={{ r: 6 }}
            />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}

function TeacherDashboard({ user, onNavigate }) {
  const { classes, error: classError, loading: classesLoading } = useTeacherClasses();
  const { assignments, error: assignmentError } = useAssignments();
  const [schedule, setSchedule] = useState([]), [report, setReport] = useState(null), [error, setError] = useState(''), [loading, setLoading] = useState(true);
  const [period, setPeriod] = useState('monthly'), [from, setFrom] = useState(''), [to, setTo] = useState('');
  const greeting = new Date().getHours() < 12 ? 'Good morning' : new Date().getHours() < 17 ? 'Good afternoon' : 'Good evening';
  const loadReport = useCallback(() => {
    const now = new Date(), defaultFrom = new Date(now.getFullYear(), now.getMonth(), 1);
    const start = from || (period === 'weekly' ? new Date(now.getTime() - 6 * 86400000).toLocaleDateString('en-CA') : defaultFrom.toLocaleDateString('en-CA'));
    const end = to || todayISO();
    setLoading(true);
    return Promise.all([api(`/teacher/reports?${params({ from: start, to: end, page: 0, size: 5 })}`), api('/teacher/schedule')])
      .then(([r, s]) => { setReport(r); setSchedule(s); setError(''); }).catch((e) => setError(e.message)).finally(() => setLoading(false));
  }, [period, from, to]);
  useEffect(() => { loadReport(); window.addEventListener('attendance:updated', loadReport); return () => window.removeEventListener('attendance:updated', loadReport); }, [loadReport]);
  const uniqueClasses = [...new Map(classes.map((c) => [c.classId, c])).values()];
  const totalStudents = uniqueClasses.reduce((n, c) => n + c.studentCount, 0);
  const days = Array.from({ length: 7 }, (_, i) => { const d = new Date(); d.setDate(d.getDate() + i); return d; });
  const nextClasses = days.flatMap((d) => schedule.filter((s) => s.dayOfWeek === ((d.getDay() + 6) % 7) + 1).map((s) => ({ ...s, date: d })))
    .filter((s) => s.date.toDateString() !== new Date().toDateString() || s.startTime >= `${String(new Date().getHours()).padStart(2, '0')}:${String(new Date().getMinutes()).padStart(2, '0')}`)
    .sort((a, b) => a.date - b.date || a.startTime.localeCompare(b.startTime)).slice(0, 4);
  return <>
    <div className="mb-5 flex flex-wrap items-end justify-between gap-3 rounded-2xl border border-blue-100 bg-gradient-to-r from-blue-50 to-white p-5"><div><p className="text-xs font-bold uppercase tracking-widest text-blue-700">Teacher overview</p><h1 className="mt-1 text-2xl font-extrabold tracking-tight text-slate-950">{greeting}, {(user?.fullName || user?.username || 'Teacher').split(/\s+/)[0]}! <span aria-hidden="true">👋</span></h1><p className="mt-1 text-sm text-slate-600">Your classes, attendance activity and upcoming sessions.</p></div><button className="btn btn-sm border-blue-100 bg-white text-blue-700" onClick={() => onNavigate('my-schedule')}><CalendarDays size={16} />{new Date().toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'short', year: 'numeric' })}</button></div>
    {(error || classError || assignmentError) && <Alert>{error || classError || assignmentError}</Alert>}
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4"><Stat title="My classes" value={classesLoading ? '…' : uniqueClasses.length} detail="Assigned class sections" icon={BookOpen} /><Stat title="Total students" value={classesLoading ? '…' : totalStudents} detail="Active students in my classes" icon={Users} tone="green" /><Stat title="Attendance sessions" value={loading ? '…' : report?.totalSessions ?? 0} detail="Sessions recorded by you" icon={CheckCircle2} tone="amber" /><Stat title="Overall attendance" value={loading ? '…' : `${report?.attendancePercentage ?? 0}%`} detail={`${report?.present ?? 0} present of ${report?.totalStudents ?? 0} records`} icon={BarChart3} tone="violet" /></div>
    <div className="mt-4 grid grid-cols-1 gap-4 xl:grid-cols-2">
      <Card title="Attendance overview" icon={BarChart3} action={<div className="join"><button className={cx('join-item btn btn-xs', period === 'weekly' ? 'btn-primary' : 'btn-ghost')} onClick={() => setPeriod('weekly')}>7 days</button><button className={cx('join-item btn btn-xs', period === 'monthly' ? 'btn-primary' : 'btn-ghost')} onClick={() => setPeriod('monthly')}>This month</button></div>}>
        {loading ? <Loading /> : <><div className="mb-3 flex flex-wrap items-center gap-2"><input aria-label="From date" type="date" className="input input-bordered input-xs" value={from} onChange={(e) => setFrom(e.target.value)} /><span className="text-xs text-slate-400">to</span><input aria-label="To date" type="date" className="input input-bordered input-xs" value={to} onChange={(e) => setTo(e.target.value)} /><button className="btn btn-primary btn-xs" onClick={loadReport}>Apply</button></div><AttendanceChart trend={report?.trend} compact /></>}
      </Card>
      <Card title="Upcoming classes" icon={CalendarDays} action={<button className="btn btn-ghost btn-xs text-blue-700" onClick={() => onNavigate('my-schedule')}>Full schedule <ArrowRight size={13} /></button>}>
        {loading ? <Loading /> : nextClasses.length ? <div className="divide-y divide-slate-100">{nextClasses.map((s, i) => <div key={`${s.id}-${s.date.toISOString()}`} className="flex items-center gap-3 py-3"><div className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-blue-50 text-blue-700"><span className="text-lg font-bold leading-none">{s.date.getDate()}</span><span className="text-[9px] uppercase">{s.date.toLocaleDateString(undefined, { month: 'short' })}</span></div><div className="min-w-0 flex-1"><p className="truncate text-sm font-bold text-slate-800">{s.subject} · {s.className}</p><p className="mt-1 flex flex-wrap gap-x-3 text-xs text-slate-500"><span>{timeLabel(s.startTime)}–{timeLabel(s.endTime)}</span>{s.location && <span className="inline-flex items-center gap-1"><MapPin size={12} />{s.location}</span>}</p></div><span className="badge badge-ghost badge-sm">{i === 0 ? 'Next' : 'Upcoming'}</span></div>)}</div> : <Empty>No upcoming sessions are scheduled.</Empty>}
      </Card>
      <Card title="My class assignments" icon={GraduationCap} action={<button className="btn btn-ghost btn-xs text-blue-700" onClick={() => onNavigate('my-classes')}>View all <ArrowRight size={13} /></button>}>
        {classesLoading ? <Loading /> : classes.length ? <div className="divide-y divide-slate-100">{classes.slice(0, 5).map((c) => <button key={c.assignmentId} onClick={() => onNavigate('my-classes')} className="flex w-full items-center justify-between gap-3 py-3 text-left hover:bg-slate-50"><span className="min-w-0"><strong className="block truncate text-sm text-slate-800">{c.className}</strong><small className="text-xs text-slate-500">{c.subject} ({c.code})</small></span><span className="text-right text-xs text-slate-600">{c.studentCount} students<br /><b>{c.attendancePercentage}% attended</b></span></button>)}</div> : <Empty>No active assignments found.</Empty>}
      </Card>
      <Card title="Recent attendance sessions" icon={FileClock} action={<button className="btn btn-ghost btn-xs text-blue-700" onClick={() => onNavigate('attendance-records')}>View records <ArrowRight size={13} /></button>}>
        {loading ? <Loading /> : report?.records?.items?.length ? <div className="divide-y divide-slate-100">{report.records.items.slice(0, 5).map((r) => <button key={r.sheetId} onClick={() => onNavigate('attendance-records')} className="flex w-full items-center justify-between gap-3 py-3 text-left hover:bg-slate-50"><span className="min-w-0"><strong className="block truncate text-sm text-slate-800">{r.className} · {r.subject}</strong><small className="text-xs text-slate-500">{dateLabel(r.date)} · Session {r.sessionNo}</small></span><span className="text-right text-xs"><b className="block text-slate-800">{r.attendancePercentage}%</b><small className="text-slate-500">{r.present} present · {r.absent} absent</small></span></button>)}</div> : <Empty>No attendance sessions have been recorded yet.</Empty>}
      </Card>
    </div>
  </>;
}

function MarkAttendance({ onNavigate }) {
  const { assignments, error: assignmentError, loading: assignmentLoading } = useAssignments();
  const [assignmentId, setAssignmentId] = useState(() => sessionStorage.getItem('teacher:assignmentId') || ''), [date, setDate] = useState(todayISO()), [sessionNo, setSessionNo] = useState('1');
  const [students, setStudents] = useState([]), [statuses, setStatuses] = useState({}), [sheetId, setSheetId] = useState(null), [search, setSearch] = useState('');
  const [loading, setLoading] = useState(false), [saving, setSaving] = useState(false), [error, setError] = useState(''), [message, setMessage] = useState('');
  const current = assignments.find((a) => String(a.id) === String(assignmentId));
  useEffect(() => { if (!assignments.some((a) => String(a.id) === assignmentId) && assignments.length) setAssignmentId(String(assignments[0].id)); }, [assignments, assignmentId]);
  const load = useCallback(async () => {
    if (!current || !date || !sessionNo) { setStudents([]); setStatuses({}); setSheetId(null); return; }
    setLoading(true); setError('');
    try {
      const roster = await api(`/teacher/classes/${current.classId}/students`);
      const query = params({ classId: current.classId, subjectId: current.subjectId, date, sessionNo });
      const sheet = await api(`/teacher/attendance?${query}`);
      const next = Object.fromEntries(roster.map((s) => [s.id, '']));
      if (sheet) sheet.entries.forEach((e) => { if (Object.hasOwn(next, e.studentId)) next[e.studentId] = e.status === 'ABSENT' ? 'ABSENT' : 'PRESENT'; });
      setStudents(roster); setStatuses(next); setSheetId(sheet?.sheetId || null); setMessage('');
    } catch (e) { setError(e.message); setStudents([]); }
    finally { setLoading(false); }
  }, [current, date, sessionNo]);
  useEffect(() => { load(); }, [load]);
  const filtered = students.filter((s) => `${s.fullName} ${s.rollNo}`.toLowerCase().includes(search.toLowerCase()));
  const present = Object.values(statuses).filter((s) => s === 'PRESENT').length, absent = Object.values(statuses).filter((s) => s === 'ABSENT').length;
  const setAll = (status) => setStatuses(Object.fromEntries(students.map((s) => [s.id, status])));
  const submit = async () => {
    if (!current || !students.length) return;
    if (!Number.isInteger(Number(sessionNo)) || Number(sessionNo) < 1 || Number(sessionNo) > 99) { setError('Session number must be between 1 and 99.'); return; }
    if (Object.keys(statuses).length !== students.length || Object.values(statuses).some((s) => !['PRESENT', 'ABSENT'].includes(s))) { setError('Choose Present or Absent for every active student before submitting.'); return; }
    setSaving(true); setError(''); setMessage('');
    const entries = students.map((s) => ({ studentId: s.id, status: statuses[s.id] }));
    try {
      if (sheetId) await api(`/teacher/attendance/${sheetId}`, { method: 'PUT', body: { entries } });
      else await api('/teacher/attendance', { method: 'POST', body: { classId: current.classId, subjectId: current.subjectId, date, sessionNo: Number(sessionNo), entries } });
      setMessage('Attendance saved. Reports and attendance records will show the updated session.');
      await load(); window.dispatchEvent(new Event('attendance:updated'));
    } catch (e) { setError(e.message); if (e.message?.toLowerCase().includes('already submitted')) await load(); }
    finally { setSaving(false); }
  };
  return <>
    <PageTitle title="Mark Attendance" description="Select an assigned class and record each student as Present or Absent." icon={CheckCircle2} />
    {assignmentError && <Alert>{assignmentError}</Alert>}{error && <Alert>{error}</Alert>}{message && <Alert type="success">{message}</Alert>}
    <Card title="Session details" icon={CalendarDays}>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <label className="form-control"><span className="label-text mb-1 text-xs font-semibold">Assigned class / subject</span><select className="select select-bordered select-sm" value={assignmentId} onChange={(e) => { setAssignmentId(e.target.value); sessionStorage.setItem('teacher:assignmentId', e.target.value); }} disabled={assignmentLoading}><option value="">Select assignment</option>{assignments.map((a) => <option key={a.id} value={a.id}>{a.className} · {a.subject}</option>)}</select></label>
        <label className="form-control"><span className="label-text mb-1 text-xs font-semibold">Date</span><input type="date" max={todayISO()} className="input input-bordered input-sm" value={date} onChange={(e) => setDate(e.target.value)} /></label>
        <label className="form-control"><span className="label-text mb-1 text-xs font-semibold">Lecture / session number</span><input type="number" min="1" max="99" step="1" className="input input-bordered input-sm" value={sessionNo} onChange={(e) => setSessionNo(e.target.value)} /></label>
        <div className="flex items-end"><button className="btn btn-outline btn-sm w-full" onClick={() => onNavigate('my-schedule')}><CalendarDays size={15} />View schedule</button></div>
      </div>
      {current && <p className="mt-3 rounded-xl bg-blue-50 px-3 py-2 text-xs font-medium text-blue-800">{current.className} · {current.subject} · {dateLabel(date)} · Session {sessionNo}</p>}
    </Card>
    <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3"><Stat title="Students" value={students.length} icon={Users} /><Stat title="Present" value={present} detail={students.length ? `${(present * 100 / students.length).toFixed(1)}%` : 'No students'} icon={Check} tone="green" /><Stat title="Absent" value={absent} detail={students.length ? `${(absent * 100 / students.length).toFixed(1)}%` : 'No students'} icon={X} tone="rose" /></div>
    <div className="mt-4 grid grid-cols-1 gap-4 xl:grid-cols-[minmax(0,1.65fr)_minmax(260px,.65fr)]">
      <Card title={`Student list (${students.length})`} icon={Users} action={<label className="input input-bordered input-sm flex max-w-xs items-center gap-2"><Search size={15} className="text-slate-400" /><input aria-label="Search student" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Name or roll number" className="grow" /></label>}>
        {loading ? <Loading /> : students.length ? <><div className="mb-3 flex flex-wrap items-center justify-between gap-2"><span className="text-xs text-slate-500">Mark every student once. Existing sessions can be edited.</span><div className="flex gap-2"><button className="btn btn-xs btn-outline border-emerald-200 text-emerald-700" onClick={() => setAll('PRESENT')}>Mark all present</button><button className="btn btn-xs btn-outline border-rose-200 text-rose-700" onClick={() => setAll('ABSENT')}>Mark all absent</button></div></div><DataTable minWidth="630px"><thead><tr><th>Roll number</th><th>Student name</th><th className="text-center">Present</th><th className="text-center">Absent</th></tr></thead><tbody>{filtered.map((s) => <tr key={s.id}><td className="font-medium">{s.rollNo}</td><td>{s.fullName}</td>{['PRESENT', 'ABSENT'].map((status) => <td key={status} className="text-center"><input type="radio" className={cx('radio radio-sm', status === 'PRESENT' ? 'radio-success' : 'radio-error')} name={`att-${s.id}`} aria-label={`${status} for ${s.fullName}`} checked={statuses[s.id] === status} onChange={() => setStatuses((old) => ({ ...old, [s.id]: status }))} /></td>)}</tr>)}</tbody></DataTable>{!filtered.length && <div className="py-5"><Empty>No students match your search.</Empty></div>}<div className="mt-4 flex flex-wrap items-center justify-between gap-3"><span className="text-xs text-slate-500">{Object.values(statuses).filter(Boolean).length} of {students.length} marked</span><button className="btn btn-primary btn-sm" disabled={saving || !students.length || Object.values(statuses).some((s) => !s)} onClick={submit}>{saving ? <LoaderCircle size={16} className="animate-spin" /> : <CheckCircle2 size={16} />}{saving ? 'Saving…' : sheetId ? 'Update attendance' : 'Submit attendance'}</button></div></> : <Empty>{current ? 'No active students are assigned to this class.' : 'Choose an assigned class to load its student roster.'}</Empty>}
      </Card>
      <div className="space-y-4"><Card title="Session summary" icon={BarChart3}>{students.length ? <div className="space-y-4"><div className="text-center"><strong className="text-4xl font-extrabold text-slate-900">{students.length ? ((present / students.length) * 100).toFixed(1) : 0}%</strong><p className="text-xs text-slate-500">present in this session</p></div><div className="h-2 overflow-hidden rounded-full bg-rose-100"><div className="h-full rounded-full bg-emerald-500" style={{ width: `${students.length ? present * 100 / students.length : 0}%` }} /></div><div className="flex justify-between text-xs"><span className="text-emerald-700">{present} present</span><span className="text-rose-700">{absent} absent</span></div></div> : <Empty>Session summary appears when students load.</Empty>}</Card><Card title="Marking guidance" icon={ShieldCheck}><ul className="space-y-2 text-xs leading-relaxed text-slate-600"><li>Only your assigned class and subject can be selected.</li><li>Choose Present or Absent for every active student.</li><li>Duplicate session submissions are blocked by the server.</li><li>You can update a saved session; changes are recorded in the audit log.</li></ul></Card></div>
    </div>
  </>;
}

function MyClasses({ onNavigate }) {
  const { classes, error, loading } = useTeacherClasses();
  const [query, setQuery] = useState(''), [selected, setSelected] = useState(null), [roster, setRoster] = useState([]), [rosterLoading, setRosterLoading] = useState(false), [page, setPage] = useState(0), [size, setSize] = useState(8);
  const filtered = classes.filter((c) => `${c.className} ${c.subject} ${c.code}`.toLowerCase().includes(query.toLowerCase()));
  const pageData = { items: filtered.slice(page * size, (page + 1) * size), page, size, totalItems: filtered.length, totalPages: Math.ceil(filtered.length / size) };
  const showStudents = async (c) => { setSelected(c); setRosterLoading(true); try { const data = await api(`/teacher/students?${params({ classId: c.classId, subjectId: c.subjectId, page: 0, size: 100 })}`); setRoster(data.items); } catch { setRoster([]); } finally { setRosterLoading(false); } };
  return <>
    <PageTitle title="My Classes" description="Review assigned class and subject sections, student counts and attendance progress." icon={Users} />{error && <Alert>{error}</Alert>}
    <div className="mb-4 grid grid-cols-1 gap-3 sm:grid-cols-3"><Stat title="Class assignments" value={loading ? '…' : classes.length} icon={BookOpen} /><Stat title="Unique class sections" value={loading ? '…' : new Set(classes.map((c) => c.classId)).size} icon={GraduationCap} tone="green" /><Stat title="Students across classes" value={[...new Map(classes.map((c) => [c.classId, c.studentCount])).values()].reduce((a, b) => a + b, 0)} icon={Users} tone="violet" /></div>
    <Card title="Assigned classes and subjects" icon={ListChecks} action={<label className="input input-bordered input-sm flex max-w-sm items-center gap-2"><Search size={15} className="text-slate-400" /><input className="grow" aria-label="Search classes" placeholder="Search class or subject" value={query} onChange={(e) => { setQuery(e.target.value); setPage(0); }} /></label>}>
      {loading ? <Loading /> : classes.length ? <><div className="grid grid-cols-1 gap-3 lg:grid-cols-2">{pageData.items.map((c) => <article key={c.assignmentId} className="rounded-2xl border border-slate-200 bg-gradient-to-br from-white to-blue-50/40 p-4 transition hover:-translate-y-0.5 hover:border-blue-200 hover:shadow-md"><div className="flex items-start justify-between gap-3"><div className="flex min-w-0 items-center gap-3"><span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-blue-100 text-blue-700"><BookOpen size={21} /></span><div className="min-w-0"><h3 className="truncate font-extrabold text-slate-900">{c.className}</h3><p className="mt-1 truncate text-xs text-slate-500">{c.subject} · {c.code}</p></div></div><span className="badge badge-success badge-sm">Assigned</span></div><div className="mt-4 grid grid-cols-3 gap-2"><div className="rounded-xl bg-white/80 p-3"><b className="block text-lg">{c.studentCount}</b><small className="text-[10px] text-slate-500">Students</small></div><div className="rounded-xl bg-white/80 p-3"><b className="block text-lg">{c.sessions}</b><small className="text-[10px] text-slate-500">Sessions</small></div><div className="rounded-xl bg-white/80 p-3"><b className="block text-lg">{c.attendancePercentage}%</b><small className="text-[10px] text-slate-500">Attendance</small></div></div><progress className="progress progress-primary mt-3 h-2 w-full" value={c.attendancePercentage} max="100" /><div className="mt-3 flex flex-wrap gap-2"><button className="btn btn-sm btn-outline border-blue-200 text-blue-700" onClick={() => showStudents(c)}><Users size={15} />Students</button><button className="btn btn-sm btn-primary" onClick={() => { sessionStorage.setItem('teacher:assignmentId', String(c.assignmentId)); onNavigate('mark-attendance'); }}><CheckCircle2 size={15} />Mark attendance</button></div></article>)}</div>{!filtered.length && <Empty>No matching assignments.</Empty>}<Pager data={pageData} onPage={setPage} onSize={(n) => { setSize(n); setPage(0); }} /></> : <Empty>No classes have been assigned to your teacher account.</Empty>}
    </Card>
    {selected && <Modal title={`Students · ${selected.className}`} onClose={() => setSelected(null)}><p className="mb-3 text-xs text-slate-500">{selected.subject} ({selected.code})</p>{rosterLoading ? <Loading /> : roster.length ? <DataTable minWidth="470px"><thead><tr><th>Roll number</th><th>Name</th><th>Email</th></tr></thead><tbody>{roster.map((s) => <tr key={s.id}><td>{s.rollNo}</td><td>{s.fullName}</td><td>{s.email || '—'}</td></tr>)}</tbody></DataTable> : <Empty>No active students found.</Empty>}</Modal>}
  </>;
}

function SchedulePage() {
  const [entries, setEntries] = useState([]), [error, setError] = useState(''), [loading, setLoading] = useState(true);
  const [weekOffset, setWeekOffset] = useState(0), [selectedDate, setSelectedDate] = useState(todayISO()), [monthOffset, setMonthOffset] = useState(0);
  useEffect(() => { api('/teacher/schedule').then(setEntries).catch((e) => setError(e.message)).finally(() => setLoading(false)); }, []);
  const monday = new Date(); monday.setHours(0, 0, 0, 0); monday.setDate(monday.getDate() - ((monday.getDay() + 6) % 7) + weekOffset * 7);
  const week = Array.from({ length: 7 }, (_, i) => { const d = new Date(monday); d.setDate(monday.getDate() + i); return d; });
  const dayIndex = (d) => ((d.getDay() + 6) % 7) + 1;
  const slots = [...new Set(entries.map((e) => `${e.startTime}|${e.endTime}`))].sort();
  const selected = new Date(`${selectedDate}T00:00:00`);
  const dayEntries = entries.filter((e) => e.dayOfWeek === dayIndex(selected)).sort((a, b) => a.startTime.localeCompare(b.startTime));
  const calendarMonth = new Date(); calendarMonth.setDate(1); calendarMonth.setMonth(calendarMonth.getMonth() + monthOffset);
  const calendarStart = new Date(calendarMonth); calendarStart.setDate(1 - ((calendarMonth.getDay() + 6) % 7));
  const calendarDays = Array.from({ length: 42 }, (_, i) => { const d = new Date(calendarStart); d.setDate(calendarStart.getDate() + i); return d; });
  const selectDay = (d) => {
    setSelectedDate(localISO(d));
    const currentMonday = new Date(); currentMonday.setHours(0, 0, 0, 0); currentMonday.setDate(currentMonday.getDate() - ((currentMonday.getDay() + 6) % 7));
    const targetMonday = new Date(d); targetMonday.setHours(0, 0, 0, 0); targetMonday.setDate(targetMonday.getDate() - ((targetMonday.getDay() + 6) % 7));
    setWeekOffset(Math.round((targetMonday - currentMonday) / 604800000));
  };
  const nextSessions = useMemo(() => {
    const now = new Date();
    return Array.from({ length: 7 }, (_, i) => { const d = new Date(now); d.setDate(d.getDate() + i); return d; })
      .flatMap((d) => entries.filter((e) => e.dayOfWeek === dayIndex(d)).map((e) => ({ ...e, date: d })))
      .filter((e) => e.date.toDateString() !== now.toDateString() || e.startTime >= `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`)
      .sort((a, b) => a.date - b.date || a.startTime.localeCompare(b.startTime)).slice(0, 5);
  }, [entries]);
  const hours = entries.reduce((sum, e) => {
    const mins = (Number(e.endTime?.slice(0, 2)) * 60 + Number(e.endTime?.slice(3, 5))) - (Number(e.startTime?.slice(0, 2)) * 60 + Number(e.startTime?.slice(3, 5)));
    return sum + mins / 60;
  }, 0);
  return <>
    <PageTitle title="My Schedule" description="Browse your weekly timetable and upcoming class sessions." icon={CalendarDays} right={<div className="flex gap-2"><button className="btn btn-sm btn-outline" onClick={() => { setWeekOffset((n) => n - 1); const d = new Date(monday); d.setDate(d.getDate() - 7); setSelectedDate(localISO(d)); }} aria-label="Previous week"><ChevronLeft size={16} /></button><button className="btn btn-sm btn-outline" onClick={() => { setWeekOffset(0); setSelectedDate(todayISO()); }}>Today</button><button className="btn btn-sm btn-outline" onClick={() => { setWeekOffset((n) => n + 1); const d = new Date(monday); d.setDate(d.getDate() + 7); setSelectedDate(localISO(d)); }} aria-label="Next week"><ChevronRight size={16} /></button></div>} />
    {error && <Alert>{error}</Alert>}
    <div className="mb-4 grid grid-cols-1 gap-3 sm:grid-cols-3"><Stat title="Weekly sessions" value={entries.length} icon={BookOpen} /><Stat title="Assigned subjects" value={new Set(entries.map((e) => e.subject)).size} icon={GraduationCap} tone="green" /><Stat title="Scheduled hours / week" value={`${hours.toFixed(1)}h`} icon={Clock3} tone="violet" /></div>
    {loading ? <Loading /> : !entries.length ? <Empty>No timetable sessions have been assigned to you yet.</Empty> : <div className="grid grid-cols-1 gap-4 xl:grid-cols-[minmax(0,1.7fr)_minmax(280px,.7fr)]">
      <Card title={`Weekly timetable · ${dateLabel(localISO(week[0]), { day: 'numeric', month: 'short' })} – ${dateLabel(localISO(week[6]), { day: 'numeric', month: 'short', year: 'numeric' })}`} icon={CalendarDays} className="overflow-hidden">
        <DataTable minWidth="850px"><thead><tr><th>Time</th>{week.map((d) => <th key={localISO(d)} className={localISO(d) === selectedDate ? 'bg-blue-50 text-blue-700' : ''}><button onClick={() => setSelectedDate(localISO(d))}>{d.toLocaleDateString(undefined, { weekday: 'short' })}<small className="block font-normal">{d.toLocaleDateString(undefined, { day: 'numeric', month: 'short' })}</small></button></th>)}</tr></thead>
          <tbody>{slots.map((slot) => { const [start, end] = slot.split('|'); return <tr key={slot}><th className="whitespace-nowrap">{timeLabel(start)}–{timeLabel(end)}</th>{week.map((d) => { const items = entries.filter((e) => e.dayOfWeek === dayIndex(d) && e.startTime === start && e.endTime === end); return <td key={localISO(d)} className="min-w-28">{items.map((e) => <div key={e.id} className="mb-1 rounded-lg bg-blue-50 p-2 text-xs"><b className="block text-blue-900">{e.subject}</b><span className="text-slate-600">{e.className}</span>{e.location && <span className="block text-slate-500">{e.location}</span>}</div>)}</td>; })}</tr>; })}</tbody>
        </DataTable>
      </Card>
      <div className="space-y-4">
        <Card title="Schedule calendar" icon={CalendarDays} action={<div className="flex gap-1"><button className="btn btn-circle btn-ghost btn-xs" aria-label="Previous month" onClick={() => setMonthOffset((n) => n - 1)}><ChevronLeft size={14} /></button><button className="btn btn-circle btn-ghost btn-xs" aria-label="Next month" onClick={() => setMonthOffset((n) => n + 1)}><ChevronRight size={14} /></button></div>}>
          <p className="mb-3 text-center text-sm font-bold">{calendarMonth.toLocaleDateString(undefined, { month: 'long', year: 'numeric' })}</p>
          <div className="grid grid-cols-7 gap-y-1 text-center text-[10px]">{['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((d) => <span key={d} className="py-1 font-semibold text-slate-400">{d}</span>)}{calendarDays.map((d) => { const scheduled = entries.some((e) => e.dayOfWeek === dayIndex(d)); const current = localISO(d) === selectedDate; return <button key={localISO(d)} onClick={() => selectDay(d)} className={cx('relative mx-auto grid h-8 w-8 place-items-center rounded-full text-xs', current ? 'bg-blue-600 font-bold text-white' : d.getMonth() === calendarMonth.getMonth() ? 'text-slate-700 hover:bg-blue-50' : 'text-slate-300 hover:bg-slate-50')}>{d.getDate()}{scheduled && <i className={cx('absolute bottom-1 h-1 w-1 rounded-full', current ? 'bg-white' : 'bg-blue-500')} />}</button>; })}</div>
        </Card>
        <Card title="Classes on selected day" icon={Clock3}><p className="mb-3 text-xs text-slate-500">{dateLabel(selectedDate, { weekday: 'long', day: 'numeric', month: 'long' })}</p>{dayEntries.length ? <div className="divide-y divide-slate-100">{dayEntries.map((e) => <div key={e.id} className="py-3"><p className="text-sm font-bold">{e.subject}</p><p className="mt-1 text-xs text-slate-500">{e.className} · {timeLabel(e.startTime)}–{timeLabel(e.endTime)}</p>{e.location && <p className="mt-1 inline-flex items-center gap-1 text-xs text-slate-500"><MapPin size={12} />{e.location}</p>}</div>)}</div> : <Empty>No classes are scheduled for this day.</Empty>}</Card>
        <Card title="Next sessions" icon={CalendarDays}>{nextSessions.length ? <div className="divide-y divide-slate-100">{nextSessions.map((e, i) => <div key={`${e.id}-${i}`} className="py-2.5"><b className="block text-xs">{e.subject} · {e.className}</b><span className="text-[11px] text-slate-500">{dateLabel(localISO(e.date))} · {timeLabel(e.startTime)}</span>{e.location && <span className="ml-2 inline-flex items-center gap-1 text-[11px] text-slate-500"><MapPin size={11} />{e.location}</span>}</div>)}</div> : <Empty>No upcoming sessions.</Empty>}</Card>
      </div>
    </div>}
  </>;
}
function AttendanceRecords() {
  const { classes, error: classesError } = useTeacherClasses();
  const [filters, setFilters] = useState({ from: '', to: '', classId: '', subjectId: '', q: '' }), [page, setPage] = useState(0), [size, setSize] = useState(10);
  const [data, setData] = useState(null), [error, setError] = useState(''), [loading, setLoading] = useState(false), [selected, setSelected] = useState(null);
  const subjects = [...new Map(classes.filter((c) => !filters.classId || String(c.classId) === filters.classId).map((c) => [c.subjectId, c])).values()];
  const load = useCallback(async () => { setLoading(true); try { setData(await api(`/teacher/records?${params({ ...filters, page, size })}`)); setError(''); } catch (e) { setError(e.message); } finally { setLoading(false); } }, [filters, page, size]);
  useEffect(() => { load(); }, [load]);
  const viewRecord = async (r) => { try { setSelected(await api(`/teacher/records/${r.sheetId}`)); } catch (e) { setError(e.message); } };
  const exportRecords = async () => {
    setLoading(true);
    try { const all = await fetchAllRecords(filters); downloadCsv('teacher-attendance-records.csv', ['Date', 'Class', 'Subject', 'Session', 'Students', 'Present', 'Absent', 'Attendance %'], all.map((r) => [r.date, r.className, r.subject, r.sessionNo, r.totalStudents, r.present, r.absent, r.attendancePercentage])); }
    catch (e) { setError(e.message); } finally { setLoading(false); }
  };
  return <>
    <PageTitle title="Attendance Records" description="Search and review attendance sessions recorded for your assigned classes." icon={FileClock} right={<button className="btn btn-outline btn-sm" disabled={!data?.totalItems || loading} onClick={exportRecords}><ArrowDownToLine size={15} />Export CSV</button>} />{(error || classesError) && <Alert>{error || classesError}</Alert>}
    <Card title="Filter attendance records" icon={Search}><div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-5"><label className="form-control"><span className="label-text mb-1 text-xs">From</span><input type="date" max={filters.to || undefined} className="input input-bordered input-sm" value={filters.from} onChange={(e) => { setFilters({ ...filters, from: e.target.value }); setPage(0); }} /></label><label className="form-control"><span className="label-text mb-1 text-xs">To</span><input type="date" min={filters.from || undefined} className="input input-bordered input-sm" value={filters.to} onChange={(e) => { setFilters({ ...filters, to: e.target.value }); setPage(0); }} /></label><label className="form-control"><span className="label-text mb-1 text-xs">Class</span><select className="select select-bordered select-sm" value={filters.classId} onChange={(e) => { setFilters({ ...filters, classId: e.target.value, subjectId: '' }); setPage(0); }}><option value="">All classes</option>{[...new Map(classes.map((c) => [c.classId, c])).values()].map((c) => <option key={c.classId} value={c.classId}>{c.className}</option>)}</select></label><label className="form-control"><span className="label-text mb-1 text-xs">Subject</span><select className="select select-bordered select-sm" value={filters.subjectId} onChange={(e) => { setFilters({ ...filters, subjectId: e.target.value }); setPage(0); }}><option value="">All subjects</option>{subjects.map((c) => <option key={c.subjectId} value={c.subjectId}>{c.subject} ({c.code})</option>)}</select></label><label className="form-control"><span className="label-text mb-1 text-xs">Search class / subject</span><div className="input input-bordered input-sm flex items-center gap-2"><Search size={14} /><input value={filters.q} className="grow" onChange={(e) => { setFilters({ ...filters, q: e.target.value }); setPage(0); }} placeholder="Search" /></div></label></div></Card>
    <div className="mt-4"><Card title={`Attendance sessions${data ? ` (${data.totalItems})` : ''}`} icon={FileText}>{loading ? <Loading /> : data?.items?.length ? <><DataTable minWidth="850px"><thead><tr><th>Date</th><th>Class / section</th><th>Subject</th><th>Session</th><th>Students</th><th>Present</th><th>Absent</th><th>Attendance</th><th /></tr></thead><tbody>{data.items.map((r) => <tr key={r.sheetId}><td className="whitespace-nowrap">{dateLabel(r.date)}</td><td>{r.className}</td><td>{r.subject} <small className="text-slate-400">({r.code})</small></td><td>{r.sessionNo}</td><td>{r.totalStudents}</td><td className="font-semibold text-emerald-700">{r.present}</td><td className="font-semibold text-rose-700">{r.absent}</td><td><span className="badge badge-success badge-sm">{r.attendancePercentage}%</span></td><td><button className="btn btn-xs btn-outline border-blue-200 text-blue-700" onClick={() => viewRecord(r)}>Details</button></td></tr>)}</tbody></DataTable><Pager data={data} onPage={setPage} onSize={(n) => { setSize(n); setPage(0); }} /></> : <Empty>No attendance records match these filters.</Empty>}</Card></div>
    {selected && <RecordModal data={selected} onClose={() => setSelected(null)} />}
  </>;
}
function RecordModal({ data, onClose }) {
  const [search, setSearch] = useState(''), [page, setPage] = useState(0), [size, setSize] = useState(10);
  const record = data.record, students = data.students.filter((s) => `${s.rollNo} ${s.fullName}`.toLowerCase().includes(search.toLowerCase()));
  const pageData = { items: students.slice(page * size, (page + 1) * size), page, size, totalItems: students.length, totalPages: Math.ceil(students.length / size) };
  const exportDetail = () => downloadCsv(`attendance-${record.date}-session-${record.sessionNo}.csv`, ['Roll number', 'Student name', 'Status', 'Marked at'], students.map((s) => [s.rollNo, s.fullName, s.status, s.markedAt]));
  return <Modal title="Attendance Record Details" onClose={onClose} wide><div className="mb-4 grid grid-cols-2 gap-2 sm:grid-cols-4">{[['Class', record.className], ['Subject', `${record.subject} (${record.code})`], ['Date', dateLabel(record.date)], ['Session', record.sessionNo]].map(([label, value]) => <div key={label} className="rounded-xl bg-slate-50 p-3"><small className="block text-[10px] uppercase text-slate-500">{label}</small><b className="mt-1 block text-xs text-slate-800">{value}</b></div>)}</div><div className="mb-3 grid grid-cols-3 gap-2"><Stat title="Students" value={record.totalStudents} icon={Users} /><Stat title="Present" value={record.present} icon={CheckCircle2} tone="green" /><Stat title="Absent" value={record.absent} icon={XCircle} tone="rose" /></div><div className="mb-3 flex flex-wrap justify-between gap-2"><label className="input input-bordered input-sm flex items-center gap-2"><Search size={14} /><input className="grow" value={search} onChange={(e) => { setSearch(e.target.value); setPage(0); }} placeholder="Name or roll number" /></label><button className="btn btn-outline btn-sm" onClick={exportDetail}><ArrowDownToLine size={14} />Export CSV</button></div><DataTable minWidth="500px"><thead><tr><th>#</th><th>Roll number</th><th>Student name</th><th>Status</th><th>Marked at</th></tr></thead><tbody>{pageData.items.map((s, i) => <tr key={s.studentId}><td>{page * size + i + 1}</td><td>{s.rollNo}</td><td>{s.fullName}</td><td><Status value={s.status} /></td><td>{s.markedAt ? new Date(s.markedAt).toLocaleString() : '—'}</td></tr>)}</tbody></DataTable><Pager data={pageData} onPage={setPage} onSize={(n) => { setSize(n); setPage(0); }} /></Modal>;
}

function Reports() {
  const { classes, error: classesError } = useTeacherClasses();
  const firstDay = new Date(new Date().getFullYear(), new Date().getMonth(), 1).toLocaleDateString('en-CA');
  const [filters, setFilters] = useState({ from: firstDay, to: todayISO(), classId: '', subjectId: '' }), [page, setPage] = useState(0), [size, setSize] = useState(10);
  const [report, setReport] = useState(null), [loading, setLoading] = useState(false), [error, setError] = useState(''), [generated, setGenerated] = useState(false);
  const subjects = [...new Map(classes.filter((c) => !filters.classId || String(c.classId) === filters.classId).map((c) => [c.subjectId, c])).values()];
  const generate = useCallback(async () => { setLoading(true); setError(''); try { setReport(await api(`/teacher/reports?${params({ ...filters, page, size })}`)); setGenerated(true); } catch (e) { setError(e.message); } finally { setLoading(false); } }, [filters, page, size]);
  useEffect(() => { generate(); }, [generate]);
  const exportAll = async () => { setLoading(true); try { const rows = await fetchAllRecords(filters); downloadCsv('teacher-attendance-report.csv', ['Date', 'Class', 'Subject', 'Session', 'Students', 'Present', 'Absent', 'Attendance %'], rows.map((r) => [r.date, r.className, r.subject, r.sessionNo, r.totalStudents, r.present, r.absent, r.attendancePercentage])); } catch (e) { setError(e.message); } finally { setLoading(false); } };
  const updateFilter = (key, value) => { setFilters((f) => ({ ...f, [key]: value, ...(key === 'classId' ? { subjectId: '' } : {}) })); setPage(0); };
  return <>
    <PageTitle title="Attendance Reports" description="Analyze attendance for the classes and subjects assigned to you." icon={BarChart3} right={<button className="btn btn-outline btn-sm" disabled={!report?.records?.totalItems || loading} onClick={exportAll}><ArrowDownToLine size={15} />Export CSV</button>} />{(error || classesError) && <Alert>{error || classesError}</Alert>}
    <Card title="Report filters" icon={Search}><div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-5"><label className="form-control"><span className="label-text mb-1 text-xs">Class</span><select className="select select-bordered select-sm" value={filters.classId} onChange={(e) => updateFilter('classId', e.target.value)}><option value="">All assigned classes</option>{[...new Map(classes.map((c) => [c.classId, c])).values()].map((c) => <option key={c.classId} value={c.classId}>{c.className}</option>)}</select></label><label className="form-control"><span className="label-text mb-1 text-xs">Subject</span><select className="select select-bordered select-sm" value={filters.subjectId} onChange={(e) => updateFilter('subjectId', e.target.value)}><option value="">All assigned subjects</option>{subjects.map((c) => <option key={c.subjectId} value={c.subjectId}>{c.subject} ({c.code})</option>)}</select></label><label className="form-control"><span className="label-text mb-1 text-xs">From date</span><input type="date" max={filters.to || undefined} className="input input-bordered input-sm" value={filters.from} onChange={(e) => updateFilter('from', e.target.value)} /></label><label className="form-control"><span className="label-text mb-1 text-xs">To date</span><input type="date" min={filters.from || undefined} className="input input-bordered input-sm" value={filters.to} onChange={(e) => updateFilter('to', e.target.value)} /></label><div className="flex items-end"><button className="btn btn-primary btn-sm w-full" disabled={loading || (filters.from && filters.to && filters.from > filters.to)} onClick={generate}>{loading ? <LoaderCircle className="animate-spin" size={15} /> : <BarChart3 size={15} />}Generate report</button></div></div></Card>
    {loading ? <div className="mt-4"><Loading label="Generating report…" /></div> : report && <>
      <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4"><Stat title="Sessions" value={report.totalSessions} detail="In selected date range" icon={CalendarDays} /><Stat title="Student records" value={report.totalStudents} detail="Across selected sessions" icon={Users} tone="blue" /><Stat title="Present" value={report.present} detail={`${report.attendancePercentage}% of records`} icon={CheckCircle2} tone="green" /><Stat title="Absent" value={report.absent} detail={`${(100 - report.attendancePercentage).toFixed(1)}% of records`} icon={XCircle} tone="rose" /></div>
      <div className="mt-4 grid grid-cols-1 gap-4 xl:grid-cols-2"><Card title="Attendance trend" icon={BarChart3}><AttendanceChart trend={report.trend} /></Card><Card title="Subject-wise attendance" icon={BookOpen}>{report.subjects.length ? <div className="space-y-4">{report.subjects.map((s) => <div key={s.subjectId}><div className="mb-1 flex justify-between gap-3 text-xs"><span className="truncate font-semibold">{s.subject} ({s.code})</span><b>{s.attendancePercentage}%</b></div><progress className="progress progress-primary h-2 w-full" value={s.attendancePercentage} max="100" /><p className="mt-1 text-right text-[10px] text-slate-500">{s.sessions} sessions · {s.present} present / {s.totalStudents} records</p></div>)}</div> : <Empty>No subject report data is available for this range.</Empty>}</Card></div>
      <div className="mt-4"><Card title={`Attendance sessions · ${report.records.totalItems}`} icon={FileText}>{report.records.items.length ? <><DataTable minWidth="850px"><thead><tr><th>Date</th><th>Class</th><th>Subject</th><th>Session</th><th>Students</th><th>Present</th><th>Absent</th><th>Attendance</th></tr></thead><tbody>{report.records.items.map((r) => <tr key={r.sheetId}><td>{dateLabel(r.date)}</td><td>{r.className}</td><td>{r.subject} ({r.code})</td><td>{r.sessionNo}</td><td>{r.totalStudents}</td><td className="text-emerald-700">{r.present}</td><td className="text-rose-700">{r.absent}</td><td><span className="badge badge-success badge-sm">{r.attendancePercentage}%</span></td></tr>)}</tbody></DataTable><Pager data={report.records} onPage={(p) => setPage(p)} onSize={(n) => { setSize(n); setPage(0); }} /></> : <Empty>{generated ? 'No attendance data matches the selected filters.' : 'Generate a report to view attendance.'}</Empty>}</Card></div>
    </>}
  </>;
}

function StudentsPage() {
  const { classes, error: classesError } = useTeacherClasses();
  const [filters, setFilters] = useState({ classId: '', subjectId: '', q: '' }), [page, setPage] = useState(0), [size, setSize] = useState(10);
  const [data, setData] = useState(null), [loading, setLoading] = useState(false), [error, setError] = useState('');
  const subjects = [...new Map(classes.filter((c) => !filters.classId || String(c.classId) === filters.classId).map((c) => [c.subjectId, c])).values()];
  const load = useCallback(async () => { setLoading(true); try { setData(await api(`/teacher/students?${params({ ...filters, page, size })}`)); setError(''); } catch (e) { setError(e.message); } finally { setLoading(false); } }, [filters, page, size]);
  useEffect(() => { load(); }, [load]);
  const exportCurrent = () => downloadCsv('my-class-students.csv', ['Roll number', 'Student name', 'Class', 'Email', 'Phone', 'Attendance %'], data.items.map((s) => [s.rollNo, s.fullName, s.className, s.email, s.phone, s.attendancePercentage]));
  const update = (key, value) => { setFilters((f) => ({ ...f, [key]: value, ...(key === 'classId' ? { subjectId: '' } : {}) })); setPage(0); };
  return <>
    <PageTitle title="Students" description="View active students from the classes and subjects assigned to you." icon={Users} right={<button className="btn btn-outline btn-sm" disabled={!data?.items?.length || loading} onClick={exportCurrent}><ArrowDownToLine size={15} />Export page</button>} />{(error || classesError) && <Alert>{error || classesError}</Alert>}
    <div className="mb-4 grid grid-cols-1 gap-3 sm:grid-cols-3"><Stat title="Matching students" value={data?.totalItems ?? '—'} detail="Students in assigned classes" icon={Users} /><Stat title="Class sections" value={new Set(data?.items?.map((s) => s.classId) || []).size} detail="On this page" icon={BookOpen} tone="green" /><Stat title="Average attendance" value={data?.items?.length ? `${(data.items.reduce((a, s) => a + s.attendancePercentage, 0) / data.items.length).toFixed(1)}%` : '—'} detail="Current page · recorded sessions" icon={BarChart3} tone="violet" /></div>
    <Card title={`Students in my assigned classes${data ? ` (${data.totalItems})` : ''}`} icon={GraduationCap}>
      <div className="mb-4 grid grid-cols-1 gap-3 sm:grid-cols-3"><select className="select select-bordered select-sm" value={filters.classId} onChange={(e) => update('classId', e.target.value)}><option value="">All assigned classes</option>{[...new Map(classes.map((c) => [c.classId, c])).values()].map((c) => <option key={c.classId} value={c.classId}>{c.className}</option>)}</select><select className="select select-bordered select-sm" value={filters.subjectId} onChange={(e) => update('subjectId', e.target.value)}><option value="">All assigned subjects</option>{subjects.map((c) => <option key={c.subjectId} value={c.subjectId}>{c.subject} ({c.code})</option>)}</select><label className="input input-bordered input-sm flex items-center gap-2"><Search size={14} /><input className="grow" placeholder="Search name, roll number or email" value={filters.q} onChange={(e) => update('q', e.target.value)} /></label></div>
      {loading ? <Loading /> : data?.items?.length ? <><DataTable minWidth="750px"><thead><tr><th>#</th><th>Roll number</th><th>Student</th><th>Class / section</th><th>Email</th><th>Attendance</th></tr></thead><tbody>{data.items.map((s, i) => <tr key={s.id}><td>{page * size + i + 1}</td><td className="font-semibold">{s.rollNo}</td><td>{s.fullName}</td><td>{s.className}</td><td>{s.email || '—'}</td><td><div className="flex min-w-28 items-center gap-2"><span className="text-xs font-bold">{s.attendancePercentage}%</span><progress className={cx('progress h-2 flex-1', s.attendancePercentage < 75 ? 'progress-warning' : 'progress-success')} value={s.attendancePercentage} max="100" /></div></td></tr>)}</tbody></DataTable><Pager data={data} onPage={setPage} onSize={(n) => { setSize(n); setPage(0); }} /></> : <Empty>No students match the selected filters.</Empty>}
    </Card>
  </>;
}

function ProfilePage({ user, onUserUpdate }) {
  const [profile, setProfile] = useState(null), [form, setForm] = useState({ fullName: '', email: '', phone: '' }), [editing, setEditing] = useState(false);
  const [password, setPassword] = useState({ currentPassword: '', newPassword: '', confirmPassword: '' }), [loading, setLoading] = useState(true), [saving, setSaving] = useState(false), [error, setError] = useState(''), [message, setMessage] = useState('');
  const load = useCallback(() => { setLoading(true); return api('/teacher/profile').then((p) => { setProfile(p); setForm({ fullName: p.fullName || '', email: p.email || '', phone: p.phone || '' }); setError(''); }).catch((e) => setError(e.message)).finally(() => setLoading(false)); }, []);
  useEffect(() => { load(); }, [load]);
  const save = async (e) => { e.preventDefault(); setSaving(true); setError(''); setMessage(''); try { const p = await api('/teacher/profile', { method: 'PUT', body: form }); setProfile(p); setForm({ fullName: p.fullName || '', email: p.email || '', phone: p.phone || '' }); setEditing(false); setMessage('Profile updated.'); const updatedUser = { ...user, fullName: p.fullName, email: p.email }; onUserUpdate?.(updatedUser); } catch (x) { setError(x.message); } finally { setSaving(false); } };
  const changePassword = async (e) => { e.preventDefault(); setSaving(true); setError(''); setMessage(''); try { await api('/teacher/change-password', { method: 'POST', body: password }); setPassword({ currentPassword: '', newPassword: '', confirmPassword: '' }); setMessage('Password changed successfully.'); } catch (x) { setError(x.message); } finally { setSaving(false); } };
  return <>
    <PageTitle title="My Profile" description="Manage your teacher contact details and account security." icon={GraduationCap} right={!editing && <button className="btn btn-primary btn-sm" onClick={() => setEditing(true)}><Pencil size={15} />Edit profile</button>} />{error && <Alert>{error}</Alert>}{message && <Alert type="success">{message}</Alert>}
    {loading ? <Loading /> : profile && <><div className="mb-4 grid grid-cols-1 gap-4 xl:grid-cols-[minmax(260px,.65fr)_minmax(0,1.35fr)]"><section className="rounded-2xl border border-blue-100 bg-gradient-to-b from-blue-50 to-white p-6 text-center shadow-sm"><div className="mx-auto grid h-24 w-24 place-items-center rounded-full bg-blue-600 text-2xl font-extrabold text-white ring-4 ring-white shadow">{profile.fullName?.split(/\s+/).slice(0, 2).map((s) => s[0]).join('').toUpperCase() || 'T'}</div><h2 className="mt-4 text-xl font-extrabold text-slate-900">{profile.fullName}</h2><p className="mt-1 text-sm text-slate-600">Teacher · {profile.department}</p><p className="mt-2 text-xs text-slate-500">Employee ID · {profile.employeeId || 'Not assigned'}</p><span className={cx('badge mt-4', profile.active ? 'badge-success' : 'badge-error')}>{profile.active ? 'Active account' : 'Inactive account'}</span></section>
      <Card title="Personal and professional information" icon={Users}>{editing ? <form onSubmit={save} className="grid grid-cols-1 gap-3 sm:grid-cols-2"><label className="form-control"><span className="label-text mb-1 text-xs">Full name</span><input className="input input-bordered input-sm" required maxLength={120} value={form.fullName} onChange={(e) => setForm({ ...form, fullName: e.target.value })} /></label><label className="form-control"><span className="label-text mb-1 text-xs">Email address</span><input className="input input-bordered input-sm" type="email" required maxLength={254} value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /></label><label className="form-control"><span className="label-text mb-1 text-xs">Phone number</span><input className="input input-bordered input-sm" inputMode="numeric" maxLength={10} value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value.replace(/\D/g, '').slice(0, 10) })} /><span className="label-text-alt mt-1">Optional · 10 digit Indian mobile</span></label><div className="flex items-end gap-2"><button className="btn btn-primary btn-sm" disabled={saving}>{saving ? 'Saving…' : 'Save profile'}</button><button type="button" className="btn btn-ghost btn-sm" onClick={() => { setEditing(false); setForm({ fullName: profile.fullName || '', email: profile.email || '', phone: profile.phone || '' }); }}>Cancel</button></div></form> : <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">{[['Full name', profile.fullName], ['Email address', profile.email], ['Phone number', profile.phone || 'Not provided'], ['Employee ID', profile.employeeId || 'Not assigned'], ['Department', profile.department], ['Role', 'Teacher']].map(([label, value]) => <div key={label} className="flex items-center justify-between gap-3 rounded-xl bg-slate-50 p-3"><span className="text-xs text-slate-500">{label}</span><strong className="max-w-[65%] truncate text-right text-xs text-slate-800">{value || '—'}</strong></div>)}</div>}</Card></div>
      <Card title="Account security · Change password" icon={LockKeyhole}><form onSubmit={changePassword} className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4"><label className="form-control"><span className="label-text mb-1 text-xs">Current password</span><input className="input input-bordered input-sm" type="password" autoComplete="current-password" required value={password.currentPassword} onChange={(e) => setPassword({ ...password, currentPassword: e.target.value })} /></label><label className="form-control"><span className="label-text mb-1 text-xs">New password</span><input className="input input-bordered input-sm" type="password" autoComplete="new-password" minLength={8} required value={password.newPassword} onChange={(e) => setPassword({ ...password, newPassword: e.target.value })} /></label><label className="form-control"><span className="label-text mb-1 text-xs">Confirm new password</span><input className="input input-bordered input-sm" type="password" autoComplete="new-password" minLength={8} required value={password.confirmPassword} onChange={(e) => setPassword({ ...password, confirmPassword: e.target.value })} /></label><div className="flex items-end"><button className="btn btn-primary btn-sm" disabled={saving}><KeyRound size={15} />Change password</button></div></form></Card></>}
  </>;
}

function Modal({ title, children, onClose, wide = false }) {
  useEffect(() => { const handle = (e) => { if (e.key === 'Escape') onClose(); }; window.addEventListener('keydown', handle); return () => window.removeEventListener('keydown', handle); }, [onClose]);
  return <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-950/55 p-3 sm:p-6" role="presentation" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}><section role="dialog" aria-modal="true" aria-label={title} className={cx('my-auto max-h-[94vh] w-full overflow-y-auto rounded-2xl bg-white p-4 shadow-2xl sm:p-6', wide ? 'max-w-5xl' : 'max-w-2xl')}><div className="mb-4 flex items-center justify-between gap-3"><h2 className="text-lg font-extrabold text-slate-950">{title}</h2><button className="btn btn-circle btn-ghost btn-sm" onClick={onClose} aria-label="Close dialog"><X size={19} /></button></div>{children}<div className="mt-4 flex justify-end"><button className="btn btn-sm btn-ghost" onClick={onClose}>Close</button></div></section></div>;
}

export default function Teacher({ view = 'dashboard', user, onNavigate = () => {}, onUserUpdate }) {
  if (view === 'dashboard') return <TeacherDashboard user={user} onNavigate={onNavigate} />;
  if (view === 'mark-attendance') return <MarkAttendance onNavigate={onNavigate} />;
  if (view === 'my-classes') return <MyClasses onNavigate={onNavigate} />;
  if (view === 'my-schedule') return <SchedulePage />;
  if (view === 'attendance-records') return <AttendanceRecords />;
  if (view === 'reports') return <Reports />;
  if (view === 'students') return <StudentsPage />;
  if (view === 'profile') return <ProfilePage user={user} onUserUpdate={onUserUpdate} />;
  return <Empty>This teacher module is unavailable.</Empty>;
}
