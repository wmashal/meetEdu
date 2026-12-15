const User         = require('../models/User');
const Availability = require('../models/Availability');
const Meeting      = require('../models/Meeting');

// PUT /api/teacher/setup  — save class+subject assignments
exports.setup = async (req, res) => {
  try {
    const { assignments } = req.body; // [{class, subject}, ...]
    if (!assignments || !assignments.length)
      return res.status(400).json({ success: false, message: 'اختر مادة وصفاً على الأقل / Choose at least one class+subject' });

    const teacher = await User.findByIdAndUpdate(
      req.user._id,
      { assignments, profileSetup: true },
      { new: true }
    ).populate({ path: 'assignments.class',   select: 'nameAr nameEn grade' })
     .populate({ path: 'assignments.subject', select: 'nameAr nameEn' });

    res.json({ success: true, user: teacher });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// GET /api/teacher/availability
exports.getAvailability = async (req, res) => {
  try {
    const avail = await Availability.findOne({ teacher: req.user._id });
    res.json({ success: true, slots: avail ? avail.slots : [] });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// PUT /api/teacher/availability  — replace all slots
exports.saveAvailability = async (req, res) => {
  try {
    const { slots } = req.body;
    const avail = await Availability.findOneAndUpdate(
      { teacher: req.user._id },
      { teacher: req.user._id, slots: slots || [] },
      { upsert: true, new: true, runValidators: true }
    );
    res.json({ success: true, availability: avail });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// GET /api/teacher/meetings
exports.getMeetings = async (req, res) => {
  try {
    const meetings = await Meeting.find({ teacher: req.user._id })
      .sort({ date: 1 })
      .populate('student', 'nameAr nameEn email')
      .populate('class',   'nameAr nameEn');
    res.json({ success: true, meetings });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// PUT /api/teacher/meetings/:id/confirm
exports.confirmMeeting = async (req, res) => {
  try {
    const meeting = await Meeting.findOne({ _id: req.params.id, teacher: req.user._id });
    if (!meeting) return res.status(404).json({ success: false, message: 'الاجتماع غير موجود' });
    if (meeting.status !== 'pending')
      return res.status(400).json({ success: false, message: 'لا يمكن تأكيد هذا الاجتماع' });

    meeting.status = 'confirmed';
    await meeting.save();
    res.json({ success: true, meeting });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// PUT /api/teacher/meetings/:id/cancel
exports.cancelMeeting = async (req, res) => {
  try {
    const meeting = await Meeting.findOne({ _id: req.params.id, teacher: req.user._id });
    if (!meeting) return res.status(404).json({ success: false, message: 'الاجتماع غير موجود' });
    if (['cancelled', 'completed'].includes(meeting.status))
      return res.status(400).json({ success: false, message: 'لا يمكن إلغاء هذا الاجتماع' });

    meeting.status = 'cancelled';
    meeting.cancelledBy = req.user._id;
    meeting.cancelReason = req.body.reason || '';
    await meeting.save();
    res.json({ success: true, meeting });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// GET /api/teacher/stats
exports.getStats = async (req, res) => {
  try {
    const [total, pending, confirmed, next] = await Promise.all([
      Meeting.countDocuments({ teacher: req.user._id }),
      Meeting.countDocuments({ teacher: req.user._id, status: 'pending' }),
      Meeting.countDocuments({ teacher: req.user._id, status: 'confirmed' }),
      Meeting.findOne({ teacher: req.user._id, status: 'confirmed', date: { $gte: new Date() } })
        .sort({ date: 1 })
        .populate('student', 'nameAr nameEn')
        .populate('class', 'nameAr nameEn')
    ]);
    res.json({ success: true, stats: { total, pending, confirmed }, nextMeeting: next });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// GET /api/teacher/calendar  — returns meetings formatted for FullCalendar
exports.getCalendar = async (req, res) => {
  try {
    const meetings = await Meeting.find({
      teacher: req.user._id,
      status: { $in: ['pending', 'confirmed'] }
    })
      .populate('student', 'nameAr nameEn')
      .populate('class', 'nameAr nameEn');

    const events = meetings.map(m => ({
      id:    m._id,
      title: `${m.student.nameAr} — ${m.student.nameEn}`,
      start: `${m.date.toISOString().split('T')[0]}T${m.startTime}`,
      end:   `${m.date.toISOString().split('T')[0]}T${m.endTime}`,
      color: m.status === 'confirmed' ? '#4f46e5' : '#f59e0b',
      extendedProps: {
        status:    m.status,
        studentAr: m.student.nameAr,
        studentEn: m.student.nameEn,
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
