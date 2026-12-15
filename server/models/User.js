const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const userSchema = new mongoose.Schema({
  nameAr: { type: String, required: true, trim: true },
  nameEn: { type: String, required: true, trim: true },
  username: { type: String, unique: true, sparse: true, lowercase: true, trim: true },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  password: { type: String, required: true, minlength: 6 },
  role: { type: String, enum: ['admin', 'teacher', 'student'], required: true },

  // Student only: belongs to one class
  class: { type: mongoose.Schema.Types.ObjectId, ref: 'Class', default: null },

  // Teacher only: [{class, subject}] pairs
  assignments: [{
    class:   { type: mongoose.Schema.Types.ObjectId, ref: 'Class',   required: true },
    subject: { type: mongoose.Schema.Types.ObjectId, ref: 'Subject', required: true }
  }],

  isActive: { type: Boolean, default: true },
  profileSetup: { type: Boolean, default: false }
}, { timestamps: true });

userSchema.pre('save', async function (next) {
  if (!this.isModified('password')) return next();
  this.password = await bcrypt.hash(this.password, 12);
  next();
});

userSchema.methods.comparePassword = async function (candidate) {
  return bcrypt.compare(candidate, this.password);
};

userSchema.methods.toJSON = function () {
  const obj = this.toObject();
  delete obj.password;
  return obj;
};

module.exports = mongoose.model('User', userSchema);
