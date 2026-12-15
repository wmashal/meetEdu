const mongoose = require('mongoose');

// Each slot: { dayOfWeek: 0-6, startTime: "09:00", endTime: "10:00" }
const slotSchema = new mongoose.Schema({
  dayOfWeek: { type: Number, min: 0, max: 6, required: true }, // 0=Sun, 6=Sat
  startTime: { type: String, required: true }, // "HH:MM" 24h format
  endTime:   { type: String, required: true }
}, { _id: false });

const availabilitySchema = new mongoose.Schema({
  teacher: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
  slots: [slotSchema]
}, { timestamps: true });

module.exports = mongoose.model('Availability', availabilitySchema);
