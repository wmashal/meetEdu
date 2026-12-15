// ── Helpers ──────────────────────────────────────────────
async function apiFetch(path, options = {}) {
  const res = await fetch(path, {
    headers: { 'Content-Type': 'application/json' },
    ...options
  });
  return res.json();
}

function statusBadge(status) {
  const map = {
    pending:   ['badge-orange', 'pending'],
    confirmed: ['badge-green',  'confirmed'],
    cancelled: ['badge-red',    'cancelled'],
    completed: ['badge-grey',   'completed']
  };
  const [cls, key] = map[status] || ['badge-grey', status];
  return `<span class="badge ${cls}">${t(key)}</span>`;
}

function roleBadge(role) {
  if (role === 'teacher') return `<span class="badge badge-blue">${t('teacher')}</span>`;
  if (role === 'student') return `<span class="badge badge-green">${t('student')}</span>`;
  return `<span class="badge badge-grey">${t('admin')}</span>`;
}

function formatDate(iso) {
  if (!iso) return '—';
  return new Date(iso).toLocaleDateString(getLang() === 'ar' ? 'ar-SA' : 'en-GB');
}

// ── Dashboard Stats ───────────────────────────────────────
async function loadAdminStats() {
  const data = await apiFetch('/api/admin/stats');
  if (!data.success) return;
  document.getElementById('statClasses').textContent  = data.stats.classes;
  document.getElementById('statTeachers').textContent = data.stats.teachers;
  document.getElementById('statStudents').textContent = data.stats.students;
  document.getElementById('statMeetings').textContent = data.stats.meetings;

  const tbody = document.getElementById('recentMeetings');
  if (!data.recentMeetings.length) {
    tbody.innerHTML = `<tr><td colspan="4" style="text-align:center;color:var(--text-muted)">${t('noMeetings')}</td></tr>`;
    return;
  }
  tbody.innerHTML = data.recentMeetings.map(m => `
    <tr>
      <td>${getLang() === 'ar' ? m.student?.nameAr : m.student?.nameEn}</td>
      <td>${getLang() === 'ar' ? m.teacher?.nameAr : m.teacher?.nameEn}</td>
      <td>${formatDate(m.date)}</td>
      <td>${statusBadge(m.status)}</td>
    </tr>
  `).join('');
}

// ── Classes ───────────────────────────────────────────────
async function loadClasses() {
  const data = await apiFetch('/api/admin/classes');
  const tbody = document.getElementById('classesTable');
  if (!data.success || !data.classes.length) {
    tbody.innerHTML = `<tr><td colspan="5" style="text-align:center;color:var(--text-muted)">لا توجد صفوف</td></tr>`;
    return;
  }
  tbody.innerHTML = data.classes.map(c => `
    <tr>
      <td>${c.nameAr}</td>
      <td>${c.nameEn}</td>
      <td>${c.grade}</td>
      <td><span class="badge ${c.isActive ? 'badge-green' : 'badge-red'}">${c.isActive ? t('active') : t('inactive')}</span></td>
      <td>
        <button class="btn btn-outline btn-sm" onclick="openEditModal('${c._id}','${c.nameAr}','${c.nameEn}','${c.grade}')">${t('edit')}</button>
        <button class="btn btn-danger btn-sm" onclick="deleteClass('${c._id}')">${t('delete')}</button>
      </td>
    </tr>
  `).join('');
}

function openAddModal() {
  document.getElementById('editId').value = '';
  document.getElementById('fnameAr').value = '';
  document.getElementById('fnameEn').value = '';
  if (document.getElementById('fgrade')) document.getElementById('fgrade').value = '';
  document.getElementById('modalTitle').textContent = t('add');
  document.getElementById('classModal')?.classList.remove('hidden');
  document.getElementById('subjectModal')?.classList.remove('hidden');
}

function openEditModal(id, nameAr, nameEn, grade) {
  document.getElementById('editId').value = id;
  document.getElementById('fnameAr').value = nameAr;
  document.getElementById('fnameEn').value = nameEn;
  if (document.getElementById('fgrade')) document.getElementById('fgrade').value = grade || '';
  document.getElementById('modalTitle').textContent = t('edit');
  document.getElementById('classModal')?.classList.remove('hidden');
  document.getElementById('subjectModal')?.classList.remove('hidden');
}

function closeModal() {
  document.getElementById('classModal')?.classList.add('hidden');
  document.getElementById('subjectModal')?.classList.add('hidden');
}

async function saveClass() {
  const id     = document.getElementById('editId').value;
  const nameAr = document.getElementById('fnameAr').value.trim();
  const nameEn = document.getElementById('fnameEn').value.trim();
  const grade  = document.getElementById('fgrade').value.trim();
  const errEl  = document.getElementById('modalError');
  errEl.classList.add('hidden');

  if (!nameAr || !nameEn || !grade) {
    errEl.textContent = 'جميع الحقول مطلوبة';
    errEl.classList.remove('hidden');
    return;
  }

  const method = id ? 'PUT' : 'POST';
  const url    = id ? `/api/admin/classes/${id}` : '/api/admin/classes';
  const data   = await apiFetch(url, { method, body: JSON.stringify({ nameAr, nameEn, grade }) });

  if (!data.success) {
    errEl.textContent = data.message;
    errEl.classList.remove('hidden');
    return;
  }
  closeModal();
  loadClasses();
}

async function deleteClass(id) {
  if (!confirm(getLang() === 'ar' ? 'هل أنت متأكد من الحذف؟' : 'Are you sure you want to delete?')) return;
  await apiFetch(`/api/admin/classes/${id}`, { method: 'DELETE' });
  loadClasses();
}

// ── Subjects ──────────────────────────────────────────────
async function loadSubjects() {
  const data = await apiFetch('/api/admin/subjects');
  const tbody = document.getElementById('subjectsTable');
  if (!data.success || !data.subjects.length) {
    tbody.innerHTML = `<tr><td colspan="4" style="text-align:center;color:var(--text-muted)">لا توجد مواد</td></tr>`;
    return;
  }
  tbody.innerHTML = data.subjects.map(s => `
    <tr>
      <td>${s.nameAr}</td>
      <td>${s.nameEn}</td>
      <td><span class="badge ${s.isActive ? 'badge-green' : 'badge-red'}">${s.isActive ? t('active') : t('inactive')}</span></td>
      <td>
        <button class="btn btn-outline btn-sm" onclick="openEditModal('${s._id}','${s.nameAr}','${s.nameEn}')">${t('edit')}</button>
        <button class="btn btn-danger btn-sm" onclick="deleteSubject('${s._id}')">${t('delete')}</button>
      </td>
    </tr>
  `).join('');
}

async function saveSubject() {
  const id     = document.getElementById('editId').value;
  const nameAr = document.getElementById('fnameAr').value.trim();
  const nameEn = document.getElementById('fnameEn').value.trim();
  const errEl  = document.getElementById('modalError');
  errEl.classList.add('hidden');

  if (!nameAr || !nameEn) {
    errEl.textContent = 'جميع الحقول مطلوبة';
    errEl.classList.remove('hidden');
    return;
  }

  const method = id ? 'PUT' : 'POST';
  const url    = id ? `/api/admin/subjects/${id}` : '/api/admin/subjects';
  const data   = await apiFetch(url, { method, body: JSON.stringify({ nameAr, nameEn }) });

  if (!data.success) {
    errEl.textContent = data.message;
    errEl.classList.remove('hidden');
    return;
  }
  closeModal();
  loadSubjects();
}

async function deleteSubject(id) {
  if (!confirm(getLang() === 'ar' ? 'هل أنت متأكد من الحذف؟' : 'Are you sure you want to delete?')) return;
  await apiFetch(`/api/admin/subjects/${id}`, { method: 'DELETE' });
  loadSubjects();
}

// ── Users ─────────────────────────────────────────────────
async function loadUsers(filter = 'all') {
  ['tabAll','tabTeacher','tabStudent'].forEach(id => {
    document.getElementById(id)?.classList.replace('btn-primary','btn-outline');
  });
  const tab = filter === 'all' ? 'tabAll' : filter === 'teacher' ? 'tabTeacher' : 'tabStudent';
  document.getElementById(tab)?.classList.replace('btn-outline','btn-primary');

  const url  = filter === 'all' ? '/api/admin/users' : `/api/admin/users?role=${filter}`;
  const data = await apiFetch(url);
  const tbody = document.getElementById('usersTable');

  if (!data.success || !data.users.length) {
    tbody.innerHTML = `<tr><td colspan="5" style="text-align:center;color:var(--text-muted)">${t('noUsers')}</td></tr>`;
    return;
  }
  tbody.innerHTML = data.users.map(u => `
    <tr>
      <td>${getLang() === 'ar' ? u.nameAr : u.nameEn}</td>
      <td>${u.email}</td>
      <td>${roleBadge(u.role)}</td>
      <td><span class="badge ${u.isActive ? 'badge-green' : 'badge-red'}">${u.isActive ? t('active') : t('inactive')}</span></td>
      <td style="display:flex;gap:6px;flex-wrap:wrap">
        <button class="btn btn-${u.isActive ? 'danger' : 'success'} btn-sm"
          onclick="toggleUser('${u._id}', ${u.isActive})">
          ${u.isActive ? t('inactive') : t('active')}
        </button>
        ${u.role !== 'admin' ? `<button class="btn btn-outline btn-sm" onclick="resetSetup('${u._id}')">${getLang()==='ar'?'إعادة ضبط':'Reset Setup'}</button>` : ''}
      </td>
    </tr>
  `).join('');
}

async function toggleUser(id, currentlyActive) {
  await apiFetch(`/api/admin/users/${id}/toggle`, { method: 'PUT' });
  loadUsers('all');
}

async function resetSetup(id) {
  const msg = getLang() === 'ar'
    ? 'هل تريد إعادة إعداد ملف هذا المستخدم؟ سيُطلب منه اختيار صفوفه مجدداً عند تسجيل الدخول.'
    : 'Reset this user\'s profile setup? They will be asked to re-select their classes on next login.';
  if (!confirm(msg)) return;
  await apiFetch(`/api/admin/users/${id}/reset-setup`, { method: 'PUT' });
  loadUsers('all');
}

// ── All Meetings (admin view) ──────────────────────────────
async function loadAllMeetings() {
  const data = await apiFetch('/api/admin/meetings');
  const tbody = document.getElementById('meetingsTable');
  if (!data.success || !data.meetings.length) {
    tbody.innerHTML = `<tr><td colspan="5" style="text-align:center;color:var(--text-muted)">${t('noMeetings')}</td></tr>`;
    return;
  }
  tbody.innerHTML = data.meetings.map(m => `
    <tr>
      <td>${getLang() === 'ar' ? m.student?.nameAr : m.student?.nameEn}</td>
      <td>${getLang() === 'ar' ? m.teacher?.nameAr : m.teacher?.nameEn}</td>
      <td>${formatDate(m.date)}</td>
      <td>${m.startTime} – ${m.endTime}</td>
      <td>${statusBadge(m.status)}</td>
    </tr>
  `).join('');
}
