import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { apiFetch, formatApiError } from '../api.js';
import { WORK_STATUS_RU } from '../data/workStatusLabels.js';

const REVIEWERS_PAGE_SIZE = 15;
const READINGS_PHASE_RU = {
  SCHEDULE_NOT_SET: 'Расписание не задано',
  PRE_SUBMISSION: 'Приём ещё не открыт',
  SUBMISSION_OPEN: 'Идёт приём работ',
  BETWEEN_SUBMISSION_AND_READING: 'Приём завершён (до начала чтений)',
  READING_ONGOING: 'Идут чтения',
  FINISHED: 'Чтения завершены',
};

function PlusIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden>
      <path d="M12 5v14" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
      <path d="M5 12h14" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}

function TrashIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden>
      <path
        d="M3 6h18"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M8 6V4h8v2"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M6 6l1 16h10l1-16"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path d="M10 11v6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
      <path d="M14 11v6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}

function BanIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden>
      <path
        d="M12 22a10 10 0 110-20 10 10 0 010 20z"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M5.5 18.5L18.5 5.5"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function UnbanIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden>
      <path
        d="M9 12l2 2 4-4"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M12 22a10 10 0 110-20 10 10 0 010 20z"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function roleLabelRu(role) {
  if (role === 'ADMIN') return 'Администратор';
  if (role === 'REVIEWER') return 'Рецензент';
  if (role === 'AUTHOR') return 'Автор';
  return role || '—';
}

function RoleIcon({ role }) {
  const label = roleLabelRu(role);
  const cls =
    role === 'ADMIN' ? 'admin' : role === 'REVIEWER' ? 'reviewer' : role === 'AUTHOR' ? 'author' : 'default';

  let icon = null;
  if (role === 'ADMIN') {
    icon = (
      <>
        <path
          d="M12 2l7 4v6c0 5-3.5 9.4-7 10-3.5-.6-7-5-7-10V6l7-4z"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M9.5 12l1.7 1.7 3.3-3.7"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </>
    );
  } else if (role === 'REVIEWER') {
    icon = (
      <>
        <path
          d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M12 15a3 3 0 100-6 3 3 0 000 6z"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </>
    );
  } else {
    icon = (
      <>
        <path
          d="M20 21v-2a4 4 0 00-4-4H8a4 4 0 00-4 4v2"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M12 11a4 4 0 100-8 4 4 0 000 8z"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </>
    );
  }

  return (
    <div className={`admin-role-icon admin-role-icon--${cls}`} aria-label={label} title={label}>
      <div className="admin-role-icon-btn" role="img" aria-hidden>
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
          {icon}
        </svg>
      </div>
      <div className="admin-role-icon-pop" aria-hidden>
        {label}
      </div>
    </div>
  );
}

export default function Admin() {
  const [tab, setTab] = useState('users');
  const [err, setErr] = useState('');
  const [ok, setOk] = useState('');

  const [users, setUsers] = useState([]);
  const [reviewers, setReviewers] = useState([]);
  const [worksPage, setWorksPage] = useState(null);
  const [worksPageNum, setWorksPageNum] = useState(0);
  const [worksQuery, setWorksQuery] = useState('');
  const [worksStatusFilter, setWorksStatusFilter] = useState('');
  const [worksMissingReviewerOnly, setWorksMissingReviewerOnly] = useState(false);
  const [worksSort, setWorksSort] = useState({ key: 'id', dir: 'desc' }); // dir: asc|desc
  const [directions, setDirections] = useState([]);
  const [directionsQuery, setDirectionsQuery] = useState('');
  const [schedule, setSchedule] = useState(null);
  const [scheduleForm, setScheduleForm] = useState({
    submissionOpen: '',
    submissionClose: '',
    readingStart: '',
    readingEnd: '',
  });

  const [dirForm, setDirForm] = useState({ code: '', name: '', description: '', reviewerId: '' });
  const [revForm, setRevForm] = useState({
    firstName: '',
    lastName: '',
    middleName: '',
    email: '',
    password: '',
    organization: '',
    directionId: '',
  });
  const [reviewersQuery, setReviewersQuery] = useState('');
  const [reviewersDirectionFilter, setReviewersDirectionFilter] = useState('');
  const [reviewersPage, setReviewersPage] = useState(0);
  const [reviewerModalOpen, setReviewerModalOpen] = useState(false);
  const [reviewerBusy, setReviewerBusy] = useState(false);
  const [assign, setAssign] = useState({ directionId: '', reviewerId: '' });
  const [delWorkId, setDelWorkId] = useState('');
  const [usersQuery, setUsersQuery] = useState('');
  const [usersRoleFilter, setUsersRoleFilter] = useState('');
  const [usersEnabledFilter, setUsersEnabledFilter] = useState('');
  const [usersPage, setUsersPage] = useState(0);

  const currentYear = new Date().getFullYear();
  const [committeeType, setCommitteeType] = useState('PROGRAM');
  const [committeeYears, setCommitteeYears] = useState([]);
  const [committeeYear, setCommitteeYear] = useState(currentYear);
  const [committeeEntries, setCommitteeEntries] = useState([]);
  const [committeeBusy, setCommitteeBusy] = useState(false);

  async function loadUsers() {
    const u = await apiFetch('/api/admin/users');
    setUsers(u || []);
  }

  async function loadReviewers() {
    const r = await apiFetch('/api/admin/users/reviewers');
    setReviewers(r || []);
  }

  async function loadDirections() {
    const d = await apiFetch('/api/admin/directions');
    setDirections(d || []);
  }

  async function loadWorks(page) {
    const w = await apiFetch(`/api/admin/works?page=${page}&size=15`);
    setWorksPage(w);
    setWorksPageNum(page);
  }

  function formatPersonShort(u) {
    if (!u) return '';
    const fi = u.firstName ? `${u.firstName[0]}.` : '';
    const mi = u.middleName ? `${u.middleName[0]}.` : '';
    return [u.lastName, `${fi}${mi}`.trim()].filter(Boolean).join(' ').trim();
  }

  function formatPersonFull(u) {
    if (!u) return '';
    return [u.lastName, u.firstName, u.middleName].filter(Boolean).join(' ').trim();
  }

  function normalizeNameToInitials(s) {
    const raw = String(s || '').trim();
    if (!raw) return '';
    // If string already has initials with dots, just compact spaces: "Я. Ю." -> "Я.Ю."
    if (raw.includes('.')) {
      return raw.replace(/\s+/g, ' ').replace(/([А-ЯA-Z])\.\s+([А-ЯA-Z])\./g, '$1.$2.').trim();
    }
    // Expect "Фамилия Имя Отчество" (or without patronymic)
    const parts = raw.split(/\s+/).filter(Boolean);
    if (parts.length === 1) return parts[0];
    const last = parts[0];
    const first = parts[1] || '';
    const middle = parts[2] || '';
    const fi = first ? `${first[0]}.` : '';
    const mi = middle ? `${middle[0]}.` : '';
    return [last, `${fi}${mi}`.trim()].filter(Boolean).join(' ').trim();
  }

  function parseLastAndInitials(s) {
    const raw = String(s || '').trim();
    if (!raw) return null;
    const parts = raw.split(/\s+/).filter(Boolean);
    if (!parts.length) return null;
    const last = parts[0].toLowerCase();
    const rest = parts.slice(1).join(' ');
    const letters = rest.replace(/[^A-Za-zА-Яа-яЁё]/g, '');
    const fi = letters[0] ? letters[0].toLowerCase() : '';
    const mi = letters[1] ? letters[1].toLowerCase() : '';
    return { last, fi, mi, lettersLen: letters.length };
  }

  function samePersonByInitials(a, b) {
    const pa = parseLastAndInitials(a);
    const pb = parseLastAndInitials(b);
    if (!pa || !pb) return false;
    if (!pa.last || !pb.last) return false;
    if (pa.last !== pb.last) return false;
    if (!pa.fi || !pb.fi) return false;
    if (pa.fi !== pb.fi) return false;
    // patronymic initial may be absent in one representation (treat as same)
    if (pa.mi && pb.mi && pa.mi !== pb.mi) return false;
    return true;
  }

  function formatWorkAuthors(w) {
    const primary = w?.author ? normalizeNameToInitials(formatPersonFull(w.author)) : '';
    const extra = String(w?.authorsLine || '')
      .split(/[\n,;·]+/g)
      .map((s) => s.trim())
      .filter(Boolean);
    const list = [];
    if (primary) list.push(primary);
    for (const v of extra) {
      const norm = normalizeNameToInitials(v);
      if (!norm) continue;
      if (primary && (String(norm).toLowerCase() === String(primary).toLowerCase() || samePersonByInitials(norm, primary))) {
        continue;
      }
      // de-dup inside extras (e.g. "Сидорова М." + "Сидорова М.А.")
      const existingIdx = list.findIndex((x) => samePersonByInitials(x, norm) || String(x).toLowerCase() === String(norm).toLowerCase());
      if (existingIdx >= 0) {
        const ex = list[existingIdx];
        const pEx = parseLastAndInitials(ex);
        const pNorm = parseLastAndInitials(norm);
        // Keep the more detailed variant (more initials)
        if ((pNorm?.lettersLen || 0) > (pEx?.lettersLen || 0)) {
          list[existingIdx] = norm;
        }
        continue;
      }
      list.push(norm);
    }
    return list.length ? list.join(', ') : '—';
  }

  function statusClass(status) {
    if (status === 'APPROVED') return 'approved';
    if (status === 'REJECTED') return 'rejected';
    if (status === 'REVISION_REQUIRED') return 'revision';
    if (status === 'UNDER_REVIEW') return 'review';
    if (status === 'SUBMITTED') return 'submitted';
    return 'default';
  }

  function reviewerRequired(status) {
    return (
      status === 'UNDER_REVIEW' ||
      status === 'REVISION_REQUIRED' ||
      status === 'APPROVED' ||
      status === 'REJECTED'
    );
  }

  function toggleWorksSort(key) {
    setWorksSort((prev) => {
      if (prev.key !== key) return { key, dir: 'asc' };
      return { key, dir: prev.dir === 'asc' ? 'desc' : 'asc' };
    });
  }

  function compareNullable(a, b) {
    if (a == null && b == null) return 0;
    if (a == null) return -1;
    if (b == null) return 1;
    return 0;
  }

  function sortWorks(list) {
    const { key, dir } = worksSort || {};
    const mul = dir === 'desc' ? -1 : 1;

    return [...list].sort((a, b) => {
      if (key === 'id') return mul * ((a.id ?? 0) - (b.id ?? 0));
      if (key === 'title') return mul * String(a.title || '').localeCompare(String(b.title || ''), 'ru');
      if (key === 'authors') return mul * String(formatWorkAuthors(a) || '').localeCompare(String(formatWorkAuthors(b) || ''), 'ru');
      if (key === 'reviewer') {
        const ar = a.reviewer ? normalizeNameToInitials(formatPersonFull(a.reviewer)) : '';
        const br = b.reviewer ? normalizeNameToInitials(formatPersonFull(b.reviewer)) : '';
        return mul * String(ar).localeCompare(String(br), 'ru');
      }
      return 0;
    });
  }

  function WorkStatusIcon({ status }) {
    const title = WORK_STATUS_RU[status] || status;
    let icon = null;
    const statusClass =
      status === 'APPROVED'
        ? 'approved'
        : status === 'REJECTED'
          ? 'rejected'
          : status === 'REVISION_REQUIRED'
            ? 'revision'
            : status === 'UNDER_REVIEW'
              ? 'review'
              : status === 'SUBMITTED'
                ? 'submitted'
                : 'default';

    if (status === 'APPROVED') {
      icon = (
        <path
          d="M20 6L9 17l-5-5"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      );
    } else if (status === 'REJECTED') {
      icon = (
        <>
          <path d="M18 6L6 18" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
          <path d="M6 6l12 12" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
        </>
      );
    } else if (status === 'REVISION_REQUIRED') {
      icon = (
        <>
          <path
            d="M12 20h9"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M16.5 3.5a2.1 2.1 0 013 3L7 19l-4 1 1-4L16.5 3.5z"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </>
      );
    } else if (status === 'UNDER_REVIEW') {
      icon = (
        <>
          <path
            d="M12 2a10 10 0 1010 10"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M12 6v6l4 2"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </>
      );
    } else if (status === 'SUBMITTED') {
      icon = (
        <>
          <path
            d="M22 2L11 13"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M22 2l-7 20-4-9-9-4 20-7z"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </>
      );
    } else {
      icon = (
        <>
          <path
            d="M12 22a10 10 0 110-20 10 10 0 010 20z"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path d="M12 16v-4" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
          <path d="M12 8h.01" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
        </>
      );
    }

    return (
      <div className={`author-work-status author-work-status--${statusClass}`} aria-label={title}>
        <div className="author-work-status-icon" role="img" aria-hidden>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
            {icon}
          </svg>
        </div>
        <div className="author-work-status-pop" aria-hidden>
          {title}
        </div>
      </div>
    );
  }

  async function loadCommitteeYears() {
    const ys = await apiFetch('/api/admin/committees/years');
    setCommitteeYears(Array.isArray(ys) ? ys : []);
    return Array.isArray(ys) ? ys : [];
  }

  async function loadCommittee(type, year) {
    const data = await apiFetch(`/api/admin/committees?type=${type}&year=${year}`);
    const list = Array.isArray(data) ? data : [];
    setCommitteeEntries(
      [...list].sort((a, b) => (a.orderIndex ?? 0) - (b.orderIndex ?? 0)).map((e) => ({
        groupTitle: e.groupTitle || '',
        personName: e.personName || '',
        personInfo: e.personInfo || '',
        orderIndex: e.orderIndex ?? 0,
      }))
    );
  }

  function toInputDateTime(value) {
    if (!value) return '';
    const d = new Date(value);
    if (Number.isNaN(d.getTime())) return '';
    const pad = (n) => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
  }

  async function loadSchedule() {
    const s = await apiFetch('/api/admin/readings/schedule');
    setSchedule(s);
    setScheduleForm({
      submissionOpen: toInputDateTime(s.submissionOpen),
      submissionClose: toInputDateTime(s.submissionClose),
      readingStart: toInputDateTime(s.readingStart),
      readingEnd: toInputDateTime(s.readingEnd),
    });
  }

  useEffect(() => {
    if (tab !== 'users') return;
    let c = false;
    (async () => {
      try {
        await loadUsers();
      } catch (ex) {
        if (!c) setErr(formatApiError(ex.body || ex));
      }
    })();
    return () => {
      c = true;
    };
  }, [tab]);

  useEffect(() => {
    if (tab !== 'users') return;
    setUsersPage(0);
  }, [tab, usersQuery, usersRoleFilter, usersEnabledFilter]);

  useEffect(() => {
    if (tab !== 'reviewers') return;
    let c = false;
    (async () => {
      try {
        await loadReviewers();
        const d = await apiFetch('/api/admin/directions');
        const list = d || [];
        if (!c) {
          setDirections(list);
          setRevForm((prev) => ({
            ...prev,
            directionId: prev.directionId || (list?.[0]?.id ? String(list[0].id) : ''),
          }));
        }
      } catch (ex) {
        if (!c) setErr(formatApiError(ex.body || ex));
      }
    })();
    return () => {
      c = true;
    };
  }, [tab]);

  useEffect(() => {
    if (tab !== 'reviewers') return;
    setReviewersPage(0);
  }, [tab, reviewersQuery, reviewersDirectionFilter]);

  useEffect(() => {
    if (!reviewerModalOpen) return undefined;
    const onKey = (e) => {
      if (e.key === 'Escape') setReviewerModalOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [reviewerModalOpen]);

  useEffect(() => {
    if (tab !== 'works') return;
    let c = false;
    (async () => {
      try {
        await loadWorks(0);
      } catch (ex) {
        if (!c) setErr(formatApiError(ex.body || ex));
      }
    })();
    return () => {
      c = true;
    };
  }, [tab]);

  useEffect(() => {
    if (tab !== 'directions') return;
    let c = false;
    (async () => {
      try {
        await loadDirections();
        await loadReviewers();
      } catch (ex) {
        if (!c) setErr(formatApiError(ex.body || ex));
      }
    })();
    return () => {
      c = true;
    };
  }, [tab]);

  useEffect(() => {
    if (tab !== 'schedule') return;
    let c = false;
    (async () => {
      try {
        await loadSchedule();
      } catch (ex) {
        if (!c) setErr(formatApiError(ex.body || ex));
      }
    })();
    return () => {
      c = true;
    };
  }, [tab]);

  useEffect(() => {
    if (tab !== 'committees') return;
    let c = false;
    (async () => {
      try {
        setErr('');
        setOk('');
        const ys = await loadCommitteeYears();
        if (!c) {
          const preferred = ys.includes(currentYear) ? currentYear : ys[0] ?? currentYear;
          setCommitteeYear(preferred);
        }
      } catch (ex) {
        if (!c) setErr(formatApiError(ex.body || ex));
      }
    })();
    return () => {
      c = true;
    };
  }, [tab, currentYear]);

  useEffect(() => {
    if (tab !== 'committees') return;
    let c = false;
    (async () => {
      try {
        setErr('');
        await loadCommittee(committeeType, committeeYear);
      } catch (ex) {
        if (!c) setErr(formatApiError(ex.body || ex));
      }
    })();
    return () => {
      c = true;
    };
  }, [tab, committeeType, committeeYear]);

  function setCommitteeEntryAt(idx, patch) {
    setCommitteeEntries((prev) => prev.map((e, i) => (i === idx ? { ...e, ...patch } : e)));
  }

  function addCommitteeEntry() {
    setCommitteeEntries((prev) => {
      const maxOrder = prev.reduce((m, e) => Math.max(m, Number(e.orderIndex) || 0), 0);
      return [
        ...prev,
        {
          groupTitle: 'Члены комитета',
          personName: '',
          personInfo: '',
          orderIndex: maxOrder ? maxOrder + 1 : 10,
        },
      ];
    });
  }

  function removeCommitteeEntry(idx) {
    setCommitteeEntries((prev) => prev.filter((_, i) => i !== idx));
  }

  async function saveCommittee() {
    setErr('');
    setOk('');
    setCommitteeBusy(true);
    try {
      const payload = {
        year: Number(committeeYear),
        committeeType,
        entries: committeeEntries
          .map((e) => ({
            groupTitle: String(e.groupTitle || '').trim(),
            personName: String(e.personName || '').trim(),
            personInfo: String(e.personInfo || '').trim() || undefined,
            orderIndex: Number(e.orderIndex) || 0,
          }))
          .filter((e) => e.groupTitle && e.personName),
      };
      if (!payload.entries.length) {
        setErr('Нужно добавить хотя бы одну строку комитета (группа и ФИО).');
        return;
      }
      await apiFetch('/api/admin/committees', { method: 'PUT', body: JSON.stringify(payload) });
      setOk('Комитет сохранён');
      await loadCommitteeYears();
      await loadCommittee(committeeType, committeeYear);
    } catch (ex) {
      setErr(formatApiError(ex.body || ex));
    } finally {
      setCommitteeBusy(false);
    }
  }

  async function createDirection(e) {
    e.preventDefault();
    setErr('');
    setOk('');
    try {
      await apiFetch('/api/admin/directions', {
        method: 'POST',
        body: JSON.stringify({
          code: dirForm.code,
          name: dirForm.name,
          description: dirForm.description || undefined,
          reviewerId: dirForm.reviewerId ? Number(dirForm.reviewerId) : undefined,
        }),
      });
      setOk('Секция создана');
      setDirForm({ code: '', name: '', description: '', reviewerId: '' });
      await loadDirections();
    } catch (ex) {
      setErr(formatApiError(ex.body || ex));
    }
  }

  async function createReviewer(e) {
    e.preventDefault();
    setErr('');
    setOk('');
    setReviewerBusy(true);
    try {
      await apiFetch('/api/admin/users/reviewers', {
        method: 'POST',
        body: JSON.stringify({
          firstName: revForm.firstName,
          lastName: revForm.lastName,
          middleName: revForm.middleName || undefined,
          email: revForm.email,
          password: revForm.password,
          organization: revForm.organization || undefined,
          directionId: Number(revForm.directionId),
        }),
      });
      setOk('Рецензент создан');
      setRevForm({
        firstName: '',
        lastName: '',
        middleName: '',
        email: '',
        password: '',
        organization: '',
        directionId: directions?.[0]?.id ? String(directions[0].id) : '',
      });
      await loadReviewers();
      await loadDirections();
      setReviewerModalOpen(false);
    } catch (ex) {
      setErr(formatApiError(ex.body || ex));
    } finally {
      setReviewerBusy(false);
    }
  }

  async function assignReviewer(e) {
    e.preventDefault();
    setErr('');
    setOk('');
    try {
      await apiFetch(
        `/api/admin/directions/${assign.directionId}/reviewer/${assign.reviewerId}`,
        { method: 'PATCH' }
      );
      setOk('Рецензент добавлен в секцию');
      await loadDirections();
    } catch (ex) {
      setErr(formatApiError(ex.body || ex));
    }
  }

  async function deleteWork(e) {
    e.preventDefault();
    if (!delWorkId) return;
    if (!window.confirm(`Удалить работу #${delWorkId}?`)) return;
    setErr('');
    setOk('');
    try {
      await apiFetch(`/api/admin/works/${delWorkId}`, { method: 'DELETE' });
      setOk('Работа удалена');
      setDelWorkId('');
      await loadWorks(worksPageNum);
    } catch (ex) {
      setErr(formatApiError(ex.body || ex));
    }
  }

  async function deleteWorkById(workId) {
    setErr('');
    setOk('');
    if (!window.confirm(`Удалить работу #${workId}?`)) return;
    try {
      await apiFetch(`/api/admin/works/${workId}`, { method: 'DELETE' });
      setOk('Работа удалена');
      await loadWorks(worksPageNum);
    } catch (ex) {
      setErr(formatApiError(ex.body || ex));
    }
  }

  async function archiveUser(userId) {
    setErr('');
    setOk('');
    try {
      if (!window.confirm(`Забанить пользователя #${userId}? Он будет отключён, но останется в истории.`)) return;
      await apiFetch(`/api/admin/users/${userId}/archive`, { method: 'PATCH' });
      setOk('Пользователь забанен');
      await loadUsers();
    } catch (ex) {
      setErr(formatApiError(ex.body || ex));
    }
  }

  async function unarchiveUser(userId) {
    setErr('');
    setOk('');
    try {
      if (!window.confirm(`Разбанить пользователя #${userId}?`)) return;
      await apiFetch(`/api/admin/users/${userId}/toggle-enabled`, { method: 'PATCH' });
      setOk('Пользователь разбанен');
      await loadUsers();
    } catch (ex) {
      setErr(formatApiError(ex.body || ex));
    }
  }

  async function toggleUser(userId) {
    setErr('');
    try {
      await apiFetch(`/api/admin/users/${userId}/toggle-enabled`, { method: 'PATCH' });
      await loadUsers();
    } catch (ex) {
      setErr(formatApiError(ex.body || ex));
    }
  }

  async function archiveReviewer(reviewerId) {
    setErr('');
    setOk('');
    if (!window.confirm(`Забанить рецензента #${reviewerId}? Он будет отключён и снят с секций.`)) return;
    try {
      await apiFetch(`/api/admin/users/reviewers/${reviewerId}/archive`, { method: 'PATCH' });
      setOk('Рецензент забанен');
      await loadReviewers();
      await loadDirections();
    } catch (ex) {
      setErr(formatApiError(ex.body || ex));
    }
  }

  async function saveSchedule(e) {
    e.preventDefault();
    setErr('');
    setOk('');
    try {
      const body = {
        submissionOpen: scheduleForm.submissionOpen,
        submissionClose: scheduleForm.submissionClose,
        readingStart: scheduleForm.readingStart,
        readingEnd: scheduleForm.readingEnd,
      };
      const updated = await apiFetch('/api/admin/readings/schedule', {
        method: 'PUT',
        body: JSON.stringify(body),
      });
      setSchedule(updated);
      setOk('Даты чтений сохранены');
    } catch (ex) {
      setErr(formatApiError(ex.body || ex));
    }
  }

  return (
    <div>
      <div className="author-back-row">
        <Link className="author-back-link" to="/">
          ← Главная
        </Link>
      </div>
      <div className="card">
        <h2>Администрирование</h2>
        {err && <div className="err">{err}</div>}
        {ok && <div className="ok">{ok}</div>}
      </div>

      <div className="tabs">
        {['users', 'reviewers', 'works', 'directions', 'schedule', 'committees'].map((t) => (
          <button key={t} type="button" className={tab === t ? 'active' : ''} onClick={() => setTab(t)}>
            {t === 'users' && 'Пользователи'}
            {t === 'reviewers' && 'Рецензенты'}
            {t === 'works' && 'Работы'}
            {t === 'directions' && 'Секции'}
            {t === 'schedule' && 'Даты чтений'}
            {t === 'committees' && 'Комитеты'}
          </button>
        ))}
      </div>

      {tab === 'users' && (
        <div className="card">
          <div className="row" style={{ justifyContent: 'space-between', alignItems: 'center' }}>
            <h3 style={{ margin: 0 }}>Пользователи</h3>
            <button type="button" className="btn" onClick={() => loadUsers().catch(() => {})}>
              Обновить
            </button>
          </div>

          <div className="readings-toolbar" style={{ marginTop: 10 }}>
            <div className="readings-toolbar-item" style={{ minWidth: 220 }}>
              <label htmlFor="users-q">Поиск</label>
              <input
                id="users-q"
                className="readings-filter-input"
                value={usersQuery}
                onChange={(e) => setUsersQuery(e.target.value)}
                placeholder="Email или ФИО"
              />
            </div>
            <div className="readings-toolbar-item">
              <label htmlFor="users-role">Роль</label>
              <select id="users-role" value={usersRoleFilter} onChange={(e) => setUsersRoleFilter(e.target.value)}>
                <option value="">Все</option>
                <option value="AUTHOR">AUTHOR</option>
                <option value="REVIEWER">REVIEWER</option>
                <option value="ADMIN">ADMIN</option>
              </select>
            </div>
            <div className="readings-toolbar-item">
              <label htmlFor="users-enabled">Статус</label>
              <select
                id="users-enabled"
                value={usersEnabledFilter}
                onChange={(e) => setUsersEnabledFilter(e.target.value)}
              >
                <option value="">Все</option>
                <option value="enabled">Активные</option>
                <option value="disabled">Архивные</option>
              </select>
            </div>
          </div>

          {(() => {
            const q = usersQuery.trim().toLowerCase();
            const filtered = [...users]
              .filter((u) => {
                if (usersRoleFilter) return String(u.role) === String(usersRoleFilter);
                return true;
              })
              .filter((u) => {
                if (usersEnabledFilter === 'enabled') return Boolean(u.enabled);
                if (usersEnabledFilter === 'disabled') return !u.enabled;
                return true;
              })
              .filter((u) => {
                if (!q) return true;
                const fio = [u.lastName, u.firstName, u.middleName].filter(Boolean).join(' ');
                const text = [u.email, fio].filter(Boolean).join(' ').toLowerCase();
                return text.includes(q);
              })
              .sort((a, b) => String(a.email || '').localeCompare(String(b.email || ''), 'ru'));

            if (!filtered.length) return <p className="hint">Пользователей по выбранным условиям нет.</p>;

            const totalPages = Math.max(1, Math.ceil(filtered.length / REVIEWERS_PAGE_SIZE));
            const safePage = Math.min(usersPage, totalPages - 1);
            const paged = filtered.slice(safePage * REVIEWERS_PAGE_SIZE, safePage * REVIEWERS_PAGE_SIZE + REVIEWERS_PAGE_SIZE);

            return (
              <>
                <ol className="readings-work-list" role="list" style={{ marginTop: 12 }}>
                  {paged.map((u, idx) => {
                    const n = safePage * REVIEWERS_PAGE_SIZE + idx + 1;
                    const fio = [u.lastName, u.firstName, u.middleName].filter(Boolean).join(' ').trim();
                    return (
                      <li
                        key={u.id}
                        className={`readings-work-item admin-user-item ${u.enabled ? '' : 'admin-user-item--archived'}`}
                      >
                        <div className="readings-work-main">
                          <div className="readings-work-title">
                            <span className="readings-work-num">{n}.</span> {fio || u.email}
                          </div>
                          <div className="readings-work-meta">
                            <span>{u.email}</span>
                          </div>
                        </div>
                        <div className="author-work-right">
                          <RoleIcon role={u.role} />
                          <span className="badge" title="ID">
                            #{u.id}
                          </span>
                          <button
                            type="button"
                            className={`admin-icon-btn ${u.enabled ? 'admin-icon-btn--danger' : 'admin-icon-btn--success'}`}
                            onClick={() => (u.enabled ? archiveUser(u.id) : unarchiveUser(u.id))}
                            title={u.enabled ? 'Забанить' : 'Разбанить'}
                            aria-label={u.enabled ? 'Забанить' : 'Разбанить'}
                            disabled={u.role === 'ADMIN'}
                          >
                            {u.enabled ? <BanIcon /> : <UnbanIcon />}
                          </button>
                        </div>
                      </li>
                    );
                  })}
                </ol>

                {totalPages > 1 && (
                  <nav className="readings-pagination" aria-label="Страницы пользователей">
                    <span className="readings-pagination-meta">
                      Страница {safePage + 1} из {totalPages}
                    </span>
                    <div className="readings-pagination-controls">
                      <button
                        type="button"
                        className="readings-page-arrow"
                        onClick={() => setUsersPage((p) => Math.max(0, p - 1))}
                        disabled={safePage === 0}
                        aria-label="Предыдущая страница"
                      >
                        ←
                      </button>
                      <ul className="readings-page-list" role="list">
                        {Array.from({ length: totalPages }, (_, i) => i).map((idx) => (
                          <li key={idx}>
                            <button
                              type="button"
                              className={`readings-page-num ${safePage === idx ? 'active' : ''}`}
                              onClick={() => setUsersPage(idx)}
                              aria-current={safePage === idx ? 'page' : undefined}
                            >
                              {idx + 1}
                            </button>
                          </li>
                        ))}
                      </ul>
                      <button
                        type="button"
                        className="readings-page-arrow"
                        onClick={() => setUsersPage((p) => Math.min(totalPages - 1, p + 1))}
                        disabled={safePage >= totalPages - 1}
                        aria-label="Следующая страница"
                      >
                        →
                      </button>
                    </div>
                  </nav>
                )}
              </>
            );
          })()}
        </div>
      )}

      {tab === 'reviewers' && (
        <div className="card">
          <div className="row" style={{ justifyContent: 'space-between', alignItems: 'center' }}>
            <h3 style={{ margin: 0 }}>Рецензенты</h3>
            <button
              type="button"
              className="admin-icon-btn admin-icon-btn--primary"
              onClick={() => setReviewerModalOpen(true)}
              aria-label="Создать рецензента"
              title="Создать рецензента"
            >
              <PlusIcon />
            </button>
          </div>
          <div className="readings-toolbar" style={{ marginTop: 10 }}>
            <div className="readings-toolbar-item" style={{ minWidth: 220 }}>
              <label htmlFor="reviewers-q">Поиск</label>
              <input
                id="reviewers-q"
                className="readings-filter-input"
                value={reviewersQuery}
                onChange={(e) => setReviewersQuery(e.target.value)}
                placeholder="Email или ФИО"
              />
            </div>
            <div className="readings-toolbar-item">
              <label htmlFor="reviewers-sec">Секция</label>
              <select
                id="reviewers-sec"
                value={reviewersDirectionFilter}
                onChange={(e) => setReviewersDirectionFilter(e.target.value)}
              >
                <option value="">Все</option>
                {directions.map((d) => (
                  <option key={d.id} value={String(d.id)}>
                    {d.code} — {d.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {(() => {
            const q = reviewersQuery.trim().toLowerCase();
            const secId = reviewersDirectionFilter ? String(reviewersDirectionFilter) : '';

            const filtered = [...reviewers]
              .filter((r) => {
                if (secId) {
                  // Фильтр оставляем: секция выбрана => показываем только рецензентов, назначенных в неё
                  const dir = directions.find((d) => String(d.id) === secId);
                  const ids = new Set((dir?.reviewers || []).map((rv) => String(rv.id)));
                  return ids.has(String(r.id));
                }
                return true;
              })
              .filter((r) => {
                if (!q) return true;
                const fio = [r.lastName, r.firstName, r.middleName].filter(Boolean).join(' ');
                const text = [r.email, fio].filter(Boolean).join(' ').toLowerCase();
                return text.includes(q);
              })
              .sort((a, b) => {
                const al = String(a.lastName || '');
                const bl = String(b.lastName || '');
                return al.localeCompare(bl, 'ru');
              });

            if (!filtered.length) {
              return <p className="hint">Рецензентов по выбранным условиям нет.</p>;
            }

            const totalPages = Math.max(1, Math.ceil(filtered.length / REVIEWERS_PAGE_SIZE));
            const safePage = Math.min(reviewersPage, totalPages - 1);
            const paged = filtered.slice(
              safePage * REVIEWERS_PAGE_SIZE,
              safePage * REVIEWERS_PAGE_SIZE + REVIEWERS_PAGE_SIZE
            );

            return (
              <>
                <ol className="readings-work-list" role="list" style={{ marginTop: 12 }}>
                  {paged.map((r, idx) => {
                    const n = safePage * REVIEWERS_PAGE_SIZE + idx + 1;
                    const fio = [r.lastName, r.firstName, r.middleName].filter(Boolean).join(' ').trim();
                    return (
                      <li key={r.id} className="readings-work-item">
                        <div className="readings-work-main">
                          <div className="readings-work-title">
                            <span className="readings-work-num">{n}.</span> {fio || r.email}
                          </div>
                          <div className="readings-work-meta">
                            <span>{r.email}</span>
                          </div>
                        </div>
                        <div className="author-work-right">
                          <span className="badge" title="ID">
                            #{r.id}
                          </span>
                          <button
                            type="button"
                            className="admin-icon-btn admin-icon-btn--danger"
                            onClick={() => archiveReviewer(r.id)}
                            aria-label="Забанить рецензента"
                            title="Забанить рецензента"
                          >
                            <BanIcon />
                          </button>
                        </div>
                      </li>
                    );
                  })}
                </ol>
                {totalPages > 1 && (
                  <nav className="readings-pagination" aria-label="Страницы рецензентов">
                    <span className="readings-pagination-meta">
                      Страница {safePage + 1} из {totalPages}
                    </span>
                    <div className="readings-pagination-controls">
                      <button
                        type="button"
                        className="readings-page-arrow"
                        onClick={() => setReviewersPage((p) => Math.max(0, p - 1))}
                        disabled={safePage === 0}
                        aria-label="Предыдущая страница"
                      >
                        ←
                      </button>
                      <ul className="readings-page-list" role="list">
                        {Array.from({ length: totalPages }, (_, i) => i).map((idx) => (
                          <li key={idx}>
                            <button
                              type="button"
                              className={`readings-page-num ${safePage === idx ? 'active' : ''}`}
                              onClick={() => setReviewersPage(idx)}
                              aria-current={safePage === idx ? 'page' : undefined}
                            >
                              {idx + 1}
                            </button>
                          </li>
                        ))}
                      </ul>
                      <button
                        type="button"
                        className="readings-page-arrow"
                        onClick={() => setReviewersPage((p) => Math.min(totalPages - 1, p + 1))}
                        disabled={safePage >= totalPages - 1}
                        aria-label="Следующая страница"
                      >
                        →
                      </button>
                    </div>
                  </nav>
                )}
              </>
            );
          })()}
        </div>
      )}

      {reviewerModalOpen && (
        <div
          className="auth-modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-label="Создать рецензента"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) setReviewerModalOpen(false);
          }}
        >
          <div className="auth-modal-sheet auth-modal-sheet-wide" onMouseDown={(e) => e.stopPropagation()}>
            <button type="button" className="auth-modal-close" onClick={() => setReviewerModalOpen(false)}>
              <span className="auth-modal-close-icon" aria-hidden>
                ×
              </span>
            </button>
            <div className="auth-modal-gradient">
              <h2 className="auth-modal-title">Создать рецензента</h2>
              <p className="auth-modal-subtitle">Форма как регистрация, плюс обязательная секция.</p>
            </div>
            <div className="auth-modal-body">
              <form className="auth-form" onSubmit={createReviewer}>
                <div className="auth-form-row">
                  <div className="auth-field">
                    <label>Фамилия</label>
                    <input
                      className="auth-input"
                      value={revForm.lastName}
                      onChange={(e) => setRevForm({ ...revForm, lastName: e.target.value })}
                      required
                      disabled={reviewerBusy}
                    />
                  </div>
                  <div className="auth-field">
                    <label>Имя</label>
                    <input
                      className="auth-input"
                      value={revForm.firstName}
                      onChange={(e) => setRevForm({ ...revForm, firstName: e.target.value })}
                      required
                      disabled={reviewerBusy}
                    />
                  </div>
                </div>
                <div className="auth-field">
                  <label>Отчество</label>
                  <input
                    className="auth-input"
                    value={revForm.middleName}
                    onChange={(e) => setRevForm({ ...revForm, middleName: e.target.value })}
                    disabled={reviewerBusy}
                  />
                </div>
                <div className="auth-field">
                  <label>Email</label>
                  <input
                    className="auth-input"
                    type="email"
                    value={revForm.email}
                    onChange={(e) => setRevForm({ ...revForm, email: e.target.value })}
                    required
                    placeholder="you@example.com"
                    disabled={reviewerBusy}
                  />
                </div>
                <div className="auth-field">
                  <label>Пароль</label>
                  <input
                    className="auth-input"
                    type="password"
                    value={revForm.password}
                    onChange={(e) => setRevForm({ ...revForm, password: e.target.value })}
                    required
                    minLength={8}
                    placeholder="Не менее 8 символов"
                    disabled={reviewerBusy}
                  />
                </div>
                <div className="auth-field">
                  <label>Организация</label>
                  <input
                    className="auth-input"
                    value={revForm.organization}
                    onChange={(e) => setRevForm({ ...revForm, organization: e.target.value })}
                    placeholder="Необязательно"
                    disabled={reviewerBusy}
                  />
                </div>
                <div className="auth-field">
                  <label>Секция (обязательно)</label>
                  <select
                    className="auth-input"
                    value={revForm.directionId}
                    onChange={(e) => setRevForm({ ...revForm, directionId: e.target.value })}
                    required
                    disabled={reviewerBusy}
                  >
                    {directions.map((d) => (
                      <option key={d.id} value={d.id}>
                        {d.code} — {d.name}
                      </option>
                    ))}
                  </select>
                </div>
                {err && <div className="auth-error">{err}</div>}
                <button type="submit" className="auth-submit" disabled={reviewerBusy}>
                  {reviewerBusy ? 'Сохранение…' : 'Создать'}
                </button>
              </form>
            </div>
          </div>
        </div>
      )}

      {tab === 'works' && (
        <div className="card">
          <h3>Все работы (постранично)</h3>
          {worksPage && (
            <>
              <p className="mono">
                Страница {worksPage.pageNumber + 1} / {worksPage.totalPages} · всего{' '}
                {worksPage.totalElements}
              </p>
              <div className="readings-toolbar" style={{ marginTop: 10 }}>
                <div className="readings-toolbar-item" style={{ minWidth: 220 }}>
                  <label htmlFor="admin-works-q">Поиск</label>
                  <input
                    id="admin-works-q"
                    className="readings-filter-input"
                    value={worksQuery}
                    onChange={(e) => setWorksQuery(e.target.value)}
                    placeholder="Название, авторы, email автора"
                  />
                </div>
                <div className="readings-toolbar-item">
                  <label htmlFor="admin-works-status">Статус</label>
                  <select
                    id="admin-works-status"
                    value={worksStatusFilter}
                    onChange={(e) => setWorksStatusFilter(e.target.value)}
                  >
                    <option value="">Все</option>
                    <option value="SUBMITTED">Отправлено</option>
                    <option value="UNDER_REVIEW">На проверке</option>
                    <option value="REVISION_REQUIRED">Исправления</option>
                    <option value="APPROVED">Одобрено</option>
                    <option value="REJECTED">Отклонено</option>
                  </select>
                </div>
                <div className="readings-toolbar-item">
                  <label style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                    <input
                      type="checkbox"
                      checked={worksMissingReviewerOnly}
                      onChange={(e) => setWorksMissingReviewerOnly(e.target.checked)}
                    />
                    Без рецензента
                  </label>
                </div>
              </div>

              {(() => {
                const q = worksQuery.trim().toLowerCase();
                const list = (worksPage.content || [])
                  .filter((w) => {
                    if (worksStatusFilter) return String(w.status) === String(worksStatusFilter);
                    return true;
                  })
                  .filter((w) => {
                    if (!worksMissingReviewerOnly) return true;
                    if (!reviewerRequired(w.status)) return false;
                    return !w.reviewer?.id;
                  })
                  .filter((w) => {
                    if (!q) return true;
                    const text = [w.title, formatWorkAuthors(w), w.author?.email, w.reviewer?.email]
                      .filter(Boolean)
                      .join(' ')
                      .toLowerCase();
                    return text.includes(q);
                  });

                if (!list.length) {
                  return <p className="hint">Работ по выбранным условиям нет.</p>;
                }

                const sorted = sortWorks(list);

                return (
                  <div className="conference-table-wrap" style={{ marginTop: 12 }}>
                    <table className="admin-works-table">
                      <thead>
                        <tr>
                          <th style={{ width: 70 }}>
                            <button
                              type="button"
                              className={`admin-th-btn ${worksSort.key === 'id' ? 'active' : ''}`}
                              onClick={() => toggleWorksSort('id')}
                            >
                              ID {worksSort.key === 'id' ? (worksSort.dir === 'asc' ? '↑' : '↓') : ''}
                            </button>
                          </th>
                          <th>
                            <button
                              type="button"
                              className={`admin-th-btn ${worksSort.key === 'title' ? 'active' : ''}`}
                              onClick={() => toggleWorksSort('title')}
                            >
                              Название {worksSort.key === 'title' ? (worksSort.dir === 'asc' ? '↑' : '↓') : ''}
                            </button>
                          </th>
                          <th style={{ width: 260 }}>
                            <button
                              type="button"
                              className={`admin-th-btn ${worksSort.key === 'authors' ? 'active' : ''}`}
                              onClick={() => toggleWorksSort('authors')}
                            >
                              Авторы {worksSort.key === 'authors' ? (worksSort.dir === 'asc' ? '↑' : '↓') : ''}
                            </button>
                          </th>
                          <th style={{ width: 220 }}>
                            <button
                              type="button"
                              className={`admin-th-btn ${worksSort.key === 'reviewer' ? 'active' : ''}`}
                              onClick={() => toggleWorksSort('reviewer')}
                            >
                              Рецензент {worksSort.key === 'reviewer' ? (worksSort.dir === 'asc' ? '↑' : '↓') : ''}
                            </button>
                          </th>
                          <th style={{ width: 72 }} />
                          <th style={{ width: 60 }} />
                        </tr>
                      </thead>
                      <tbody>
                        {sorted.map((w) => {
                          const needReviewer = reviewerRequired(w.status);
                          const hasReviewer = Boolean(w.reviewer?.id);
                          return (
                            <tr
                              key={w.id}
                              className={needReviewer && !hasReviewer ? 'admin-work-row--needs-reviewer' : ''}
                            >
                              <td className="mono">#{w.id}</td>
                              <td>
                                <Link className="admin-work-title-link" to={`/admin/works/${w.id}`}>
                                  {w.title}
                                </Link>
                              </td>
                              <td>{formatWorkAuthors(w)}</td>
                              <td>
                                {needReviewer ? (
                                  hasReviewer ? (
                                    <span>{normalizeNameToInitials(formatPersonFull(w.reviewer))}</span>
                                  ) : (
                                    <span>нет</span>
                                  )
                                ) : (
                                  <span className="hint">—</span>
                                )}
                              </td>
                              <td>
                                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                                  <WorkStatusIcon status={w.status} />
                                </div>
                              </td>
                              <td>
                                <button
                                  type="button"
                                  className="admin-icon-btn admin-icon-btn--danger"
                                  onClick={() => deleteWorkById(w.id)}
                                  aria-label="Удалить работу"
                                  title="Удалить работу"
                                >
                                  <TrashIcon />
                                </button>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                );
              })()}
              {worksPage.totalPages > 1 && (
                <nav className="readings-pagination" aria-label="Страницы работ" style={{ marginTop: 12 }}>
                  <span className="readings-pagination-meta">
                    Страница {worksPage.pageNumber + 1} из {worksPage.totalPages}
                  </span>
                  <div className="readings-pagination-controls">
                    <button
                      type="button"
                      className="readings-page-arrow"
                      onClick={() => loadWorks(Math.max(0, worksPage.pageNumber - 1))}
                      disabled={worksPage.pageNumber === 0}
                      aria-label="Предыдущая страница"
                    >
                      ←
                    </button>
                    <ul className="readings-page-list" role="list">
                      {Array.from({ length: worksPage.totalPages }, (_, i) => i).map((idx) => (
                        <li key={idx}>
                          <button
                            type="button"
                            className={`readings-page-num ${worksPage.pageNumber === idx ? 'active' : ''}`}
                            onClick={() => loadWorks(idx)}
                            aria-current={worksPage.pageNumber === idx ? 'page' : undefined}
                          >
                            {idx + 1}
                          </button>
                        </li>
                      ))}
                    </ul>
                    <button
                      type="button"
                      className="readings-page-arrow"
                      onClick={() => loadWorks(Math.min(worksPage.totalPages - 1, worksPage.pageNumber + 1))}
                      disabled={worksPage.last}
                      aria-label="Следующая страница"
                    >
                      →
                    </button>
                  </div>
                </nav>
              )}
            </>
          )}
        </div>
      )}

      {tab === 'directions' && (
        <div>
          <div className="card">
            <h3>Новая секция</h3>
            <form className="auth-form" onSubmit={createDirection}>
              <div className="auth-form-row">
                <div className="auth-field">
                  <label>Код (например SEC01)</label>
                  <input
                    className="auth-input"
                    value={dirForm.code}
                    onChange={(e) => setDirForm({ ...dirForm, code: e.target.value })}
                    required
                  />
                </div>
                <div className="auth-field">
                  <label>Название</label>
                  <input
                    className="auth-input"
                    value={dirForm.name}
                    onChange={(e) => setDirForm({ ...dirForm, name: e.target.value })}
                    required
                  />
                </div>
              </div>
              <div className="auth-field">
                <label>Описание</label>
                <textarea
                  className="auth-input"
                  value={dirForm.description}
                  onChange={(e) => setDirForm({ ...dirForm, description: e.target.value })}
                  placeholder="Необязательно"
                  style={{ minHeight: 88, resize: 'vertical' }}
                />
              </div>
              <button type="submit" className="btn btn-primary">
                Создать
              </button>
            </form>
          </div>

          <div className="card">
            <div className="row" style={{ justifyContent: 'space-between', alignItems: 'center' }}>
              <h3 style={{ margin: 0 }}>Секции</h3>
              <button type="button" className="btn" onClick={() => loadDirections().catch(() => {})}>
                Обновить
              </button>
            </div>
            <div className="readings-toolbar" style={{ marginTop: 10 }}>
              <div className="readings-toolbar-item" style={{ minWidth: 220 }}>
                <label htmlFor="dirs-q">Поиск</label>
                <input
                  id="dirs-q"
                  className="readings-filter-input"
                  value={directionsQuery}
                  onChange={(e) => setDirectionsQuery(e.target.value)}
                  placeholder="Код, название, рецензент"
                />
              </div>
            </div>
            {(() => {
              const q = directionsQuery.trim().toLowerCase();
              const list = [...directions]
                .filter((d) => {
                  if (!q) return true;
                  const text = [d.code, d.name, d.reviewer?.email].filter(Boolean).join(' ').toLowerCase();
                  return text.includes(q);
                })
                .sort((a, b) => String(a.code || '').localeCompare(String(b.code || ''), 'ru'));

              if (!list.length) return <p className="hint">Секций по выбранным условиям нет.</p>;

              return (
                <ol className="readings-work-list" role="list" style={{ marginTop: 12 }}>
                  {list.map((d, idx) => (
                    <li key={d.id} className="readings-work-item">
                      <div className="readings-work-main">
                        <div className="readings-work-title">
                          <span className="readings-work-num">{idx + 1}.</span> {d.code} — {d.name}
                        </div>
                        <div className="readings-work-meta">
                          {d.description?.trim() ? (
                            <>
                              <span>{d.description.trim()}</span>
                            </>
                          ) : null}
                        </div>
                      </div>
                      <span className="badge" title="ID">
                        #{d.id}
                      </span>
                    </li>
                  ))}
                </ol>
              );
            })()}
          </div>
        </div>
      )}

      {tab === 'schedule' && (
        <div>
          <div className="card">
            <h3>Даты конференции</h3>
            <p className="hint">
              Эти даты используются на странице «Чтения» и определяют, открыт ли приём новых работ.
            </p>
            {schedule && (
              <p className="mono" style={{ marginTop: 10 }}>
                Фаза сейчас: {READINGS_PHASE_RU[schedule.phase] || schedule.phase} · Приём открыт:{' '}
                {schedule.submissionAllowed ? 'да' : 'нет'}
              </p>
            )}
          </div>

          <form onSubmit={saveSchedule}>
            <div className="card">
              <h3 style={{ marginTop: 0 }}>Приём материалов</h3>
              <div className="row" style={{ flexWrap: 'wrap' }}>
                <div className="field" style={{ flex: '1 1 260px' }}>
                  <label>Открытие приёма</label>
                  <input
                    type="datetime-local"
                    value={scheduleForm.submissionOpen}
                    onChange={(e) => setScheduleForm({ ...scheduleForm, submissionOpen: e.target.value })}
                    required
                  />
                </div>
                <div className="field" style={{ flex: '1 1 260px' }}>
                  <label>Закрытие приёма</label>
                  <input
                    type="datetime-local"
                    value={scheduleForm.submissionClose}
                    onChange={(e) => setScheduleForm({ ...scheduleForm, submissionClose: e.target.value })}
                    required
                  />
                </div>
              </div>
            </div>

            <div className="card">
              <h3 style={{ marginTop: 0 }}>Чтения</h3>
              <div className="row" style={{ flexWrap: 'wrap' }}>
                <div className="field" style={{ flex: '1 1 260px' }}>
                  <label>Начало чтений</label>
                  <input
                    type="datetime-local"
                    value={scheduleForm.readingStart}
                    onChange={(e) => setScheduleForm({ ...scheduleForm, readingStart: e.target.value })}
                    required
                  />
                </div>
                <div className="field" style={{ flex: '1 1 260px' }}>
                  <label>Окончание чтений</label>
                  <input
                    type="datetime-local"
                    value={scheduleForm.readingEnd}
                    onChange={(e) => setScheduleForm({ ...scheduleForm, readingEnd: e.target.value })}
                    required
                  />
                </div>
              </div>
            </div>

            <div className="row" style={{ justifyContent: 'flex-end', marginTop: 10 }}>
              <button type="submit" className="btn btn-primary">
                Сохранить даты
              </button>
            </div>
          </form>
        </div>
      )}

      {tab === 'committees' && (
        <div className="card">
          <h3>Комитеты по годам</h3>
          <p className="hint" style={{ marginTop: 0 }}>
            Редактирование состава программного и организационного комитетов. Сохранение полностью заменяет список за выбранный год.
          </p>

          <div className="row" style={{ flexWrap: 'wrap' }}>
            <div className="field" style={{ margin: 0, minWidth: 180 }}>
              <label>Тип</label>
              <select value={committeeType} onChange={(e) => setCommitteeType(e.target.value)} disabled={committeeBusy}>
                <option value="PROGRAM">Программный комитет</option>
                <option value="ORGANIZING">Оргкомитет</option>
              </select>
            </div>
            <div className="field" style={{ margin: 0, minWidth: 140 }}>
              <label>Год</label>
              <select
                value={String(committeeYear)}
                onChange={(e) => setCommitteeYear(Number(e.target.value))}
                disabled={committeeBusy}
              >
                {(committeeYears.length ? committeeYears : [currentYear]).map((y) => (
                  <option key={y} value={String(y)}>
                    {y}
                  </option>
                ))}
                {!committeeYears.includes(currentYear) && (
                  <option value={String(currentYear)}>{currentYear}</option>
                )}
              </select>
            </div>
            <button type="button" className="btn" onClick={() => addCommitteeEntry()} disabled={committeeBusy}>
              + Добавить строку
            </button>
            <button type="button" className="btn btn-primary" onClick={() => saveCommittee()} disabled={committeeBusy}>
              Сохранить
            </button>
          </div>

          <div className="conference-table-wrap" style={{ marginTop: 12 }}>
            <table>
              <thead>
                <tr>
                  <th style={{ width: 230 }}>Блок</th>
                  <th style={{ width: 220 }}>ФИО</th>
                  <th>Описание</th>
                  <th style={{ width: 90 }}>Порядок</th>
                  <th style={{ width: 70 }} />
                </tr>
              </thead>
              <tbody>
                {committeeEntries.map((e, idx) => (
                  <tr key={`c-${idx}`}>
                    <td>
                      <input
                        className="admin-committee-input"
                        value={e.groupTitle}
                        onChange={(ev) => setCommitteeEntryAt(idx, { groupTitle: ev.target.value })}
                        disabled={committeeBusy}
                        placeholder="Например: Председатель"
                      />
                    </td>
                    <td>
                      <input
                        className="admin-committee-input"
                        value={e.personName}
                        onChange={(ev) => setCommitteeEntryAt(idx, { personName: ev.target.value })}
                        disabled={committeeBusy}
                        placeholder="Фамилия И.О."
                      />
                    </td>
                    <td>
                      <input
                        className="admin-committee-input"
                        value={e.personInfo}
                        onChange={(ev) => setCommitteeEntryAt(idx, { personInfo: ev.target.value })}
                        disabled={committeeBusy}
                        placeholder="Должность, организация, город"
                      />
                    </td>
                    <td>
                      <input
                        type="number"
                        className="admin-committee-input admin-committee-input-num"
                        value={String(e.orderIndex)}
                        onChange={(ev) => setCommitteeEntryAt(idx, { orderIndex: Number(ev.target.value) })}
                        disabled={committeeBusy}
                      />
                    </td>
                    <td>
                      <button
                        type="button"
                        className="btn btn-danger"
                        onClick={() => removeCommitteeEntry(idx)}
                        disabled={committeeBusy}
                        title="Удалить"
                      >
                        ×
                      </button>
                    </td>
                  </tr>
                ))}
                {committeeEntries.length === 0 && (
                  <tr>
                    <td colSpan={5}>
                      <p className="hint" style={{ margin: 0 }}>
                        Пока нет строк. Нажмите «Добавить строку».
                      </p>
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
