const $ = s => document.querySelector(s);
const view = $('#view');
let me;

function el(tag, props = {}, ...kids) {
  const n = Object.assign(document.createElement(tag), props);
  n.append(...kids);
  return n;
}
function say(text, bad) { const t = $('#toast'); t.textContent = text; t.className = bad ? 'bad' : 'ok'; }
function check({ data, error }) { if (error) { say(error.message, true); throw error; } return data; }

async function start() {
  const { data: { session } } = await db.auth.getSession();
  if (!session) return location.replace('login.html');
  me = check(await db.from('profiles').select('*').eq('id', session.user.id).single());
  if (!me.active) { await db.auth.signOut(); alert('Your account is not active. Ask your admin.'); return location.replace('login.html'); }
  $('#who').textContent = `${me.full_name || me.email} (${me.role})`;
  const pages = { 'Company profile': company, Password: password };
  if (me.role !== 'seller') pages[me.role === 'admin' ? 'Team management' : 'My team'] = team;
  for (const [name, fn] of Object.entries(pages))
    $('#nav').append(el('button', { textContent: name, onclick: () => open(name, fn) }));
  const [name, fn] = Object.entries(pages).at(-1);
  open(name, fn);
}
async function open(name, fn) {
  $('#title').textContent = name; say(''); view.replaceChildren();
  document.querySelectorAll('#nav button').forEach(b => b.classList.toggle('on', b.textContent === name));
  await fn();
}

async function team() {
  const people = check(await db.from('profiles').select('*').order('created_at'));
  const admin = me.role === 'admin';
  const leaders = people.filter(p => p.role === 'leader');
  const select = (opts, value) => { const s = el('select'); opts.forEach(([v, t]) => s.append(el('option', { value: v, textContent: t }))); s.value = value; return s; };
  const body = el('tbody');
  for (const p of people) {
    if (!admin && p.id === me.id) continue;
    if (!admin) { body.append(el('tr', {}, ...[p.full_name, p.email, p.role, p.active ? 'Active' : 'Inactive'].map(v => el('td', { textContent: v })))); continue; }
    const name = el('input', { value: p.full_name });
    const role = select([['seller', 'Seller'], ['leader', 'Team Leader'], ['admin', 'Main Admin']], p.role);
    const lead = select([['', 'None'], ...leaders.filter(l => l.id !== p.id).map(l => [l.id, l.full_name || l.email])], p.leader_id || '');
    const active = el('input', { type: 'checkbox', checked: p.active });
    if (p.id === me.id) role.disabled = active.disabled = true;
    const save = el('button', { textContent: 'Save', onclick: async () => {
      if (p.active && !active.checked && !confirm(`Deactivate ${p.email}?`)) return;
      check(await db.from('profiles').update({ full_name: name.value.trim(), role: role.value, leader_id: role.value === 'seller' ? lead.value || null : null, active: active.checked }).eq('id', p.id).select().single());
      await open('Team management', team); say('Saved');
    } });
    body.append(el('tr', {}, ...[name, p.email, role, lead, active, save].map(v => el('td', {}, v))));
  }
  const heads = admin ? ['Name', 'Email', 'Role', 'Team leader', 'Active', ''] : ['Name', 'Email', 'Role', 'Status'];
  view.append(el('div', { className: 'scroll' }, el('table', {}, el('thead', {}, el('tr', {}, ...heads.map(h => el('th', { textContent: h })))), body)));
  if (!body.children.length) view.append(el('p', { textContent: 'No sellers are assigned to you yet.' }));
}

async function company() {
  const row = check(await db.from('company_settings').select('*').eq('user_id', me.id).maybeSingle()) || {};
  const f = el('form', { className: 'card' });
  const fields = { company_name: 'Company name', contact_number: 'Contact number', address: 'Business address', email: 'Email address' };
  for (const [k, label] of Object.entries(fields))
    f.append(el('label', {}, label, el('input', { name: k, value: row[k] || '', required: true, type: k === 'email' ? 'email' : 'text' })));
  if (row.logo_path) {
    const { data } = await db.storage.from('logos').createSignedUrl(row.logo_path, 3600);
    if (data) f.append(el('img', { src: data.signedUrl, alt: 'Your logo', className: 'logo' }));
  }
  const file = el('input', { type: 'file', accept: 'image/png,image/jpeg' });
  f.append(el('label', {}, 'Logo (PNG or JPG, up to 1 MB)', file), el('button', { textContent: 'Save profile' }));
  f.onsubmit = async e => {
    e.preventDefault();
    const rec = { user_id: me.id, updated_at: new Date().toISOString() };
    for (const k in fields) rec[k] = f.elements[k].value.trim();
    if (file.files[0]) {
      rec.logo_path = `${me.id}/logo`;
      check(await db.storage.from('logos').upload(rec.logo_path, file.files[0], { upsert: true }));
    }
    check(await db.from('company_settings').upsert(rec));
    await open('Company profile', company); say('Profile saved');
  };
  view.append(f);
}

function password() {
  const input = el('input', { type: 'password', minLength: 8, required: true, autocomplete: 'new-password' });
  const f = el('form', { className: 'card' }, el('label', {}, 'New password', input), el('button', { textContent: 'Change password' }));
  f.onsubmit = async e => { e.preventDefault(); check(await db.auth.updateUser({ password: input.value })); f.reset(); say('Password changed'); };
  view.append(f);
}

$('#out').onclick = async () => { await db.auth.signOut(); location.replace('login.html'); };
start();
