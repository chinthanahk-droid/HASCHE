const form = document.querySelector('#login');
const msg = document.querySelector('#msg');

form.addEventListener('submit', async e => {
  e.preventDefault();

  msg.textContent = 'Signing in...';

  try {
    const { data, error } = await db.auth.signInWithPassword({
      email: form.querySelector('[name="email"]').value.trim(),
      password: form.querySelector('[name="password"]').value
    });

    if (error) {
      msg.textContent = 'Login Error: ' + error.message;
      return;
    }

    if (data.session) {
      msg.textContent = 'Login successful. Opening dashboard...';
      location.href = 'dashboard.html';
    }

  } catch (err) {
    msg.textContent = 'Error: ' + err.message;
  }
});
