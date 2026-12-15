const express = require('express');
const router  = express.Router();
const { protect, restrictTo } = require('../middleware/auth');
const ctrl = require('../controllers/studentController');

router.use(protect, restrictTo('student'));

router.put('/setup',   ctrl.setup);
router.get('/stats',   ctrl.getStats);
router.get('/calendar', ctrl.getCalendar);
router.get('/teachers',                      ctrl.getTeachers);
router.get('/teachers/:teacherId/slots',     ctrl.getTeacherSlots);
router.get('/meetings',                      ctrl.getMeetings);
router.post('/meetings',                     ctrl.bookMeeting);
router.put('/meetings/:id/cancel',           ctrl.cancelMeeting);

module.exports = router;
