const express = require('express');
const router  = express.Router();
const { protect, restrictTo } = require('../middleware/auth');
const ctrl = require('../controllers/adminController');

router.use(protect, restrictTo('admin'));

router.get('/stats',    ctrl.getStats);

router.route('/classes')
  .get(ctrl.getClasses)
  .post(ctrl.createClass);
router.route('/classes/:id')
  .put(ctrl.updateClass)
  .delete(ctrl.deleteClass);

router.route('/subjects')
  .get(ctrl.getSubjects)
  .post(ctrl.createSubject);
router.route('/subjects/:id')
  .put(ctrl.updateSubject)
  .delete(ctrl.deleteSubject);

router.get('/users',                  ctrl.getUsers);
router.put('/users/:id/toggle',       ctrl.toggleUser);
router.put('/users/:id/reset-setup',  ctrl.resetSetup);

router.get('/meetings', ctrl.getMeetings);

module.exports = router;
