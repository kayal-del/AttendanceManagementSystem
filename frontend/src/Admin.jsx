
import { useEffect, useState } from 'react';
import { api } from './api';
import { tw } from './ui.js';
import DashboardPanels from './components/DashboardPanels.jsx';
import {
  Download,
  Eye,
  LockKeyhole,
  Search,
  UserRound,
  X,
  Users,
  GraduationCap,
  BookOpen,
  Building2,
  RefreshCw,
} from 'lucide-react';

const approvalBadge = (status) => {
  const s = status || 'APPROVED';
  const clsName =
    s === 'APPROVED'
      ? 'bg-emerald-50 text-emerald-700'
      : s === 'PENDING'
        ? 'bg-amber-50 text-amber-700'
        : 'bg-rose-50 text-rose-700';
  return (
    <span className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ${clsName}`}>
      {s}
    </span>
  );
};

const cls = (c) =>
  `${c.name}-${c.section} (${c.course?.name})`;

const SECTIONS = [
  {
    key: 'departments',
    title: 'Departments',
    ep: '/admin/departments',
    del: true,
    editFields: ['name'],
    toForm: (r) => ({ name: r.name }),
    fields: [{ n: 'name', l: 'Department name' }],
    cols: [['Name', (r) => r.name]],
  },
  {
    key: 'courses',
    title: 'Courses',
    ep: '/admin/courses',
    del: true,
    editFields: ['name', 'departmentId'],
    toForm: (r) => ({
      name: r.name,
      departmentId: r.department?.id,
    }),
    fields: [
      { n: 'name', l: 'Course name' },
      {
        n: 'departmentId',
        l: 'Department',
        from: '/admin/departments',
        label: (o) => o.name,
      },
    ],
    cols: [
      ['Name', (r) => r.name],
      ['Department', (r) => r.department?.name],
    ],
  },
  {
    key: 'subjects',
    title: 'Subjects',
    ep: '/admin/subjects',
    del: true,
    editFields: ['name', 'code', 'courseId'],
    toForm: (r) => ({
      name: r.name,
      code: r.code,
      courseId: r.course?.id,
    }),
    fields: [
      { n: 'name', l: 'Subject name' },
      { n: 'code', l: 'Code' },
      {
        n: 'courseId',
        l: 'Course',
        from: '/admin/courses',
        label: (o) => o.name,
      },
    ],
    cols: [
      ['Name', (r) => r.name],
      ['Code', (r) => r.code],
      ['Course', (r) => r.course?.name],
    ],
  },
  {
    key: 'classes',
    title: 'Classes & Sections',
    ep: '/admin/classes',
    del: true,
    editFields: ['name', 'section', 'courseId'],
    toForm: (r) => ({
      name: r.name,
      section: r.section,
      courseId: r.course?.id,
    }),
    fields: [
      { n: 'name', l: 'Class name' },
      { n: 'section', l: 'Section' },
      {
        n: 'courseId',
        l: 'Course',
        from: '/admin/courses',
        label: (o) => o.name,
      },
    ],
    cols: [
      ['Class', (r) => r.name],
      ['Section', (r) => r.section],
      ['Course', (r) => r.course?.name],
    ],
  },
  {
    key: 'students',
    title: 'Students',
    ep: '/admin/students',
    toggle: true,
    editFields: ['fullName', 'email', 'courseId', 'classId'],
    toForm: (r) => ({
      fullName: r.fullName,
      email: r.email || '',
      courseId: r.courseId,
      classId: r.classId,
    }),
    fields: [
      { n: 'username', l: 'Username' },
      { n: 'password', l: 'Password', type: 'password' },
      { n: 'fullName', l: 'Full name' },
      { n: 'email', l: 'Email' },
      { n: 'rollNo', l: 'Roll number' },
      {
        n: 'courseId',
        l: 'Course',
        from: '/admin/courses',
        label: (o) => o.name,
      },
      {
        n: 'classId',
        l: 'Class',
        from: '/admin/classes',
        label: cls,
      },
    ],
    cols: [
      ['Roll', (r) => r.rollNo],
      ['Name', (r) => r.fullName],
      ['Username', (r) => r.username],
      ['Course', (r) => r.course],
      ['Class', (r) => r.className],
      ['Approval', (r) => approvalBadge(r.approvalStatus)],
      ['Active', (r) => r.active ? 'Yes' : 'No'],
    ],
  },
  {
    key: 'teachers',
    title: 'Teachers',
    ep: '/admin/teachers',
    toggle: true,
    editFields: ['fullName', 'email', 'departmentId'],
    toForm: (r) => ({
      fullName: r.fullName,
      email: r.email || '',
      departmentId: r.departmentId,
    }),
    fields: [
      { n: 'username', l: 'Username' },
      { n: 'password', l: 'Password', type: 'password' },
      { n: 'fullName', l: 'Full name' },
      { n: 'email', l: 'Email' },
      {
        n: 'departmentId',
        l: 'Department',
        from: '/admin/departments',
        label: (o) => o.name,
      },
    ],
    cols: [
      ['Name', (r) => r.fullName],
      ['Username', (r) => r.username],
      ['Department', (r) => r.department],
      ['Approval', (r) => approvalBadge(r.approvalStatus)],
      ['Active', (r) => r.active ? 'Yes' : 'No'],
    ],
  },
  {
    key: 'assignments',
    title: 'Teacher Assignments',
    ep: '/admin/assignments',
    del: true,
    fields: [
      {
        n: 'teacherId',
        l: 'Teacher',
        from: '/admin/teachers',
        label: (o) => o.fullName,
      },
      {
        n: 'subjectId',
        l: 'Subject',
        from: '/admin/subjects',
        label: (o) => `${o.name} (${o.course?.name})`,
      },
      {
        n: 'classId',
        l: 'Class',
        from: '/admin/classes',
        label: cls,
      },
    ],
    cols: [
      ['Teacher', (r) => r.teacher],
      ['Subject', (r) => r.subject],
      ['Class', (r) => r.className],
    ],
  },
];

const queryString = (values) => {
  const params = new URLSearchParams();

  Object.entries(values).forEach(([key, value]) => {
    if (value !== '' && value != null) {
      params.set(key, value);
    }
  });

  return params.toString();
};

const saveCsv = (name, rows) => {
  const csv = rows
    .map((row) =>
      row
        .map((value) =>
          `"${String(value ?? '').replaceAll('"', '""')}"`
        )
        .join(',')
    )
    .join('\r\n');

  const link = document.createElement('a');
  link.href = URL.createObjectURL(
    new Blob([csv], { type: 'text/csv;charset=utf-8' })
  );
  link.download = name;
  link.click();
  URL.revokeObjectURL(link.href);
};

function PageHeader() {
  return null;
}

function Stats() {
  const [stats, setStats] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;

    api('/admin/stats')
      .then((data) => {
        if (active) setStats(data);
      })
      .catch((e) => {
        if (active) setError(e.message);
      });

    return () => {
      active = false;
    };
  }, []);

  const icons = [Users, GraduationCap, BookOpen, Building2];
  const accents = [
    'bg-blue-50 text-blue-700',
    'bg-violet-50 text-violet-700',
    'bg-emerald-50 text-emerald-700',
    'bg-amber-50 text-amber-700',
  ];

  if (error) {
    return (
      <div className="mb-5 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">
        {error}
      </div>
    );
  }

  if (!stats) {
    return (
      <div className="mb-5 grid grid-cols-2 gap-4 xl:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <div
            key={i}
            className="h-28 animate-pulse rounded-2xl bg-slate-200"
          />
        ))}
      </div>
    );
  }

  return (
    <div className="mb-5 grid grid-cols-2 gap-3 xl:grid-cols-4">
      {Object.entries(stats).map(([key, value], index) => {
        const Icon = icons[index % icons.length];

        return (
          <div
            key={key}
            className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md sm:p-5"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold capitalize text-slate-500">
                {key.replaceAll('_', ' ')}
              </span>
              <span className={`grid h-10 w-10 place-items-center rounded-xl ${accents[index % accents.length]}`}>
                <Icon size={19} />
              </span>
            </div>

            <p className="mt-3 text-2xl font-extrabold text-slate-900">
              {value ?? 0}
            </p>
          </div>
        );
      })}
    </div>
  );
}

function PendingUsers() {
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState(null);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const load = async () => {
    setLoading(true);
    setError('');

    try {
      const data = await api('/admin/pending-users');
      setRows(Array.isArray(data) ? data : []);
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const decide = async (row, action) => {
    setBusyId(row.id);
    setError('');
    setNotice('');

    try {
      await api(`/admin/users/${row.id}/${action}`, {
        method: 'PATCH',
      });

      setRows((current) =>
        current.filter((user) => user.id !== row.id)
      );

      setNotice(
        `${row.fullName} was ${action === 'approve' ? 'approved' : 'rejected'}.`
      );
    } catch (e) {
      setError(e.message);
    } finally {
      setBusyId(null);
    }
  };

  return (
    <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 p-4 sm:p-5">
        <div>
          <h3 className="font-bold text-slate-900">
            Pending registrations
          </h3>
          <p className="mt-1 text-xs text-slate-500">
            Review and approve new account requests.
          </p>
        </div>

        <button
          onClick={load}
          className="btn btn-ghost btn-sm gap-2"
          disabled={loading}
        >
          <RefreshCw size={15} />
          Refresh
        </button>
      </div>

      <div className="p-4">
        {error && (
          <p className="mb-3 rounded-lg bg-rose-50 p-3 text-sm text-rose-700">
            {error}
          </p>
        )}

        {notice && (
          <p className="mb-3 rounded-lg bg-emerald-50 p-3 text-sm text-emerald-700">
            {notice}
          </p>
        )}

        {loading ? (
          <p className="py-8 text-center text-sm text-slate-500">
            Loading registrations...
          </p>
        ) : rows.length === 0 ? (
          <div className="py-8 text-center">
            <div className="mx-auto mb-3 grid h-12 w-12 place-items-center rounded-full bg-emerald-50 text-emerald-600">
              <Users size={22} />
            </div>
            <p className="font-semibold text-slate-800">
              No pending registrations
            </p>
            <p className="mt-1 text-xs text-slate-500">
              New registration requests will appear here.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[850px] text-left">
              <thead>
                <tr className="border-b border-slate-100 text-xs uppercase text-slate-500">
                  {[
                    'Name',
                    'Email',
                    'Role',
                    'Department',
                    'Registration ID',
                    'Action',
                  ].map((heading) => (
                    <th key={heading} className="px-3 py-3 font-semibold">
                      {heading}
                    </th>
                  ))}
                </tr>
              </thead>

              <tbody>
                {rows.map((row) => (
                  <tr
                    key={row.id}
                    className="border-b border-slate-50 last:border-0"
                  >
                    <td className="px-3 py-3 text-sm font-semibold text-slate-800">
                      {row.fullName}
                    </td>
                    <td className="px-3 py-3 text-sm text-slate-500">
                      {row.email}
                    </td>
                    <td className="px-3 py-3">
                      <span className="rounded-full bg-blue-50 px-2.5 py-1 text-xs font-semibold text-blue-700">
                        {row.role}
                      </span>
                    </td>
                    <td className="px-3 py-3 text-sm text-slate-600">
                      {row.department || '—'}
                    </td>
                    <td className="px-3 py-3 text-sm text-slate-600">
                      {row.generatedId || '—'}
                    </td>
                    <td className="px-3 py-3">
                      <div className="flex gap-2">
                        <button
                          className="btn btn-success btn-xs"
                          disabled={busyId === row.id}
                          onClick={() => decide(row, 'approve')}
                        >
                          Approve
                        </button>
                        <button
                          className="btn btn-error btn-outline btn-xs"
                          disabled={busyId === row.id}
                          onClick={() => decide(row, 'reject')}
                        >
                          Reject
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </section>
  );
}

function Section({ cfg }) {
  const [rows, setRows] = useState([]);
  const [options, setOptions] = useState({});
  const [form, setForm] = useState({});
  const [editId, setEditId] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(0);
  const [size, setSize] = useState(10);

  const load = async () => {
    setLoading(true);
    setError('');

    try {
      const data = await api(cfg.ep);
      setRows(Array.isArray(data) ? data : []);
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();

    cfg.fields
      .filter((field) => field.from)
      .forEach((field) => {
        api(field.from)
          .then((data) =>
            setOptions((current) => ({
              ...current,
              [field.n]: data,
            }))
          )
          .catch((e) => setError(e.message));
      });
  }, []);

  const fields = editId
    ? cfg.fields.filter((field) =>
        cfg.editFields?.includes(field.n)
      )
    : cfg.fields;

  const reset = () => {
    setForm({});
    setEditId(null);
  };

  const submit = async (e) => {
    e.preventDefault();
    setError('');

    try {
      await api(
        editId ? `${cfg.ep}/${editId}` : cfg.ep,
        {
          method: editId ? 'PUT' : 'POST',
          body: form,
        }
      );

      reset();
      load();
    } catch (e) {
      setError(e.message);
    }
  };

  const act = async (fn) => {
    setError('');

    try {
      await fn();
      load();
    } catch (e) {
      setError(e.message);
    }
  };

  const hasAction = cfg.toggle || cfg.del || cfg.editFields;

  const visibleRows = rows.filter((row) => {
    const content = [
      ...cfg.cols.map((column) => {
        const val = column[1](row);
        return typeof val === 'string' || typeof val === 'number' ? val : '';
      }),
      row.approvalStatus || '',
      row.username || '',
    ].join(' ');

    return content.toLowerCase().includes(search.toLowerCase());
  });

  const pageCount = Math.ceil(visibleRows.length / size);
  const pagedRows = visibleRows.slice(
    page * size,
    (page + 1) * size
  );

  return (
    <section className="space-y-4">

      <form
        onSubmit={submit}
        autoComplete="off"
        className="grid gap-3 rounded-2xl border border-slate-200 bg-white p-4 sm:grid-cols-2 xl:grid-cols-3"
      >
        {fields.map((field) =>
          field.from ? (
            <select
              key={field.n}
              className="select select-bordered select-sm w-full"
              required
              value={form[field.n] || ''}
              onChange={(e) =>
                setForm({
                  ...form,
                  [field.n]: e.target.value,
                })
              }
            >
              <option value="">{field.l}</option>
              {(options[field.n] || []).map((option) => (
                <option key={option.id} value={option.id}>
                  {field.label(option)}
                </option>
              ))}
            </select>
          ) : (
            <input
              key={field.n}
              className="input input-bordered input-sm w-full"
              type={field.type || 'text'}
              placeholder={field.l}
              autoComplete={field.type === 'password' ? 'new-password' : 'off'}
              required={!editId || field.n !== 'password'}
              value={form[field.n] || ''}
              onChange={(e) =>
                setForm({
                  ...form,
                  [field.n]: e.target.value,
                })
              }
            />
          )
        )}

        <div className="flex gap-2">
          <button className="btn btn-primary btn-sm">
            {editId ? 'Save changes' : `Add ${cfg.title}`}
          </button>

          {editId && (
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={reset}
            >
              Cancel
            </button>
          )}
        </div>
      </form>

      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700">
          {error}
        </div>
      )}

      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 p-4">
          <label className="join w-full max-w-sm">
            <span className="join-item grid place-items-center border border-r-0 border-slate-200 px-3">
              <Search size={15} />
            </span>
            <input
              className="input input-bordered input-sm join-item w-full"
              placeholder={`Search ${cfg.title.toLowerCase()}...`}
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(0);
              }}
            />
          </label>

          <span className="text-xs text-slate-500">
            {visibleRows.length} records
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="table table-sm">
            <thead>
              <tr>
                {cfg.cols.map((column) => (
                  <th key={column[0]}>{column[0]}</th>
                ))}
                {hasAction && <th>Actions</th>}
              </tr>
            </thead>

            <tbody>
              {loading ? (
                <tr>
                  <td
                    colSpan={cfg.cols.length + (hasAction ? 1 : 0)}
                    className="py-10 text-center"
                  >
                    Loading...
                  </td>
                </tr>
              ) : pagedRows.length ? (
                pagedRows.map((row) => (
                  <tr key={row.id}>
                    {cfg.cols.map((column) => (
                      <td key={column[0]}>
                        {column[1](row)}
                      </td>
                    ))}

                    {hasAction && (
                      <td>
                        <div className="flex flex-wrap gap-2">
                          {cfg.editFields && (
                            <button
                              className="btn btn-outline btn-xs"
                              onClick={() => {
                                setEditId(row.id);
                                setForm(cfg.toForm(row));
                              }}
                            >
                              Edit
                            </button>
                          )}

                          {cfg.toggle && row.approvalStatus === 'PENDING' && row.userId && (
                            <>
                              <button
                                className="btn btn-success btn-xs"
                                onClick={() =>
                                  act(() =>
                                    api(`/admin/users/${row.userId}/approve`, {
                                      method: 'PATCH',
                                    })
                                  )
                                }
                              >
                                Approve
                              </button>
                              <button
                                className="btn btn-error btn-outline btn-xs"
                                onClick={() =>
                                  act(() =>
                                    api(`/admin/users/${row.userId}/reject`, {
                                      method: 'PATCH',
                                    })
                                  )
                                }
                              >
                                Reject
                              </button>
                            </>
                          )}

                          {cfg.toggle && row.approvalStatus === 'APPROVED' && (
                            <button
                              className="btn btn-outline btn-xs"
                              onClick={() =>
                                act(() =>
                                  api(
                                    `${cfg.ep}/${row.id}/active?value=${!row.active}`,
                                    { method: 'PATCH' }
                                  )
                                )
                              }
                            >
                              {row.active ? 'Deactivate' : 'Activate'}
                            </button>
                          )}

                          {cfg.del && (
                            <button
                              className="btn btn-error btn-outline btn-xs"
                              onClick={() => {
                                if (
                                  window.confirm(
                                    `Remove this record? Dependent records may prevent removal.`
                                  )
                                ) {
                                  act(() =>
                                    api(`${cfg.ep}/${row.id}`, {
                                      method: 'DELETE',
                                    })
                                  );
                                }
                              }}
                            >
                              Remove
                            </button>
                          )}
                        </div>
                      </td>
                    )}
                  </tr>
                ))
              ) : (
                <tr>
                  <td
                    colSpan={cfg.cols.length + (hasAction ? 1 : 0)}
                    className="py-10 text-center text-slate-500"
                  >
                    No records found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 p-3 text-xs">
          <span>
            Showing {visibleRows.length ? page * size + 1 : 0}–
            {Math.min((page + 1) * size, visibleRows.length)} of{' '}
            {visibleRows.length}
          </span>

          <div className="join">
            <button
              className="btn btn-xs join-item"
              disabled={page === 0}
              onClick={() => setPage(page - 1)}
            >
              Previous
            </button>
            <span className="btn btn-xs join-item btn-ghost">
              {pageCount ? page + 1 : 0} / {pageCount}
            </span>
            <button
              className="btn btn-xs join-item"
              disabled={page + 1 >= pageCount}
              onClick={() => setPage(page + 1)}
            >
              Next
            </button>
          </div>

          <select
            className="select select-bordered select-xs"
            value={size}
            onChange={(e) => {
              setSize(Number(e.target.value));
              setPage(0);
            }}
          >
            <option value="10">10 rows</option>
            <option value="25">25 rows</option>
            <option value="50">50 rows</option>
          </select>
        </div>
      </div>
    </section>
  );
}

function AttendanceRecords() {
  const [filters, setFilters] = useState({
    from: '',
    to: '',
    classId: '',
    subjectId: '',
    teacherId: '',
    q: '',
  });

  const [options, setOptions] = useState({
    classes: [],
    subjects: [],
    teachers: [],
  });

  const [data, setData] = useState({
    items: [],
    page: 0,
    size: 10,
    totalItems: 0,
    totalPages: 0,
  });

  const [page, setPage] = useState(0);
  const [size, setSize] = useState(10);
  const [detail, setDetail] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    Promise.all([
      api('/admin/classes'),
      api('/admin/subjects'),
      api('/admin/teachers'),
    ])
      .then(([classes, subjects, teachers]) => {
        setOptions({ classes, subjects, teachers });
      })
      .catch((e) => setError(e.message));
  }, []);

  const load = async (
    nextPage = page,
    currentSize = size,
    currentFilters = filters
  ) => {
    setLoading(true);
    setError('');

    try {
      const result = await api(
        `/admin/attendance-records?${queryString({
          ...currentFilters,
          page: nextPage,
          size: currentSize,
        })}`
      );

      setData(result);
      setPage(nextPage);
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load(0, size);
  }, []);

  const exportRows = async () => {
    try {
      let pageNo = 0;
      let all = [];

      do {
        const result = await api(
          `/admin/attendance-records?${queryString({
            ...filters,
            page: pageNo,
            size: 100,
          })}`
        );

        all = all.concat(result.items || []);
        pageNo++;

        if (pageNo >= result.totalPages) break;
      } while (true);

      saveCsv('attendance-records.csv', [
        [
          'Date',
          'Session',
          'Class',
          'Subject',
          'Teacher',
          'Students',
          'Present',
          'Absent',
          'Attendance %',
        ],
        ...all.map((r) => [
          r.date,
          r.sessionNo,
          r.className,
          r.subject,
          r.teacher,
          r.totalStudents,
          r.present,
          r.absent,
          r.attendancePercentage,
        ]),
      ]);
    } catch (e) {
      setError(e.message);
    }
  };

  const select = (key, label, values, name) => (
    <select
      className="select select-bordered select-sm w-full"
      value={filters[key]}
      onChange={(e) =>
        setFilters({ ...filters, [key]: e.target.value })
      }
    >
      <option value="">All {label}</option>
      {values.map((value) => (
        <option key={value.id} value={value.id}>
          {name(value)}
        </option>
      ))}
    </select>
  );

  return (
    <section className="space-y-4">
      <PageHeader
        title="Attendance Records"
        description="Search and inspect recorded class sessions."
        icon={Eye}
      />

      <div className="grid gap-3 rounded-2xl border border-slate-200 bg-white p-4 sm:grid-cols-2 xl:grid-cols-3">
        <label className="form-control">
          <span className="label-text mb-1">From</span>
          <input
            className="input input-bordered input-sm"
            type="date"
            value={filters.from}
            onChange={(e) =>
              setFilters({ ...filters, from: e.target.value })
            }
          />
        </label>

        <label className="form-control">
          <span className="label-text mb-1">To</span>
          <input
            className="input input-bordered input-sm"
            type="date"
            value={filters.to}
            onChange={(e) =>
              setFilters({ ...filters, to: e.target.value })
            }
          />
        </label>

        {select('classId', 'classes', options.classes, cls)}
        {select('subjectId', 'subjects', options.subjects, (s) => `${s.name} (${s.code})`)}
        {select('teacherId', 'teachers', options.teachers, (t) => t.fullName)}

        <label className="form-control">
          <span className="label-text mb-1">Search</span>
          <input
            className="input input-bordered input-sm"
            value={filters.q}
            placeholder="Class, subject, teacher"
            onChange={(e) =>
              setFilters({ ...filters, q: e.target.value })
            }
          />
        </label>

        <div className="flex items-end gap-2 sm:col-span-2 xl:col-span-3">
          <button
            className="btn btn-primary btn-sm"
            onClick={() => load(0)}
          >
            Apply filters
          </button>

          <button
            className="btn btn-ghost btn-sm"
            onClick={() => {
              const empty = {
                from: '',
                to: '',
                classId: '',
                subjectId: '',
                teacherId: '',
                q: '',
              };
              setFilters(empty);
              load(0, size, empty);
            }}
          >
            Reset
          </button>

          <button
            className="btn btn-outline btn-sm ml-auto gap-2"
            onClick={exportRows}
          >
            <Download size={15} />
            Export CSV
          </button>
        </div>
      </div>

      {error && (
        <div className="rounded-xl bg-rose-50 p-3 text-sm text-rose-700">
          {error}
        </div>
      )}

      <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white">
        <table className="table table-sm">
          <thead>
            <tr>
              {[
                'Date',
                'Class',
                'Subject',
                'Teacher',
                'Students',
                'Present',
                'Absent',
                'Rate',
                '',
              ].map((heading) => (
                <th key={heading}>{heading}</th>
              ))}
            </tr>
          </thead>

          <tbody>
            {loading ? (
              <tr>
                <td colSpan="9" className="py-12 text-center">
                  Loading attendance records...
                </td>
              </tr>
            ) : data.items?.length ? (
              data.items.map((row) => (
                <tr key={row.sheetId}>
                  <td>{row.date} · S{row.sessionNo}</td>
                  <td>{row.className}</td>
                  <td>{row.subject}</td>
                  <td>{row.teacher}</td>
                  <td>{row.totalStudents}</td>
                  <td className="font-semibold text-emerald-700">
                    {row.present}
                  </td>
                  <td className="font-semibold text-rose-700">
                    {row.absent}
                  </td>
                  <td>{row.attendancePercentage}%</td>
                  <td>
                    <button
                      className="btn btn-ghost btn-xs"
                      onClick={async () => {
                        try {
                          setDetail(
                            await api(
                              `/admin/attendance-records/${row.sheetId}`
                            )
                          );
                        } catch (e) {
                          setError(e.message);
                        }
                      }}
                    >
                      <Eye size={15} />
                    </button>
                  </td>
                </tr>
              ))
            ) : (
              <tr>
                <td
                  colSpan="9"
                  className="py-12 text-center text-slate-500"
                >
                  No attendance sessions found.
                </td>
              </tr>
            )}
          </tbody>
        </table>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 p-3 text-xs">
          <span>{data.totalItems} sessions</span>

          <div className="join">
            <button
              className="btn btn-xs join-item"
              disabled={page <= 0 || loading}
              onClick={() => load(page - 1)}
            >
              Previous
            </button>
            <span className="btn btn-xs join-item btn-ghost">
              {data.totalPages ? page + 1 : 0} / {data.totalPages}
            </span>
            <button
              className="btn btn-xs join-item"
              disabled={page + 1 >= data.totalPages || loading}
              onClick={() => load(page + 1)}
            >
              Next
            </button>
          </div>

          <select
            className="select select-bordered select-xs"
            value={size}
            onChange={(e) => {
              const nextSize = Number(e.target.value);
              setSize(nextSize);
              load(0, nextSize);
            }}
          >
            <option value="10">10 rows</option>
            <option value="25">25 rows</option>
            <option value="50">50 rows</option>
          </select>
        </div>
      </div>

      {detail && (
        <div className="modal modal-open" role="dialog" aria-modal="true">
          <div className="modal-box max-w-4xl">
            <div className="flex items-start justify-between">
              <div>
                <h3 className="text-lg font-bold">Session details</h3>
                <p className="text-sm text-slate-500">
                  {detail.record.className} · {detail.record.subject} · {detail.record.date}
                </p>
              </div>

              <button
                className="btn btn-ghost btn-sm"
                onClick={() => setDetail(null)}
              >
                <X size={18} />
              </button>
            </div>

            <div className="mt-4 overflow-x-auto">
              <table className="table table-sm">
                <thead>
                  <tr>
                    <th>Roll number</th>
                    <th>Student</th>
                    <th>Status</th>
                  </tr>
                </thead>

                <tbody>
                  {(detail.students || []).map((student) => (
                    <tr key={student.studentId}>
                      <td>{student.rollNo}</td>
                      <td>{student.fullName}</td>
                      <td>
                        <span
                          className={`badge badge-sm ${
                            student.status === 'PRESENT'
                              ? 'badge-success'
                              : 'badge-error'
                          }`}
                        >
                          {student.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="modal-action">
              <button
                className="btn btn-primary"
                onClick={() => setDetail(null)}
              >
                Close
              </button>
            </div>
          </div>

          <button
            className="modal-backdrop"
            onClick={() => setDetail(null)}
            aria-label="Close details"
          />
        </div>
      )}
    </section>
  );
}

function Reports() {
  const [filters, setFilters] = useState({
    from: '',
    to: '',
    classId: '',
    subjectId: '',
    teacherId: '',
  });

  const [options, setOptions] = useState({
    classes: [],
    subjects: [],
    teachers: [],
  });

  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [page, setPage] = useState(0);

  useEffect(() => {
    Promise.all([
      api('/admin/classes'),
      api('/admin/subjects'),
      api('/admin/teachers'),
    ])
      .then(([classes, subjects, teachers]) =>
        setOptions({ classes, subjects, teachers })
      )
      .catch((e) => setError(e.message));
  }, []);

  const generate = async (
    nextPage = page,
    currentFilters = filters
  ) => {
    setLoading(true);
    setError('');

    try {
      const result = await api(
        `/admin/reports?${queryString({
          ...currentFilters,
          page: nextPage,
          size: 10,
        })}`
      );

      setReport(result);
      setPage(nextPage);
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    generate(0);
  }, []);

  const exportCsv = () => {
    if (!report) return;

    saveCsv('attendance-report.csv', [
      [
        'Date',
        'Class',
        'Subject',
        'Teacher',
        'Students',
        'Present',
        'Absent',
        'Attendance %',
      ],
      ...(report.records?.items || []).map((r) => [
        r.date,
        r.className,
        r.subject,
        r.teacher,
        r.totalStudents,
        r.present,
        r.absent,
        r.attendancePercentage,
      ]),
    ]);
  };

  const filterSelect = (key, label, values, labelFor) => (
    <label className="form-control">
      <span className="label-text mb-1">{label}</span>
      <select
        className="select select-bordered select-sm"
        value={filters[key]}
        onChange={(e) =>
          setFilters({ ...filters, [key]: e.target.value })
        }
      >
        <option value="">All {label.toLowerCase()}s</option>
        {values.map((value) => (
          <option key={value.id} value={value.id}>
            {labelFor(value)}
          </option>
        ))}
      </select>
    </label>
  );

  return (
    <section className="space-y-4">
      <PageHeader
        title="Attendance Reports"
        description="Review attendance performance across classes and subjects."
        icon={Download}
      />

      <div className="grid gap-3 rounded-2xl border border-slate-200 bg-white p-4 sm:grid-cols-2 xl:grid-cols-5">
        <label className="form-control">
          <span className="label-text mb-1">From</span>
          <input
            className="input input-bordered input-sm"
            type="date"
            value={filters.from}
            onChange={(e) =>
              setFilters({ ...filters, from: e.target.value })
            }
          />
        </label>

        <label className="form-control">
          <span className="label-text mb-1">To</span>
          <input
            className="input input-bordered input-sm"
            type="date"
            value={filters.to}
            onChange={(e) =>
              setFilters({ ...filters, to: e.target.value })
            }
          />
        </label>

        {filterSelect('classId', 'Class', options.classes, cls)}
        {filterSelect('subjectId', 'Subject', options.subjects, (s) => s.name)}
        {filterSelect('teacherId', 'Teacher', options.teachers, (t) => t.fullName)}

        <div className="flex items-end gap-2 sm:col-span-2 xl:col-span-5">
          <button
            className="btn btn-primary btn-sm"
            onClick={() => generate(0)}
          >
            Generate report
          </button>

          <button
            className="btn btn-ghost btn-sm"
            onClick={() => {
              const empty = {
                from: '',
                to: '',
                classId: '',
                subjectId: '',
                teacherId: '',
              };

              setFilters(empty);
              generate(0, empty);
            }}
          >
            Reset
          </button>
        </div>
      </div>

      {error && (
        <div className="rounded-xl bg-rose-50 p-3 text-sm text-rose-700">
          {error}
        </div>
      )}

      {loading ? (
        <div className="h-56 animate-pulse rounded-2xl bg-slate-200" />
      ) : report ? (
        <>
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            {[
              ['Sessions', report.totalSessions],
              ['Student records', report.totalStudents],
              ['Present', report.present],
              ['Attendance rate', `${report.attendancePercentage}%`],
            ].map(([title, value]) => (
              <div
                key={title}
                className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
              >
                <p className="text-xs font-semibold text-slate-500">
                  {title}
                </p>
                <p className="mt-2 text-2xl font-extrabold text-slate-900">
                  {value ?? 0}
                </p>
              </div>
            ))}
          </div>

          <div className="grid gap-4 xl:grid-cols-2">
            <section className="rounded-2xl border border-slate-200 bg-white p-4">
              <h3 className="mb-4 font-bold text-slate-900">
                Daily attendance trend
              </h3>

              {report.trend?.length ? (
                <div className="space-y-3">
                  {report.trend.slice(-12).map((day) => {
                    const total =
                      Number(day.present || 0) +
                      Number(day.absent || 0);

                    const percentage = total
                      ? (Number(day.present || 0) / total) * 100
                      : 0;

                    return (
                      <div
                        key={day.date}
                        className="grid grid-cols-[5rem_1fr_3rem] items-center gap-3 text-xs"
                      >
                        <span className="text-slate-500">
                          {day.date?.slice(5)}
                        </span>

                        <div className="h-2 overflow-hidden rounded-full bg-slate-100">
                          <div
                            className="h-full rounded-full bg-blue-600"
                            style={{ width: `${percentage}%` }}
                          />
                        </div>

                        <b className="text-slate-700">
                          {percentage.toFixed(1)}%
                        </b>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <p className="py-8 text-center text-sm text-slate-500">
                  No sessions in this range.
                </p>
              )}
            </section>

            <section className="rounded-2xl border border-slate-200 bg-white p-4">
              <h3 className="mb-4 font-bold text-slate-900">
                Subject attendance
              </h3>

              {report.subjects?.length ? (
                <div className="space-y-4">
                  {report.subjects.slice(0, 5).map((subject) => (
                    <div key={subject.subject}>
                      <div className="mb-1 flex justify-between text-xs">
                        <span className="font-medium text-slate-700">
                          {subject.subject}
                        </span>
                        <b>{subject.percentage}%</b>
                      </div>

                      <div className="h-2 overflow-hidden rounded-full bg-slate-100">
                        <div
                          className="h-full rounded-full bg-blue-600"
                          style={{
                            width: `${Math.min(
                              100,
                              Number(subject.percentage) || 0
                            )}%`,
                          }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="py-8 text-center text-sm text-slate-500">
                  No subject data in this range.
                </p>
              )}
            </section>
          </div>

          <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
            <div className="flex items-center justify-between p-4">
              <h3 className="font-bold">Attendance sessions</h3>
              <button
                className="btn btn-outline btn-sm gap-2"
                onClick={exportCsv}
              >
                <Download size={15} />
                Export CSV
              </button>
            </div>

            <div className="overflow-x-auto">
              <table className="table table-sm">
                <thead>
                  <tr>
                    <th>Date</th>
                    <th>Class</th>
                    <th>Subject</th>
                    <th>Teacher</th>
                    <th>Present</th>
                    <th>Absent</th>
                    <th>Rate</th>
                  </tr>
                </thead>

                <tbody>
                  {report.records?.items?.length ? (
                    report.records.items.map((row) => (
                      <tr key={row.sheetId}>
                        <td>{row.date}</td>
                        <td>{row.className}</td>
                        <td>{row.subject}</td>
                        <td>{row.teacher}</td>
                        <td className="text-emerald-700">{row.present}</td>
                        <td className="text-rose-700">{row.absent}</td>
                        <td>{row.attendancePercentage}%</td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan="7" className="py-10 text-center">
                        No records match this report.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            <div className="flex items-center justify-between border-t border-slate-100 p-3 text-xs">
              <span>{report.records?.totalItems || 0} sessions</span>

              <div className="join">
                <button
                  className="btn btn-xs join-item"
                  disabled={page <= 0}
                  onClick={() => generate(page - 1)}
                >
                  Previous
                </button>
                <span className="btn btn-xs join-item btn-ghost">
                  {report.records?.totalPages
                    ? page + 1
                    : 0}{' '}
                  / {report.records?.totalPages || 0}
                </span>
                <button
                  className="btn btn-xs join-item"
                  disabled={
                    page + 1 >= (report.records?.totalPages || 0)
                  }
                  onClick={() => generate(page + 1)}
                >
                  Next
                </button>
              </div>
            </div>
          </section>
        </>
      ) : null}
    </section>
  );
}

function SettingsPage({ user, onUserUpdate }) {
  const [profile, setProfile] = useState(null);
  const [password, setPassword] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  });

  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  useEffect(() => {
    api('/admin/profile')
      .then(setProfile)
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, []);

  const saveProfile = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    setNotice('');

    try {
      const saved = await api('/admin/profile', {
        method: 'PUT',
        body: profile,
      });

      const nextUser = {
        ...user,
        fullName: saved.fullName,
        email: saved.email,
      };

      onUserUpdate?.(nextUser);
      setProfile(saved);
      setNotice('Profile updated successfully.');
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  };

  const changePassword = async (e) => {
    e.preventDefault();
    setError('');
    setNotice('');

    if (password.newPassword !== password.confirmPassword) {
      setError('New password and confirmation do not match.');
      return;
    }

    setBusy(true);

    try {
      await api('/admin/change-password', {
        method: 'POST',
        body: password,
      });

      setPassword({
        currentPassword: '',
        newPassword: '',
        confirmPassword: '',
      });

      setNotice('Password changed successfully.');
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="space-y-4">
      <PageHeader
        title="Settings"
        description="Manage your administrator account and security."
        icon={LockKeyhole}
      />

      {error && (
        <div className="rounded-xl bg-rose-50 p-3 text-sm text-rose-700">
          {error}
        </div>
      )}

      {notice && (
        <div className="rounded-xl bg-emerald-50 p-3 text-sm text-emerald-700">
          {notice}
        </div>
      )}

      {loading ? (
        <div className="h-56 animate-pulse rounded-2xl bg-slate-200" />
      ) : profile ? (
        <div className="grid gap-4 xl:grid-cols-2">
          <form
            onSubmit={saveProfile}
            className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5"
          >
            <h3 className="flex items-center gap-2 font-bold">
              <UserRound size={18} />
              Profile settings
            </h3>

            <label className="form-control">
              <span className="label-text mb-1">Full name</span>
              <input
                className="input input-bordered"
                required
                maxLength={120}
                value={profile.fullName || ''}
                onChange={(e) =>
                  setProfile({
                    ...profile,
                    fullName: e.target.value,
                  })
                }
              />
            </label>

            <label className="form-control">
              <span className="label-text mb-1">Email</span>
              <input
                className="input input-bordered"
                type="email"
                required
                value={profile.email || ''}
                onChange={(e) =>
                  setProfile({
                    ...profile,
                    email: e.target.value,
                  })
                }
              />
            </label>

            <label className="form-control">
              <span className="label-text mb-1">Phone</span>
              <input
                className="input input-bordered"
                inputMode="numeric"
                maxLength={10}
                value={profile.phone || ''}
                onChange={(e) =>
                  setProfile({
                    ...profile,
                    phone: e.target.value.replace(/\D/g, '').slice(0, 10),
                  })
                }
              />
            </label>

            <button className="btn btn-primary" disabled={busy}>
              Save profile
            </button>
          </form>

          <form
            onSubmit={changePassword}
            className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5"
          >
            <h3 className="flex items-center gap-2 font-bold">
              <LockKeyhole size={18} />
              Change password
            </h3>

            {[
              ['currentPassword', 'Current password'],
              ['newPassword', 'New password'],
              ['confirmPassword', 'Confirm new password'],
            ].map(([key, label]) => (
              <label key={key} className="form-control">
                <span className="label-text mb-1">{label}</span>
                <input
                  className="input input-bordered"
                  type="password"
                  required
                  minLength={key === 'currentPassword' ? undefined : 8}
                  value={password[key]}
                  onChange={(e) =>
                    setPassword({
                      ...password,
                      [key]: e.target.value,
                    })
                  }
                  autoComplete={
                    key === 'currentPassword'
                      ? 'current-password'
                      : 'new-password'
                  }
                />
              </label>
            ))}

            <button className="btn btn-primary" disabled={busy}>
              Update password
            </button>
          </form>
        </div>
      ) : null}
    </section>
  );
}

const DAYS = [
  [1, 'Monday'],
  [2, 'Tuesday'],
  [3, 'Wednesday'],
  [4, 'Thursday'],
  [5, 'Friday'],
  [6, 'Saturday'],
  [7, 'Sunday'],
];

const dayLabel = (day) => DAYS.find(([num]) => num === Number(day))?.[1] || day;

const formatTime = (time) => (time ? String(time).slice(0, 5) : '');

function ScheduleManager() {
  const [rows, setRows] = useState([]);
  const [assignments, setAssignments] = useState([]);
  const [form, setForm] = useState({
    assignmentId: '',
    dayOfWeek: '1',
    startTime: '09:00',
    endTime: '10:00',
    location: '',
  });
  const [editId, setEditId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const load = async () => {
    setLoading(true);
    setError('');
    try {
      const [schedData, assignData] = await Promise.all([
        api('/admin/schedule'),
        api('/admin/assignments'),
      ]);
      setRows(Array.isArray(schedData) ? schedData : []);
      setAssignments(Array.isArray(assignData) ? assignData : []);
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const reset = () => {
    setEditId(null);
    setForm({
      assignmentId: '',
      dayOfWeek: '1',
      startTime: '09:00',
      endTime: '10:00',
      location: '',
    });
  };

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    setNotice('');
    setBusy(true);
    try {
      const payload = {
        assignmentId: Number(form.assignmentId),
        dayOfWeek: Number(form.dayOfWeek),
        startTime: form.startTime,
        endTime: form.endTime,
        location: form.location.trim() || null,
      };
      await api(editId ? `/admin/schedule/${editId}` : '/admin/schedule', {
        method: editId ? 'PUT' : 'POST',
        body: payload,
      });
      setNotice(editId ? 'Schedule updated.' : 'Schedule added.');
      reset();
      await load();
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  };

  const startEdit = (row) => {
    const match = assignments.find(
      (a) =>
        a.teacher === row.teacher &&
        a.subject === row.subject &&
        a.className === row.className
    );
    setEditId(row.id);
    setError('');
    setNotice('');
    setForm({
      assignmentId: match ? String(match.id) : '',
      dayOfWeek: String(row.dayOfWeek),
      startTime: formatTime(row.startTime),
      endTime: formatTime(row.endTime),
      location: row.location || '',
    });
  };

  const remove = async (id) => {
    if (!window.confirm('Delete this schedule entry?')) return;
    setError('');
    setNotice('');
    try {
      await api(`/admin/schedule/${id}`, { method: 'DELETE' });
      setNotice('Schedule deleted.');
      await load();
    } catch (e) {
      setError(e.message);
    }
  };

  return (
    <section className="space-y-4">
      <form
        onSubmit={submit}
        className="grid gap-3 rounded-2xl border border-slate-200 bg-white p-4 sm:grid-cols-2 xl:grid-cols-3"
      >
        <select
          className="select select-bordered select-sm w-full"
          required
          value={form.assignmentId}
          onChange={(e) => setForm({ ...form, assignmentId: e.target.value })}
        >
          <option value="">Select Teacher / Subject / Class</option>
          {assignments.map((a) => (
            <option key={a.id} value={a.id}>
              {a.teacher} — {a.subject} ({a.className})
            </option>
          ))}
        </select>

        <select
          className="select select-bordered select-sm w-full"
          required
          value={form.dayOfWeek}
          onChange={(e) => setForm({ ...form, dayOfWeek: e.target.value })}
        >
          {DAYS.map(([num, label]) => (
            <option key={num} value={num}>
              {label}
            </option>
          ))}
        </select>

        <input
          className="input input-bordered input-sm w-full"
          type="text"
          maxLength={100}
          placeholder="Room / Location (optional)"
          value={form.location}
          onChange={(e) => setForm({ ...form, location: e.target.value })}
        />

        <label className="flex items-center gap-2 text-xs text-slate-600">
          <span className="w-12 shrink-0">Start</span>
          <input
            className="input input-bordered input-sm w-full"
            type="time"
            required
            value={form.startTime}
            onChange={(e) => setForm({ ...form, startTime: e.target.value })}
          />
        </label>

        <label className="flex items-center gap-2 text-xs text-slate-600">
          <span className="w-12 shrink-0">End</span>
          <input
            className="input input-bordered input-sm w-full"
            type="time"
            required
            value={form.endTime}
            onChange={(e) => setForm({ ...form, endTime: e.target.value })}
          />
        </label>

        <div className="flex items-center gap-2">
          <button
            className="btn btn-primary btn-sm"
            disabled={busy || assignments.length === 0}
          >
            {editId ? 'Save changes' : 'Add Schedule'}
          </button>
          {editId && (
            <button type="button" className="btn btn-ghost btn-sm" onClick={reset}>
              Cancel
            </button>
          )}
        </div>
      </form>

      {assignments.length === 0 && !loading && (
        <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm text-amber-800">
          No teacher assignments found yet. Add one under{' '}
          <strong>Teacher Assignments</strong> first.
        </div>
      )}

      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700">
          {error}
        </div>
      )}

      {notice && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-700">
          {notice}
        </div>
      )}

      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="flex items-center justify-between border-b border-slate-100 p-4">
          <h3 className="font-bold text-slate-900">Weekly Schedule</h3>
          <span className="text-xs text-slate-500">{rows.length} entries</span>
        </div>

        <div className="overflow-x-auto">
          <table className="table table-sm">
            <thead>
              <tr>
                <th>Day</th>
                <th>Time</th>
                <th>Teacher</th>
                <th>Subject</th>
                <th>Class</th>
                <th>Location</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={7} className="py-10 text-center">
                    Loading...
                  </td>
                </tr>
              ) : rows.length ? (
                rows.map((row) => (
                  <tr key={row.id}>
                    <td className="font-semibold">{dayLabel(row.dayOfWeek)}</td>
                    <td>
                      {formatTime(row.startTime)} – {formatTime(row.endTime)}
                    </td>
                    <td>{row.teacher}</td>
                    <td>
                      {row.subject} {row.code ? `(${row.code})` : ''}
                    </td>
                    <td>{row.className}</td>
                    <td>{row.location || '—'}</td>
                    <td>
                      <div className="flex gap-2">
                        <button
                          className="btn btn-outline btn-xs"
                          onClick={() => startEdit(row)}
                        >
                          Edit
                        </button>
                        <button
                          className="btn btn-error btn-outline btn-xs"
                          onClick={() => remove(row.id)}
                        >
                          Remove
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={7} className="py-10 text-center text-slate-500">
                    No schedule entries yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
}

export default function Admin({
  section = 'dashboard',
  onNavigate,
  user,
  onUserUpdate,
}) {
  const tab = section;
  const cfg = SECTIONS.find((item) => item.key === tab);

  return (
    <div className="min-w-0 space-y-5">
      {tab === 'dashboard' ? (
        <>
          <Stats />

          <DashboardPanels
            role="ADMIN"
            onNavigate={onNavigate}
          />

          <PendingUsers />
        </>
      ) : cfg ? (
        <Section key={tab} cfg={cfg} />
      ) : tab === 'schedule' ? (
        <ScheduleManager />
      ) : tab === 'attendance-records' ? (
        <AttendanceRecords />
      ) : tab === 'reports' ? (
        <Reports />
      ) : tab === 'settings' ? (
        <SettingsPage
          user={user}
          onUserUpdate={onUserUpdate}
        />
      ) : null}
    </div>
  );
}
