const User = require('../models/User');

const seedAdmin = async () => {
  try {
    const existing = await User.findOne({ role: 'admin' });
    if (existing) return;

    await User.create({
      nameAr: 'أواس',
      nameEn: 'Owais',
      username: 'owais',
      email: 'owais@meetEdu.com',
      password: 'admin12345',
      role: 'admin',
      profileSetup: true
    });

    console.log('Admin user created: owais@meetEdu.com / admin12345');
  } catch (err) {
    console.error('Admin seed error:', err.message);
  }
};

module.exports = seedAdmin;
