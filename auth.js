const form = document.querySelector('#login');
const msg = document.querySelector('#msg');
form.addEventListener('submit', async e => {
  e.preventDefault();
  msg.textContent = 'Signing in…';
  const { error } = await db.auth.signInWithPassword({ email: form.email.value.trim(), password: form.password.value });
  if (error) msg.textContent = error.message;
  else location.replace('dashboard.html');
});
