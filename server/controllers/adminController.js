const User     = require('../models/User');
const Class    = require('../models/Class');
const Subject  = require('../models/Subject');
const Meeting  = require('../models/Meeting');

// GET /api/admin/stats
exports.getStats = async (req, res) => {
  try {
    const [classes, teachers, students, meetings] = await Promise.all([
      Class.countDocuments({ isActive: true }),
      User.countDocuments({ role: 'teacher', isActive: true }),
      User.countDocuments({ role: 'student', isActive: true }),
      Meeting.countDocuments()
    ]);
    const recentMeetings = await Meeting.find()
      .sort({ createdAt: -1 })
      .limit(5)
      .populate('student', 'nameAr nameEn')
      .populate('teacher', 'nameAr nameEn');
    res.json({ success: true, stats: { classes, teachers, students, meetings }, recentMeetings });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// ── Classes ───────────────────────────────────────────────
exports.getClasses = async (req, res) => {
  try {
    const classes = await Class.find().sort({ createdAt: -1 });
    res.json({ success: true, classes });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

exports.createClass = async (req, res) => {
  try {
    const { nameAr, nameEn, grade } = req.body;
    if (!nameAr || !nameEn || !grade)
      return res.status(400).json({ success: false, message: 'جميع الحقول مطلوبة' });
    const cls = await Class.create({ nameAr, nameEn, grade });
    res.status(201).json({ success: true, class: cls });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

exports.updateClass = async (req, res) => {
  try {
    const { nameAr, nameEn, grade } = req.body;
    const cls = await Class.findByIdAndUpdate(
      req.params.id, { nameAr, nameEn, grade }, { new: true, runValidators: true }
    );
    if (!cls) return res.status(404).json({ success: false, message: 'الصف غير موجود' });
    res.json({ success: true, class: cls });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

exports.deleteClass = async (req, res) => {
  try {
    await Class.findByIdAndDelete(req.params.id);
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// ── Subjects ──────────────────────────────────────────────
exports.getSubjects = async (req, res) => {
  try {
    const subjects = await Subject.find().sort({ createdAt: -1 });
    res.json({ success: true, subjects });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

exports.createSubject = async (req, res) => {
  try {
    const { nameAr, nameEn } = req.body;
    if (!nameAr || !nameEn)
      return res.status(400).json({ success: false, message: 'جميع الحقول مطلوبة' });
    const subject = await Subject.create({ nameAr, nameEn });
    res.status(201).json({ success: true, subject });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

exports.updateSubject = async (req, res) => {
  try {
    const { nameAr, nameEn } = req.body;
    const subject = await Subject.findByIdAndUpdate(
      req.params.id, { nameAr, nameEn }, { new: true, runValidators: true }
    );
    if (!subject) return res.status(404).json({ success: false, message: 'المادة غير موجودة' });
    res.json({ success: true, subject });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

exports.deleteSubject = async (req, res) => {
  try {
    await Subject.findByIdAndDelete(req.params.id);
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// ── Users ─────────────────────────────────────────────────
exports.getUsers = async (req, res) => {
  try {
    const filter = { role: { $ne: 'admin' } };
    if (req.query.role) filter.role = req.query.role;
    const users = await User.find(filter).sort({ createdAt: -1 });
    res.json({ success: true, users });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

exports.toggleUser = async (req, res) => {
  try {
    const user = await User.findById(req.params.id);
    if (!user) return res.status(404).json({ success: false, message: 'المستخدم غير موجود' });
    user.isActive = !user.isActive;
    await user.save();
    res.json({ success: true, user });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

exports.resetSetup = async (req, res) => {
  try {
    const user = await User.findById(req.params.id);
    if (!user) return res.status(404).json({ success: false, message: 'المستخدم غير موجود' });
    user.profileSetup = false;
    if (user.role === 'teacher') user.assignments = [];
    if (user.role === 'student') user.class = null;
    await user.save();
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// ── Meetings ──────────────────────────────────────────────
exports.getMeetings = async (req, res) => {
  try {
    const meetings = await Meeting.find()
      .sort({ date: -1 })
      .populate('student', 'nameAr nameEn')
      .populate('teacher', 'nameAr nameEn')
      .populate('class',   'nameAr nameEn');
    res.json({ success: true, meetings });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};
