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

// ── Dashboard ──────────────────────────────────────────────
async function loadStudentDashboard() {
  const data = await apiFetch('/api/student/stats');
  if (!data.success) return;
  const lng = getLang();

  document.getElementById('statTotal').textContent     = data.stats.total;
  document.getElementById('statPending').textContent   = data.stats.pending;
  document.getElementById('statConfirmed').textContent = data.stats.confirmed;

  if (data.nextMeeting) {
    const m = data.nextMeeting;
    document.getElementById('nextMeetingCard').classList.remove('hidden');
    document.getElementById('nextTitle').textContent = lng === 'ar' ? m.teacher.nameAr : m.teacher.nameEn;
    document.getElementById('nextDate').textContent  = '📅 ' + formatDate(m.date);
    document.getElementById('nextTime').textContent  = '🕐 ' + m.startTime + ' – ' + m.endTime;
    document.getElementById('nextClass').textContent = '🏫 ' + (lng === 'ar' ? m.class?.nameAr : m.class?.nameEn);
  }

  const allData = await apiFetch('/api/student/meetings');
  const upcoming = (allData.meetings || [])
    .filter(m => ['pending','confirmed'].includes(m.status) && new Date(m.date) >= new Date())
    .slice(0, 5);
  const tbody = document.getElementById('upcomingTable');
  if (!upcoming.length) {
    tbody.innerHTML = `<tr><td colspan="4" style="text-align:center;color:var(--text-muted)">${t('noMeetings')}</td></tr>`;
    return;
  }
  tbody.innerHTML = upcoming.map(m => `
    <tr>
      <td>${lng === 'ar' ? m.teacher.nameAr : m.teacher.nameEn}</td>
      <td>${formatDate(m.date)}</td>
      <td>${m.startTime} – ${m.endTime}</td>
      <td>${statusBadge(m.status)}</td>
    </tr>
  `).join('');
}

// ── Booking ───────────────────────────────────────────────
let _bookingTeachers = [];

async function loadTeachersForBooking() {
  const data = await apiFetch('/api/student/teachers');
  const sel  = document.getElementById('teacherSelect');
  if (!sel) return;

  if (!data.teachers?.length) {
    sel.innerHTML = `<option value="">${getLang() === 'ar' ? 'لا يوجد معلمون في صفك' : 'No teachers in your class'}</option>`;
    return;
  }
  _bookingTeachers = data.teachers;
  const lng = getLang();
  sel.innerHTML = `<option value="">${lng === 'ar' ? 'اختر المعلم' : 'Select teacher'}</option>` +
    data.teachers.map(tr => {
      const subject = lng === 'ar' ? tr.subjectAr : tr.subjectEn;
      const name    = lng === 'ar' ? tr.nameAr    : tr.nameEn;
      return `<option value="${tr._id}">${name}${subject ? ' — ' + subject : ''}</option>`;
    }).join('');
}

function onTeacherChange() {
  const teacherId = document.getElementById('teacherSelect').value;
  const dateSection  = document.getElementById('dateSection');
  const nextBtn      = document.getElementById('nextToStep2');
  if (teacherId) {
    dateSection.style.display = 'block';
    // Reset date & next button
    document.getElementById('dateInput').value = '';
    nextBtn.style.display = 'none';
  } else {
    dateSection.style.display = 'none';
    nextBtn.style.display = 'none';
  }
}

function onDateChange() {
  const teacherId = document.getElementById('teacherSelect').value;
  const date      = document.getElementById('dateInput').value;
  if (teacherId && date) {
    document.getElementById('nextToStep2').style.display = 'inline-flex';
  } else {
    document.getElementById('nextToStep2').style.display = 'none';
  }
}

async function goToStep2() {
  const teacherId = document.getElementById('teacherSelect').value;
  const date      = document.getElementById('dateInput').value;
  const errEl     = document.getElementById('step1Error');
  errEl.classList.add('hidden');

  if (!teacherId || !date) {
    errEl.textContent = getLang() === 'ar' ? 'اختر المعلم والتاريخ أولاً' : 'Please select a teacher and date first';
    errEl.classList.remove('hidden');
    return;
  }

  const data = await apiFetch(`/api/student/teachers/${teacherId}/slots?date=${date}`);
  const lng  = getLang();

  document.getElementById('selectedStart').value = '';
  document.getElementById('selectedEnd').value   = '';

  const availSection  = document.getElementById('availSlotsSection');
  const customSection = document.getElementById('customTimeSection');
  const slotGrid      = document.getElementById('slotGrid');
  const nextBtn2      = document.getElementById('nextBtn2');

  if (data.allFull) {
    // All slots booked on this day — block next, ask to pick another date
    availSection.style.display  = 'block';
    customSection.style.display = 'none';
    slotGrid.innerHTML = `
      <div style="width:100%;padding:16px 0">
        <div style="font-size:2rem;text-align:center;margin-bottom:8px">📅</div>
        <p style="color:var(--danger);font-weight:600;text-align:center;margin-bottom:4px">
          ${lng === 'ar' ? 'جميع المواعيد محجوزة في هذا اليوم' : 'All slots are fully booked on this day'}
        </p>
        <p style="color:var(--text-muted);font-size:.88rem;text-align:center">
          ${lng === 'ar' ? 'يرجى الرجوع واختيار تاريخ آخر' : 'Please go back and choose a different date'}
        </p>
      </div>`;
    nextBtn2.disabled = true;
    nextBtn2.style.opacity = '0.4';
    hasAvailability = false;

  } else if (data.noAvailability) {
    // Teacher hasn't set availability for this day — free-form time picker
    availSection.style.display  = 'none';
    customSection.style.display = 'block';
    nextBtn2.disabled = false;
    nextBtn2.style.opacity = '1';
    hasAvailability = false;

    const noAvailMsg = customSection.querySelector('.no-avail-msg');
    if (noAvailMsg) noAvailMsg.remove();
    const msg = document.createElement('div');
    msg.className = 'info-box no-avail-msg';
    msg.style.marginBottom = '16px';
    msg.textContent = lng === 'ar'
      ? 'لم يحدد المعلم أوقاتاً متاحة لهذا اليوم. يمكنك اقتراح وقت وسيوافق المعلم أو يرفض.'
      : 'The teacher has no set availability for this day. You can propose a time and the teacher will confirm or decline.';
    customSection.insertBefore(msg, customSection.firstChild);

  } else {
    // Has available slots — show as buttons
    availSection.style.display  = 'block';
    customSection.style.display = 'none';
    nextBtn2.disabled = true;
    nextBtn2.style.opacity = '0.4';
    hasAvailability = true;

    slotGrid.innerHTML = data.slots.map(s => `
      <button class="slot-btn" onclick="selectSlot(this,'${s.startTime}','${s.endTime}')">
        🕐 ${s.startTime} – ${s.endTime}
      </button>
    `).join('');
  }

  goToStep(2);
}

function selectSlot(btn, start, end) {
  document.querySelectorAll('.slot-btn').forEach(b => b.classList.remove('selected'));
  btn.classList.add('selected');
  document.getElementById('selectedStart').value = start;
  document.getElementById('selectedEnd').value   = end;
  // Enable Next button once a slot is picked
  const nextBtn = document.getElementById('nextBtn2');
  if (nextBtn) { nextBtn.disabled = false; nextBtn.style.opacity = '1'; }
}

function addMinutes(timeStr, mins) {
  const [h, m] = timeStr.split(':').map(Number);
  const total  = h * 60 + m + mins;
  const hh = String(Math.floor(total / 60) % 24).padStart(2, '0');
  const mm = String(total % 60).padStart(2, '0');
  return `${hh}:${mm}`;
}

function goToStep3() {
  const lng    = getLang();
  const errEl  = document.getElementById('step2Error');
  errEl.classList.add('hidden');

  let startTime, endTime;

  if (hasAvailability) {
    startTime = document.getElementById('selectedStart').value;
    endTime   = document.getElementById('selectedEnd').value;
    if (!startTime) {
      errEl.textContent = lng === 'ar' ? 'اختر وقتاً من القائمة' : 'Please select a time slot';
      errEl.classList.remove('hidden');
      return;
    }
  } else {
    startTime = document.getElementById('customStart').value;
    if (!startTime) {
      errEl.textContent = lng === 'ar' ? 'اختر وقت البداية' : 'Please enter a start time';
      errEl.classList.remove('hidden');
      return;
    }
    endTime = addMinutes(startTime, selectedDurationMins);
    document.getElementById('selectedStart').value = startTime;
    document.getElementById('selectedEnd').value   = endTime;
  }

  // Build summary
  const teacherSel = document.getElementById('teacherSelect');
  const teacherName = teacherSel.options[teacherSel.selectedIndex]?.text || '';
  const date = document.getElementById('dateInput').value;
  const dateStr = new Date(date).toLocaleDateString(lng === 'ar' ? 'ar-SA' : 'en-GB', { weekday:'long', year:'numeric', month:'long', day:'numeric' });
  const durationLabel = hasAvailability
    ? ''
    : ` (${selectedDurationMins} ${lng === 'ar' ? 'دقيقة' : 'min'})`;

  document.getElementById('bookingSummary').innerHTML =
    `<strong>${lng === 'ar' ? 'ملخص الحجز' : 'Booking Summary'}</strong><br/>` +
    `👨‍🏫 ${teacherName}<br/>` +
    `📅 ${dateStr}<br/>` +
    `🕐 ${startTime} – ${endTime}${durationLabel}`;

  goToStep(3);
}

async function submitBooking() {
  const teacherId = document.getElementById('teacherSelect').value;
  const date      = document.getElementById('dateInput').value;
  const startTime = document.getElementById('selectedStart').value;
  const endTime   = document.getElementById('selectedEnd').value;
  const errEl     = document.getElementById('step3Error');
  const sucEl     = document.getElementById('successMsg');
  errEl.classList.add('hidden');
  sucEl.classList.add('hidden');

  const res = await apiFetch('/api/student/meetings', {
    method: 'POST',
    body: JSON.stringify({
      teacherId, date, startTime, endTime,
      subjectAr: document.getElementById('subjectAr').value.trim(),
      subjectEn: document.getElementById('subjectEn').value.trim(),
      notesAr:   document.getElementById('notesAr').value.trim()
    })
  });

  if (!res.success) {
    errEl.textContent = res.message;
    errEl.classList.remove('hidden');
    return;
  }

  const lng = getLang();
  sucEl.textContent = lng === 'ar'
    ? '✅ تم حجز الاجتماع بنجاح! بانتظار تأكيد المعلم.'
    : '✅ Meeting booked! Waiting for teacher confirmation.';
  sucEl.classList.remove('hidden');
  document.getElementById('submitBtn').disabled = true;

  setTimeout(() => { location.href = '/pages/student/meetings.html'; }, 2000);
}

// ── Meetings list ─────────────────────────────────────────
let allStudentMeetings = [];

async function loadStudentMeetings() {
  const data = await apiFetch('/api/student/meetings');
  allStudentMeetings = data.meetings || [];
  renderStudentMeetings(allStudentMeetings);
}

function filterStudentMeetings(status) {
  ['fAll','fPending','fConfirmed','fCancelled'].forEach(id => {
    document.getElementById(id)?.classList.replace('btn-primary','btn-outline');
  });
  const map = { all:'fAll', pending:'fPending', confirmed:'fConfirmed', cancelled:'fCancelled' };
  document.getElementById(map[status])?.classList.replace('btn-outline','btn-primary');
  renderStudentMeetings(status === 'all' ? allStudentMeetings : allStudentMeetings.filter(m => m.status === status));
}

function renderStudentMeetings(list) {
  const tbody = document.getElementById('studentMeetingsTable');
  if (!list.length) {
    tbody.innerHTML = `<tr><td colspan="6" style="text-align:center;color:var(--text-muted)">${t('noMeetings')}</td></tr>`;
    return;
  }
  const lng = getLang();
  tbody.innerHTML = list.map(m => `
    <tr>
      <td>${lng === 'ar' ? m.teacher.nameAr : m.teacher.nameEn}</td>
      <td>${formatDate(m.date)}</td>
      <td>${m.startTime} – ${m.endTime}</td>
      <td>${lng === 'ar' ? m.subjectAr : m.subjectEn || '—'}</td>
      <td>${statusBadge(m.status)}</td>
      <td>
        ${['pending','confirmed'].includes(m.status) ? `<button class="btn btn-danger btn-sm" onclick="cancelStudentMeeting('${m._id}')">${t('cancel')}</button>` : '—'}
      </td>
    </tr>
  `).join('');
}

async function cancelStudentMeeting(id) {
  if (!confirm(getLang() === 'ar' ? 'هل تريد إلغاء هذا الاجتماع؟' : 'Cancel this meeting?')) return;
  await apiFetch(`/api/student/meetings/${id}/cancel`, { method: 'PUT' });
  loadStudentMeetings();
}

// ── Calendar ──────────────────────────────────────────────
async function initStudentCalendar() {
  const data   = await apiFetch('/api/student/calendar');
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
      document.getElementById('popupTitle').textContent  = lang === 'ar' ? `المعلم: ${p.teacherAr}` : `Teacher: ${p.teacherEn}`;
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

function closeStudentPopup() {
  document.getElementById('eventPopup')?.classList.add('hidden');
}
