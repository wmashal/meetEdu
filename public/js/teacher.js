const DAYS_AR = ['الأحد','الاثنين','الثلاثاء','الأربعاء','الخميس','الجمعة','السبت'];
const DAYS_EN = ['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'];

function dayName(d) { return getLang() === 'ar' ? DAYS_AR[d] : DAYS_EN[d]; }

async function apiFetch(path, options = {}) {
  const res = await fetch(path, { headers: { 'Content-Type': 'application/json' }, ...options });
  return res.json();
}

function statusBadge(status) {
  const map = { pending:['badge-orange','pending'], confirmed:['badge-green','confirmed'], cancelled:['badge-red','cancelled'], completed:['badge-grey','completed'] };
  const [cls, key] = map[status] || ['badge-grey', status];
  return `<span class="badge ${cls}">${t(key)}</span>`;
}

function formatDate(iso) {
  if (!iso) return '—';
  return new Date(iso).toLocaleDateString(getLang() === 'ar' ? 'ar-SA' : 'en-GB');
}

// ── Dashboard ─────────────────────────────────────────────
async function loadTeacherDashboard() {
  const data = await apiFetch('/api/teacher/stats');
  if (!data.success) return;

  document.getElementById('statTotal').textContent     = data.stats.total;
  document.getElementById('statPending').textContent   = data.stats.pending;
  document.getElementById('statConfirmed').textContent = data.stats.confirmed;

  if (data.nextMeeting) {
    const m   = data.nextMeeting;
    const lng = getLang();
    document.getElementById('nextMeetingCard').classList.remove('hidden');
    document.getElementById('nextTitle').textContent = lng === 'ar' ? m.student.nameAr : m.student.nameEn;
    document.getElementById('nextDate').textContent  = '📅 ' + formatDate(m.date);
    document.getElementById('nextTime').textContent  = '🕐 ' + m.startTime + ' – ' + m.endTime;
    document.getElementById('nextClass').textContent = '🏫 ' + (lng === 'ar' ? m.class?.nameAr : m.class?.nameEn);
  }

  // Pending table
  const allData = await apiFetch('/api/teacher/meetings');
  const pending = (allData.meetings || []).filter(m => m.status === 'pending').slice(0, 5);
  const tbody   = document.getElementById('pendingTable');
  if (!pending.length) {
    tbody.innerHTML = `<tr><td colspan="4" style="text-align:center;color:var(--text-muted)">${t('noMeetings')}</td></tr>`;
    return;
  }
  tbody.innerHTML = pending.map(m => `
    <tr>
      <td>${getLang() === 'ar' ? m.student.nameAr : m.student.nameEn}</td>
      <td>${formatDate(m.date)}</td>
      <td>${m.startTime} – ${m.endTime}</td>
      <td style="display:flex;gap:6px">
        <button class="btn btn-success btn-sm" onclick="confirmMeeting('${m._id}')">${t('confirm')}</button>
        <button class="btn btn-danger btn-sm"  onclick="cancelMeeting('${m._id}')">${t('cancel')}</button>
      </td>
    </tr>
  `).join('');
}

// ── Meetings list ──────────────────────────────────────────
let allMeetings = [];

async function loadTeacherMeetings() {
  const data = await apiFetch('/api/teacher/meetings');
  allMeetings = data.meetings || [];
  renderMeetings(allMeetings);
}

function filterMeetings(status) {
  ['fAll','fPending','fConfirmed','fCancelled','fCompleted'].forEach(id => {
    document.getElementById(id)?.classList.replace('btn-primary','btn-outline');
  });
  const map = { all:'fAll', pending:'fPending', confirmed:'fConfirmed', cancelled:'fCancelled', completed:'fCompleted' };
  document.getElementById(map[status])?.classList.replace('btn-outline','btn-primary');
  renderMeetings(status === 'all' ? allMeetings : allMeetings.filter(m => m.status === status));
}

function renderMeetings(list) {
  const tbody = document.getElementById('meetingsTable');
  if (!list.length) {
    tbody.innerHTML = `<tr><td colspan="6" style="text-align:center;color:var(--text-muted)">${t('noMeetings')}</td></tr>`;
    return;
  }
  const lng = getLang();
  tbody.innerHTML = list.map(m => `
    <tr>
      <td>${lng === 'ar' ? m.student.nameAr : m.student.nameEn}</td>
      <td>${formatDate(m.date)}</td>
      <td>${m.startTime} – ${m.endTime}</td>
      <td>${lng === 'ar' ? m.subjectAr : m.subjectEn || '—'}</td>
      <td>${statusBadge(m.status)}</td>
      <td style="display:flex;gap:6px">
        ${m.status === 'pending' ? `<button class="btn btn-success btn-sm" onclick="confirmMeeting('${m._id}')">${t('confirm')}</button>` : ''}
        ${['pending','confirmed'].includes(m.status) ? `<button class="btn btn-danger btn-sm" onclick="cancelMeeting('${m._id}')">${t('cancel')}</button>` : ''}
      </td>
    </tr>
  `).join('');
}

async function confirmMeeting(id) {
  await apiFetch(`/api/teacher/meetings/${id}/confirm`, { method: 'PUT' });
  if (document.getElementById('meetingsTable')) loadTeacherMeetings();
  else loadTeacherDashboard();
}

async function cancelMeeting(id) {
  if (!confirm(getLang() === 'ar' ? 'هل تريد إلغاء هذا الاجتماع؟' : 'Cancel this meeting?')) return;
  await apiFetch(`/api/teacher/meetings/${id}/cancel`, { method: 'PUT', body: JSON.stringify({ reason: '' }) });
  if (document.getElementById('meetingsTable')) loadTeacherMeetings();
  else loadTeacherDashboard();
}

// ── Availability ───────────────────────────────────────────
let availSlots = []; // [{dayOfWeek, startTime, endTime}]

async function initAvailability() {
  const data = await apiFetch('/api/teacher/availability');
  availSlots = data.slots || [];
  renderAvailGrid();
}

function renderAvailGrid() {
  const grid = document.getElementById('availGrid');
  grid.innerHTML = [0,1,2,3,4,5,6].map(day => {
    const daySlots = availSlots.filter(s => s.dayOfWeek === day);
    return `
      <div class="day-row">
        <div class="day-label">${dayName(day)}</div>
        <div class="slots-container" id="slots_${day}">
          ${daySlots.map((s,i) => `
            <span class="slot-chip">
              ${s.startTime} – ${s.endTime}
              <button onclick="removeSlot(${day},'${s.startTime}')">✕</button>
            </span>
          `).join('')}
        </div>
        <div class="add-slot">
          <input type="time" id="start_${day}" step="1800" />
          <input type="time" id="end_${day}"   step="1800" />
          <button class="btn btn-outline btn-sm" onclick="addSlot(${day})">+ ${getLang()==='ar'?'إضافة':'Add'}</button>
        </div>
      </div>
    `;
  }).join('');
}

function addSlot(day) {
  const start = document.getElementById(`start_${day}`).value;
  const end   = document.getElementById(`end_${day}`).value;
  if (!start || !end || start >= end) {
    alert(getLang() === 'ar' ? 'وقت البداية يجب أن يكون قبل وقت النهاية' : 'Start time must be before end time');
    return;
  }
  const exists = availSlots.some(s => s.dayOfWeek === day && s.startTime === start);
  if (exists) {
    alert(getLang() === 'ar' ? 'هذا الوقت موجود بالفعل' : 'Slot already added');
    return;
  }
  availSlots.push({ dayOfWeek: day, startTime: start, endTime: end });
  renderAvailGrid();
}

function removeSlot(day, startTime) {
  availSlots = availSlots.filter(s => !(s.dayOfWeek === day && s.startTime === startTime));
  renderAvailGrid();
}

async function saveAvailability() {
  const data = await apiFetch('/api/teacher/availability', {
    method: 'PUT',
    body: JSON.stringify({ slots: availSlots })
  });
  const msgEl = document.getElementById('saveMsg');
  msgEl.classList.remove('hidden');
  setTimeout(() => msgEl.classList.add('hidden'), 3000);
}

// ── Calendar ───────────────────────────────────────────────
async function initTeacherCalendar() {
  const data = await apiFetch('/api/teacher/calendar');
  const events = data.events || [];
  const lang   = getLang();

  const cal = new FullCalendar.Calendar(document.getElementById('calendar'), {
    initialView: 'timeGridWeek',
    locale: lang === 'ar' ? 'ar' : 'en',
    direction: lang === 'ar' ? 'rtl' : 'ltr',
    headerToolbar: { start: 'prev,next today', center: 'title', end: 'dayGridMonth,timeGridWeek,timeGridDay' },
    events,
    eventClick(info) {
      const p = info.event.extendedProps;
      const popup = document.getElementById('eventPopup');
      document.getElementById('popupTitle').textContent  = lang === 'ar'
        ? `الطالب: ${p.studentAr}` : `Student: ${p.studentEn}`;
      document.getElementById('popupDate').textContent   = '📅 ' + formatDate(info.event.startStr);
      document.getElementById('popupTime').textContent   = `🕐 ${p.startTime} – ${p.endTime}`;
      document.getElementById('popupClass').textContent  = `🏫 ${lang === 'ar' ? p.classAr : p.classEn}`;
      document.getElementById('popupStatus').innerHTML   = statusBadge(p.status);

      const rect = info.el.getBoundingClientRect();
      popup.style.top  = (rect.bottom + 8 + window.scrollY) + 'px';
      popup.style.left = Math.min(rect.left, window.innerWidth - 300) + 'px';
      popup.classList.remove('hidden');
    }
  });
  cal.render();
}

function closePopup() {
  document.getElementById('eventPopup')?.classList.add('hidden');
}
