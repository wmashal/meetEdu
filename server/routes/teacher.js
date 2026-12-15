const express = require('express');
const router  = express.Router();
const { protect, restrictTo } = require('../middleware/auth');
const ctrl = require('../controllers/teacherController');

router.use(protect, restrictTo('teacher'));

router.put('/setup',        ctrl.setup);
router.get('/stats',        ctrl.getStats);
router.get('/calendar',     ctrl.getCalendar);
router.get('/availability', ctrl.getAvailability);
router.put('/availability', ctrl.saveAvailability);
router.get('/meetings',              ctrl.getMeetings);
router.put('/meetings/:id/confirm',  ctrl.confirmMeeting);
router.put('/meetings/:id/cancel',   ctrl.cancelMeeting);

module.exports = router;
