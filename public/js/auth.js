async function handleLogin(login, password) {
  const errorEl = document.getElementById('errorMsg');
  errorEl.classList.add('hidden');

  try {
    const res = await fetch('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ login, password })
    });

    const data = await res.json();

    if (!data.success) {
      errorEl.textContent = data.message;
      errorEl.classList.remove('hidden');
      return;
    }

    // Store minimal user info for UI use
    localStorage.setItem('user', JSON.stringify(data.user));

    // Redirect based on role
    const role = data.user.role;
    if (role === 'admin')   return location.href = '/pages/admin/dashboard.html';
    if (role === 'teacher') return location.href = '/pages/teacher/dashboard.html';
    if (role === 'student') return location.href = '/pages/student/dashboard.html';
  } catch {
    errorEl.textContent = 'حدث خطأ، حاول مجدداً / Something went wrong';
    errorEl.classList.remove('hidden');
  }
}

async function handleRegister(data) {
  const errorEl = document.getElementById('errorMsg');
  errorEl.classList.add('hidden');

  try {
    const res = await fetch('/api/auth/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data)
    });

    const result = await res.json();

    if (!result.success) {
      errorEl.textContent = result.message;
      errorEl.classList.remove('hidden');
      return;
    }

    localStorage.setItem('user', JSON.stringify(result.user));

    const role = result.user.role;
    if (role === 'teacher') return location.href = '/pages/teacher/setup.html';
    if (role === 'student') return location.href = '/pages/student/setup.html';
  } catch {
    errorEl.textContent = 'حدث خطأ، حاول مجدداً / Something went wrong';
    errorEl.classList.remove('hidden');
  }
}

async function handleLogout() {
  await fetch('/api/auth/logout', { method: 'POST' });
  localStorage.removeItem('user');
  location.href = '/pages/login.html';
}

function requireAuth(allowedRoles) {
  const raw = localStorage.getItem('user');
  if (!raw) return location.href = '/pages/login.html';
  const user = JSON.parse(raw);
  if (allowedRoles && !allowedRoles.includes(user.role)) {
    return location.href = '/pages/login.html';
  }
  return user;
}
