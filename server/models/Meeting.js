const mongoose = require('mongoose');

const meetingSchema = new mongoose.Schema({
  student:  { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  teacher:  { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  class:    { type: mongoose.Schema.Types.ObjectId, ref: 'Class', required: true },

  date:      { type: Date, required: true },
  startTime: { type: String, required: true }, // "HH:MM"
  endTime:   { type: String, required: true },

  subjectAr: { type: String, default: '' },
  subjectEn: { type: String, default: '' },
  notesAr:   { type: String, default: '' },
  notesEn:   { type: String, default: '' },

  status: {
    type: String,
    enum: ['pending', 'confirmed', 'cancelled', 'completed'],
    default: 'pending'
  },

  cancelledBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
  cancelReason: { type: String, default: '' }
}, { timestamps: true });

// Non-unique index for query performance only — double-booking is prevented in controller logic
meetingSchema.index({ teacher: 1, date: 1, startTime: 1 });

module.exports = mongoose.model('Meeting', meetingSchema);
