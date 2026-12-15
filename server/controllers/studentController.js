const User         = require('../models/User');
const Availability = require('../models/Availability');
const Meeting      = require('../models/Meeting');

// PUT /api/student/setup  — save which class the student belongs to
exports.setup = async (req, res) => {
  try {
    const { classId } = req.body;
    if (!classId)
      return res.status(400).json({ success: false, message: 'اختر صفك الدراسي / Choose your class' });

    const student = await User.findByIdAndUpdate(
      req.user._id,
      { class: classId, profileSetup: true },
      { new: true }
    ).populate('class', 'nameAr nameEn grade');

    res.json({ success: true, user: student });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// GET /api/student/teachers  — teachers who teach the student's class, with their subject
exports.getTeachers = async (req, res) => {
  try {
    const student = await User.findById(req.user._id);
    if (!student.class)
      return res.status(400).json({ success: false, message: 'لم تحدد صفك بعد / Class not set' });

    const teachers = await User.find({
      role: 'teacher',
      'assignments.class': student.class,
      isActive: true
    })
      .select('nameAr nameEn email assignments')
      .populate({ path: 'assignments.subject', select: 'nameAr nameEn' })
      .populate({ path: 'assignments.class',   select: 'nameAr nameEn' });

    // Attach only the subject relevant to this student's class
    const result = teachers.map(teacher => {
      const match = teacher.assignments.find(a => a.class._id.toString() === student.class.toString());
      return {
        _id:       teacher._id,
        nameAr:    teacher.nameAr,
        nameEn:    teacher.nameEn,
        email:     teacher.email,
        subjectAr: match?.subject?.nameAr || '',
        subjectEn: match?.subject?.nameEn || ''
      };
    });

    res.json({ success: true, teachers: result });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// GET /api/student/teachers/:teacherId/slots?date=YYYY-MM-DD
exports.getTeacherSlots = async (req, res) => {
  try {
    const { date } = req.query;
    if (!date) return res.status(400).json({ success: false, message: 'التاريخ مطلوب' });

    // Use local date parsing to avoid UTC day-shift
    const [year, month, day] = date.split('-').map(Number);
    const dayOfWeek = new Date(year, month - 1, day).getDay();

    const avail = await Availability.findOne({ teacher: req.params.teacherId });

    // Teacher has set no availability at all
    if (!avail || !avail.slots.length) {
      return res.json({ success: true, slots: [], allFull: false, noAvailability: true });
    }

    const daySlots = avail.slots.filter(s => s.dayOfWeek === dayOfWeek);

    // Teacher has availability but not on this day
    if (!daySlots.length) {
      return res.json({ success: true, slots: [], allFull: false, noAvailability: true });
    }

    // Remove already-booked slots
    const booked = await Meeting.find({
      teacher: req.params.teacherId,
      date:    new Date(date),
      status:  { $in: ['pending', 'confirmed'] }
    }).select('startTime');

    const bookedTimes = new Set(booked.map(b => b.startTime));
    const available   = daySlots.filter(s => !bookedTimes.has(s.startTime));

    // All slots on this day are booked
    if (!available.length) {
      return res.json({ success: true, slots: [], allFull: true, noAvailability: false });
    }

    res.json({ success: true, slots: available, allFull: false, noAvailability: false });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// POST /api/student/meetings  — book a meeting
exports.bookMeeting = async (req, res) => {
  try {
    const { teacherId, date, startTime, endTime, subjectAr, subjectEn, notesAr, notesEn } = req.body;
    const student = await User.findById(req.user._id);

    if (!student.class)
      return res.status(400).json({ success: false, message: 'لم تحدد صفك بعد' });

    // Verify teacher teaches student's class
    const teacher = await User.findOne({
      _id: teacherId,
      role: 'teacher',
      'assignments.class': student.class,
      isActive: true
    });
    if (!teacher)
      return res.status(403).json({ success: false, message: 'هذا المعلم لا يدرس صفك / Teacher not in your class' });

    // Check for double-booking
    const conflict = await Meeting.findOne({
      teacher: teacherId,
      date: new Date(date),
      startTime,
      status: { $in: ['pending', 'confirmed'] }
    });
    if (conflict)
      return res.status(409).json({ success: false, message: 'هذا الوقت محجوز بالفعل / Slot already booked' });

    const meeting = await Meeting.create({
      student:   req.user._id,
      teacher:   teacherId,
      class:     student.class,
      date:      new Date(date),
      startTime, endTime,
      subjectAr: subjectAr || '',
      subjectEn: subjectEn || '',
      notesAr:   notesAr || '',
      notesEn:   notesEn || ''
    });

    res.status(201).json({ success: true, meeting });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// GET /api/student/meetings
exports.getMeetings = async (req, res) => {
  try {
    const meetings = await Meeting.find({ student: req.user._id })
      .sort({ date: 1 })
      .populate('teacher', 'nameAr nameEn email')
      .populate('class',   'nameAr nameEn');
    res.json({ success: true, meetings });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// PUT /api/student/meetings/:id/cancel
exports.cancelMeeting = async (req, res) => {
  try {
    const meeting = await Meeting.findOne({ _id: req.params.id, student: req.user._id });
    if (!meeting) return res.status(404).json({ success: false, message: 'الاجتماع غير موجود' });
    if (['cancelled', 'completed'].includes(meeting.status))
      return res.status(400).json({ success: false, message: 'لا يمكن إلغاء هذا الاجتماع' });

    meeting.status     = 'cancelled';
    meeting.cancelledBy = req.user._id;
    await meeting.save();
    res.json({ success: true, meeting });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// GET /api/student/stats
exports.getStats = async (req, res) => {
  try {
    const [total, pending, confirmed, next] = await Promise.all([
      Meeting.countDocuments({ student: req.user._id }),
      Meeting.countDocuments({ student: req.user._id, status: 'pending' }),
      Meeting.countDocuments({ student: req.user._id, status: 'confirmed' }),
      Meeting.findOne({ student: req.user._id, status: 'confirmed', date: { $gte: new Date() } })
        .sort({ date: 1 })
        .populate('teacher', 'nameAr nameEn')
        .populate('class', 'nameAr nameEn')
    ]);
    res.json({ success: true, stats: { total, pending, confirmed }, nextMeeting: next });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// GET /api/student/calendar
exports.getCalendar = async (req, res) => {
  try {
    const meetings = await Meeting.find({
      student: req.user._id,
      status: { $in: ['pending', 'confirmed'] }
    })
      .populate('teacher', 'nameAr nameEn')
      .populate('class', 'nameAr nameEn');

    const events = meetings.map(m => ({
      id:    m._id,
      title: `${m.teacher.nameAr} — ${m.teacher.nameEn}`,
      start: `${m.date.toISOString().split('T')[0]}T${m.startTime}`,
      end:   `${m.date.toISOString().split('T')[0]}T${m.endTime}`,
      color: m.status === 'confirmed' ? '#4f46e5' : '#f59e0b',
      extendedProps: {
        status:    m.status,
        teacherAr: m.teacher.nameAr,
        teacherEn: m.teacher.nameEn,
        classAr:   m.class?.nameAr,
        classEn:   m.class?.nameEn,
        startTime: m.startTime,
        endTime:   m.endTime
      }
    }));
    res.json({ success: true, events });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};
