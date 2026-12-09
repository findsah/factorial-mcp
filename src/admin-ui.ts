export const adminUiHtml = `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <meta name="theme-color" content="#f5f7fb">
    <title>InnoOps MCP Control</title>
    <style>
      :root { color-scheme: light; font-family: Inter, ui-sans-serif, system-ui, -apple-system, "Segoe UI", sans-serif; color: #172033; background: #f5f7fb; font-synthesis: none; }
      * { box-sizing: border-box; }
      body { margin: 0; min-width: 320px; }
      header { background: #101a2d; color: white; padding: 28px max(24px, calc((100% - 1120px) / 2)); }
      .eyebrow { margin: 0 0 7px; color: #9eb4d8; font-size: 12px; font-weight: 700; letter-spacing: .12em; text-transform: uppercase; }
      h1 { margin: 0; font-size: clamp(24px, 4vw, 34px); letter-spacing: -.03em; }
      header p:last-child { margin: 8px 0 0; color: #c2cde0; }
      main { width: min(1120px, calc(100% - 40px)); margin: 32px auto 72px; }
      .notice { margin-bottom: 20px; padding: 13px 16px; border: 1px solid #f0d99b; border-radius: 10px; background: #fff9e9; color: #72510b; font-size: 14px; line-height: 1.5; }
      .panel { padding: 24px; border: 1px solid #e0e6f0; border-radius: 14px; background: white; box-shadow: 0 8px 24px #17203308; }
      .login { max-width: 480px; margin: 48px auto; }
      h2 { margin: 0 0 8px; font-size: 20px; letter-spacing: -.02em; }
      h3 { margin: 0 0 12px; font-size: 16px; }
      .muted { color: #62708a; font-size: 14px; line-height: 1.5; }
      label { display: block; margin: 18px 0 7px; font-size: 13px; font-weight: 650; }
      input, select { width: 100%; min-height: 42px; padding: 9px 11px; border: 1px solid #cbd4e2; border-radius: 8px; background: white; color: inherit; font: inherit; }
      input:focus, select:focus, button:focus-visible { outline: 3px solid #9bbafc; outline-offset: 2px; }
      button { min-height: 40px; padding: 9px 14px; border: 0; border-radius: 8px; background: #2256c7; color: white; font: inherit; font-weight: 650; cursor: pointer; }
      button:hover { background: #1948aa; }
      button.secondary { border: 1px solid #cbd4e2; background: white; color: #263650; }
      button.secondary:hover { background: #f2f5fa; }
      button.danger { border: 1px solid #f0c4c4; background: white; color: #ad3030; }
      button.danger:hover { background: #fff1f1; }
      button:disabled { opacity: .55; cursor: wait; }
      .actions { display: flex; flex-wrap: wrap; align-items: center; gap: 10px; margin-top: 20px; }
      .topline { display: flex; justify-content: space-between; align-items: flex-start; gap: 16px; margin-bottom: 20px; }
      .grid { display: grid; grid-template-columns: minmax(270px, .75fr) minmax(0, 1.25fr); gap: 20px; align-items: start; }
      .field-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 14px; }
      .field-grid label { margin-top: 10px; }
      .field-grid label:first-child { grid-column: 1 / -1; }
      .field-grid label:first-child input { margin-top: 7px; }
      .field-grid label:not(:first-child) input, .field-grid label:not(:first-child) select { margin-top: 7px; }
      .table-wrap { overflow-x: auto; }
      table { width: 100%; border-collapse: collapse; text-align: left; }
      th, td { padding: 12px 10px; border-bottom: 1px solid #e9edf4; vertical-align: middle; font-size: 13px; }
      th { color: #63718a; font-size: 11px; letter-spacing: .07em; text-transform: uppercase; }
      td code, .one-time code { overflow-wrap: anywhere; }
      .badge { display: inline-block; padding: 4px 8px; border-radius: 999px; background: #edf2fb; color: #36517f; font-size: 12px; font-weight: 650; }
      .one-time { margin-top: 18px; padding: 15px; border: 1px solid #a9d8bd; border-radius: 10px; background: #f0fbf4; }
      .one-time p { margin: 6px 0 10px; color: #315a40; font-size: 13px; }
      .one-time code { display: block; padding: 10px; border-radius: 6px; background: white; color: #183825; }
      .skill-row { display: grid; grid-template-columns: 130px 1fr; gap: 12px; padding: 12px 0; border-bottom: 1px solid #e9edf4; }
      .skill-row:last-child { border-bottom: 0; }
      .skill-list { margin: 0; padding: 0; list-style: none; }
      .skill-list li + li { margin-top: 5px; }
      textarea { width: 100%; min-height: 100px; padding: 10px 11px; border: 1px solid #cbd4e2; border-radius: 8px; font: inherit; resize: vertical; }
      .skill-card { padding: 15px 0; border-bottom: 1px solid #e9edf4; }
      .skill-card:last-child { border-bottom: 0; }
      .skill-card-head { display: flex; justify-content: space-between; gap: 12px; align-items: flex-start; }
      .role-checks { display: flex; flex-wrap: wrap; gap: 8px 18px; margin-top: 12px; }
      .role-check { display: inline-flex; align-items: center; gap: 7px; color: #43516a; font-size: 13px; }
      .role-check input { width: 16px; min-height: 16px; height: 16px; margin: 0; }
      .empty { padding: 18px 8px; color: #758199; text-align: center; font-size: 14px; }
      .error { min-height: 20px; margin: 12px 0 0; color: #a32121; font-size: 13px; }
      .hidden { display: none !important; }
      @media (max-width: 760px) { main { width: min(100% - 24px, 560px); margin-top: 18px; } .grid { grid-template-columns: 1fr; } .panel { padding: 18px; } header { padding: 22px 18px; } .topline { align-items: center; } }
      @media (max-width: 460px) { .field-grid { grid-template-columns: 1fr; gap: 4px; } .field-grid label:first-child { grid-column: auto; } .skill-row { grid-template-columns: 1fr; gap: 5px; } th, td { padding: 10px 7px; } }
    </style>
  </head>
  <body>
    <header>
      <p class="eyebrow">InnoOps · MCP platform</p>
      <h1>Control center</h1>
      <p>Manage user access and review role-enabled skills.</p>
    </header>
    <main>
      <div class="notice"><strong>Admin access:</strong> Enter the gateway admin key. It is held in this page's memory only and is never saved in browser storage. Use this console only over HTTPS or on localhost.</div>
      <section id="login" class="panel login">
        <h2>Sign in to gateway admin</h2>
        <p class="muted">This is the private management credential, not a user's MCP access key.</p>
        <form id="login-form">
          <label for="admin-key">Admin key</label>
          <input id="admin-key" type="password" autocomplete="current-password" required>
          <div class="actions"><button type="submit">Continue</button></div>
          <p id="login-error" class="error" role="alert"></p>
        </form>
      </section>
      <section id="dashboard" class="hidden">
        <div class="topline">
          <div><h2>Gateway access</h2><p class="muted">Issue per-user keys, change access by revoking and reissuing, and review role configuration.</p></div>
          <button id="sign-out" class="secondary" type="button">Sign out</button>
        </div>
        <div class="grid">
          <section class="panel">
            <h3>Issue an access key</h3>
            <p class="muted">The secret is shown once. Send it to the user through your approved secure channel.</p>
            <form id="create-form">
              <div class="field-grid">
                <label for="user-id">InnoOps user ID<input id="user-id" name="userId" maxlength="128" required></label>
                <label for="role">Role<select id="role" name="role" required></select></label>
                <label for="label">Label (optional)<input id="label" name="label" maxlength="128"></label>
              </div>
              <div class="actions"><button id="create-button" type="submit">Create key</button></div>
              <p id="create-error" class="error" role="alert"></p>
            </form>
            <div id="one-time" class="one-time hidden" role="status">
              <strong>Copy this key now</strong>
              <p>It cannot be retrieved after you leave this page.</p>
              <code id="issued-key"></code>
              <div class="actions"><button id="copy-key" type="button">Copy key</button><button id="dismiss-key" class="secondary" type="button">Dismiss</button></div>
            </div>
          </section>
          <section class="panel">
            <div class="topline"><div><h3>Access keys</h3><p class="muted">Secrets are never included in this list.</p></div><button id="refresh" class="secondary" type="button">Refresh</button></div>
            <div class="table-wrap">
              <table>
                <thead><tr><th>User / label</th><th>Role</th><th>Status</th><th></th></tr></thead>
                <tbody id="keys-body"></tbody>
              </table>
              <p id="keys-empty" class="empty hidden">No access keys yet.</p>
            </div>
            <p id="keys-error" class="error" role="alert"></p>
          </section>
        </div>
        <section class="panel" style="margin-top:20px">
          <h3>Role access and skills</h3>
          <p class="muted">Manage skills and assign them to roles. Tool access remains configured in deployment settings.</p>
          <div id="roles-list"></div>
          <p id="roles-error" class="error" role="alert"></p>
        </section>
        <section class="panel" style="margin-top:20px">
          <h3>Manage skills</h3>
          <p class="muted">New and updated skills persist in the gateway skill store. Existing MCP sessions keep their prompt list until they reconnect.</p>
          <form id="skill-form">
            <div class="field-grid">
              <label for="skill-id">Skill ID<input id="skill-id" maxlength="64" pattern="[a-z][a-z0-9_-]*" placeholder="leave_guide" required></label>
              <label for="skill-title">Title<input id="skill-title" maxlength="128" required></label>
              <label for="skill-description">Description<input id="skill-description" maxlength="500" required></label>
              <label for="skill-instructions" style="grid-column:1/-1">Instructions<textarea id="skill-instructions" maxlength="100000" required></textarea></label>
            </div>
            <div id="new-skill-roles" class="role-checks"></div>
            <div class="actions"><button id="add-skill" type="submit">Add skill</button></div>
            <p id="skill-form-error" class="error" role="alert"></p>
          </form>
          <div id="skill-catalog"></div>
          <div class="actions"><button id="save-skill-roles" class="secondary" type="button">Save role assignments</button></div>
          <p id="skill-save-error" class="error" role="alert"></p>
        </section>
      </section>
    </main>
    <script src="/admin/app.js" defer></script>
  </body>
</html>`;

export const adminUiScript = `(() => {
  let adminKey = '';
  let roleConfiguration = [];

  const byId = id => document.getElementById(id);
  const login = byId('login');
  const dashboard = byId('dashboard');
  const loginForm = byId('login-form');
  const adminKeyInput = byId('admin-key');
  let skillConfiguration = { skills: [], roleSkillAccess: {} };

  function showError(id, message) {
    byId(id).textContent = message || '';
  }

  function element(tag, text, className) {
    const node = document.createElement(tag);
    if (text !== undefined) node.textContent = text;
    if (className) node.className = className;
    return node;
  }

  async function request(path, options = {}) {
    const response = await fetch(path, {
      ...options,
      headers: {
        Authorization: 'Bearer ' + adminKey,
        ...(options.body ? { 'Content-Type': 'application/json' } : {}),
        ...options.headers,
      },
      cache: 'no-store',
      credentials: 'omit',
    });
    if (response.status === 401) {
      signOut();
      throw new Error('Admin key rejected. Sign in again with a valid key.');
    }
    if (!response.ok) {
      let detail = 'Request failed (' + response.status + ')';
      try {
        const body = await response.json();
        if (body && typeof body.error === 'string') detail = body.error;
      } catch {}
      throw new Error(detail);
    }
    return response.status === 204 ? undefined : response.json();
  }

  function renderRoles(roles) {
    const container = byId('roles-list');
    container.replaceChildren();
    const select = byId('role');
    select.replaceChildren();
    for (const role of roles) {
      const option = element('option', role.role);
      option.value = role.role;
      select.append(option);

      const row = element('div', undefined, 'skill-row');
      row.append(element('strong', role.role));
      const details = document.createElement('div');
      const tools = element('p', 'Tools: ' + (role.tools.length ? role.tools.join(', ') : 'None'), 'muted');
      details.append(tools);
      if (role.skills.length) {
        const list = element('ul', undefined, 'skill-list');
        for (const skill of role.skills) {
          const item = document.createElement('li');
          item.append(element('strong', skill.title + ' '), element('span', '(' + skill.id + ')'));
          item.append(element('div', skill.description, 'muted'));
          list.append(item);
        }
        details.append(list);
      } else {
        details.append(element('p', 'No skills assigned.', 'muted'));
      }
      row.append(details);
      container.append(row);
    }
  }

  function renderKeys(keys) {
    const body = byId('keys-body');
    body.replaceChildren();
    byId('keys-empty').classList.toggle('hidden', keys.length !== 0);
    for (const key of [...keys].reverse()) {
      const row = document.createElement('tr');
      const user = document.createElement('td');
      user.append(element('strong', key.userId));
      if (key.label) user.append(element('div', key.label, 'muted'));
      user.append(element('div', key.id, 'muted'));
      row.append(user);
      row.append(element('td', key.role));
      row.append(element('td', key.revokedAt ? 'Revoked' : 'Active', 'badge'));
      const action = document.createElement('td');
      if (!key.revokedAt) {
        const revoke = element('button', 'Revoke', 'danger');
        revoke.type = 'button';
        revoke.setAttribute('aria-label', 'Revoke key for ' + key.userId);
        revoke.addEventListener('click', () => revokeKey(key.id, key.userId));
        action.append(revoke);
      }
      row.append(action);
      body.append(row);
    }
  }

  async function loadDashboard() {
    showError('keys-error', '');
    showError('roles-error', '');
    const [keyData, config] = await Promise.all([
      request('/admin/keys'),
      request('/admin/config'),
    ]);
    roleConfiguration = config.roles;
    skillConfiguration = {
      skills: config.skills,
      roleSkillAccess: config.roleSkillAccess,
    };
    renderRoles(roleConfiguration);
    renderSkillCatalog();
    renderKeys(keyData.keys);
  }

  function roleChecks(container, skillId, selectedRoles, idPrefix) {
    container.replaceChildren();
    for (const role of roleConfiguration) {
      const label = element('label', undefined, 'role-check');
      const checkbox = document.createElement('input');
      checkbox.type = 'checkbox';
      checkbox.value = role.role;
      checkbox.checked = selectedRoles.includes(role.role);
      checkbox.dataset.skillId = skillId;
      checkbox.id = idPrefix + '-' + skillId + '-' + role.role;
      label.htmlFor = checkbox.id;
      label.append(checkbox, element('span', role.role));
      container.append(label);
    }
  }

  function renderSkillCatalog() {
    const newSkillRoles = byId('new-skill-roles');
    roleChecks(newSkillRoles, 'new-skill', [], 'new-role');
    const catalog = byId('skill-catalog');
    catalog.replaceChildren();
    if (!skillConfiguration.skills.length) {
      catalog.append(element('p', 'No skills configured yet.', 'empty'));
      return;
    }
    for (const skill of skillConfiguration.skills) {
      const card = element('article', undefined, 'skill-card');
      const head = element('div', undefined, 'skill-card-head');
      const title = document.createElement('div');
      title.append(element('strong', skill.title + ' '), element('span', '(' + skill.id + ')', 'muted'));
      title.append(element('p', skill.description, 'muted'));
      const remove = element('button', 'Remove', 'danger');
      remove.type = 'button';
      remove.addEventListener('click', () => removeSkill(skill.id));
      head.append(title, remove);
      card.append(head);
      const assignments = Object.entries(skillConfiguration.roleSkillAccess)
        .filter(([, ids]) => ids.includes(skill.id))
        .map(([role]) => role);
      const checks = element('div', undefined, 'role-checks');
      roleChecks(checks, skill.id, assignments, 'skill-role');
      card.append(checks);
      catalog.append(card);
    }
  }

  function readSkillAssignments() {
    const assignments = Object.fromEntries(
      roleConfiguration.map(role => [role.role, []])
    );
    for (const checkbox of byId('skill-catalog').querySelectorAll('input[type="checkbox"]')) {
      if (checkbox.checked) assignments[checkbox.value].push(checkbox.dataset.skillId);
    }
    return assignments;
  }

  async function saveSkillConfiguration(skills, roleSkillAccess) {
    showError('skill-save-error', '');
    const saveButtons = [
      byId('add-skill'),
      byId('save-skill-roles'),
      ...byId('skill-catalog').querySelectorAll('button'),
    ];
    for (const button of saveButtons) button.disabled = true;
    try {
      skillConfiguration = await request('/admin/skills', {
        method: 'PUT',
        body: JSON.stringify({ skills, roleSkillAccess }),
      });
      renderRoles(roleConfiguration.map(role => ({
        ...role,
        skills: skillConfiguration.skills
          .filter(skill => skillConfiguration.roleSkillAccess[role.role]?.includes(skill.id))
          .map(({ id, title, description }) => ({ id, title, description })),
      })));
      renderSkillCatalog();
    } catch (error) {
      showError('skill-save-error', error.message);
      throw error;
    } finally {
      for (const button of saveButtons) button.disabled = false;
    }
  }

  async function removeSkill(skillId) {
    if (!window.confirm('Remove skill "' + skillId + '" and unassign it from all roles?')) return;
    const skills = skillConfiguration.skills.filter(skill => skill.id !== skillId);
    const assignments = Object.fromEntries(
      Object.entries(readSkillAssignments()).map(([role, ids]) => [
        role,
        ids.filter(id => id !== skillId),
      ])
    );
    try {
      await saveSkillConfiguration(skills, assignments);
    } catch {}
  }

  async function refreshKeys() {
    showError('keys-error', '');
    try {
      const data = await request('/admin/keys');
      renderKeys(data.keys);
    } catch (error) {
      showError('keys-error', error.message);
    }
  }

  async function revokeKey(id, userId) {
    if (!window.confirm('Revoke the MCP access key for ' + userId + '? Existing sessions will stop working.')) return;
    showError('keys-error', '');
    try {
      await request('/admin/keys/' + encodeURIComponent(id), { method: 'DELETE' });
      await refreshKeys();
    } catch (error) {
      showError('keys-error', error.message);
    }
  }

  function signOut() {
    adminKey = '';
    adminKeyInput.value = '';
    byId('issued-key').textContent = '';
    byId('one-time').classList.add('hidden');
    dashboard.classList.add('hidden');
    login.classList.remove('hidden');
    showError('login-error', '');
  }

  loginForm.addEventListener('submit', async event => {
    event.preventDefault();
    adminKey = adminKeyInput.value;
    showError('login-error', '');
    const submit = loginForm.querySelector('button[type="submit"]');
    submit.disabled = true;
    try {
      await loadDashboard();
      login.classList.add('hidden');
      dashboard.classList.remove('hidden');
      adminKeyInput.value = '';
    } catch (error) {
      adminKey = '';
      showError('login-error', error.message);
    } finally {
      submit.disabled = false;
    }
  });

  byId('sign-out').addEventListener('click', signOut);
  byId('refresh').addEventListener('click', refreshKeys);
  byId('save-skill-roles').addEventListener('click', async () => {
    try {
      await saveSkillConfiguration(skillConfiguration.skills, readSkillAssignments());
    } catch {}
  });
  byId('skill-form').addEventListener('submit', async event => {
    event.preventDefault();
    showError('skill-form-error', '');
    const submit = byId('add-skill');
    submit.disabled = true;
    const skill = {
      id: byId('skill-id').value.trim(),
      title: byId('skill-title').value.trim(),
      description: byId('skill-description').value.trim(),
      instructions: byId('skill-instructions').value.trim(),
    };
    const assignedRoles = [...byId('new-skill-roles').querySelectorAll('input:checked')]
      .map(checkbox => checkbox.value);
    const assignments = readSkillAssignments();
    for (const role of assignedRoles) {
      assignments[role].push(skill.id);
    }
    try {
      await saveSkillConfiguration([...skillConfiguration.skills, skill], assignments);
      byId('skill-form').reset();
      renderSkillCatalog();
    } catch (error) {
      showError('skill-form-error', error.message);
    } finally {
      submit.disabled = false;
    }
  });
  byId('create-form').addEventListener('submit', async event => {
    event.preventDefault();
    showError('create-error', '');
    const submit = byId('create-button');
    submit.disabled = true;
    const payload = {
      userId: byId('user-id').value.trim(),
      role: byId('role').value,
      label: byId('label').value.trim(),
    };
    if (!payload.label) delete payload.label;
    try {
      const issued = await request('/admin/keys', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
      byId('issued-key').textContent = issued.key;
      byId('one-time').classList.remove('hidden');
      byId('create-form').reset();
      if (roleConfiguration.length) byId('role').value = roleConfiguration[0].role;
      await refreshKeys();
    } catch (error) {
      showError('create-error', error.message);
    } finally {
      submit.disabled = false;
    }
  });
  byId('copy-key').addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(byId('issued-key').textContent);
      byId('copy-key').textContent = 'Copied';
    } catch {
      showError('create-error', 'Clipboard access was denied. Select and copy the key manually.');
    }
  });
  byId('dismiss-key').addEventListener('click', () => {
    byId('issued-key').textContent = '';
    byId('one-time').classList.add('hidden');
  });
})();`;
