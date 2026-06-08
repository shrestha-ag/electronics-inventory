const Projects = (() => {
  let currentProjectId = null;

  async function renderList() {
    const search = (document.getElementById('searchProjects').value||'').toLowerCase();
    const projects = await DB.projects.getAll();
    const grid = document.getElementById('projectCards');
    grid.innerHTML = '';
    projects
      .filter(p => !search || p.name.toLowerCase().includes(search))
      .forEach(p => {
        const card = document.createElement('div');
        card.className = 'proj-card';
        card.innerHTML = `
          <h3>${p.name}</h3>
          <p>${(p.description||'').slice(0,80)}${(p.description||'').length>80?'…':''}</p>
          <div class="meta">📦 ${(p.components||[]).length} parts • ${p.status||'Active'}</div>`;
        card.onclick = () => openProject(p.id);
        grid.appendChild(card);
      });
  }

  async function openForm(id=null) {
    const p = id ? await DB.projects.get(id) : {};
    const body = document.getElementById('modalBody');
    body.innerHTML = `
      <h3>${id ? 'Edit' : 'New'} Project</h3>
      <div class="form-group"><label>Name *</label><input id="p-name" value="${p.name||''}"/></div>
      <div class="form-group"><label>Description</label><textarea id="p-desc">${p.description||''}</textarea></div>
      <div class="form-group"><label>Status</label>
        <select id="p-status">
          ${['Planning','Active','Completed','On Hold'].map(s=>`<option ${s===p.status?'selected':''}>${s}</option>`).join('')}
        </select>
      </div>
      <button class="primary" id="p-save">Save</button>`;
    document.getElementById('modal').classList.remove('hidden');
    document.getElementById('p-save').onclick = async () => {
      const obj = {
        name: document.getElementById('p-name').value.trim(),
        description: document.getElementById('p-desc').value,
        status: document.getElementById('p-status').value
      };
      if (!obj.name) return alert('Name required');
      if (id) { obj.id = id; await DB.projects.put(obj); }
      else { await DB.projects.add(obj); }
      document.getElementById('modal').classList.add('hidden');
      renderList();
      if (id === currentProjectId) openProject(id);
    };
  }

  async function openProject(id) {
    currentProjectId = id;
    const p = await DB.projects.get(id);
    document.getElementById('projectsList').classList.add('hidden');
    document.getElementById('projectDetail').classList.remove('hidden');
    document.getElementById('projectName').textContent = p.name;
    document.getElementById('projectDescription').textContent = p.description || 'No description.';
    document.getElementById('projectStatus').textContent = p.status || 'Active';
    document.getElementById('projectCreated').textContent = new Date(p.createdAt).toLocaleString();
    await renderAssigned();
    renderPhotos(p);
    Schematic.load(p.schematic);
  }

  async function renderAssigned() {
    const p = await DB.projects.get(currentProjectId);
    const parts = await DB.parts.getAll();
    const sel = document.getElementById('assignPartSelect');
    sel.innerHTML = '<option value="">Select a part…</option>' +
      parts.map(pt => `<option value="${pt.id}">${pt.name} (${pt.value||''}) — Qty: ${pt.quantity}</option>`).join('');
    const tbody = document.querySelector('#assignedTable tbody');
    tbody.innerHTML = '';
    (p.components||[]).forEach(c => {
      const part = parts.find(x => x.id === c.partId);
      if (!part) return;
      const tr = document.createElement('tr');
      tr.innerHTML = `
        <td>${part.name}</td><td>${part.category||''}</td>
        <td>${c.qty}</td><td>${part.quantity}</td>
        <td><button data-rm="${c.partId}" class="danger">Remove</button></td>`;
      tbody.appendChild(tr);
    });
    tbody.querySelectorAll('[data-rm]').forEach(b => b.onclick = async () => {
      await DB.projects.removeComponent(currentProjectId, parseInt(b.dataset.rm));
      renderAssigned();
    });
  }

  async function assignPart() {
    const partId = parseInt(document.getElementById('assignPartSelect').value);
    const qty = parseInt(document.getElementById('assignQty').value)||1;
    if (!partId) return;
    await DB.projects.addComponent(currentProjectId, partId, qty);
    renderAssigned();
  }

  function renderPhotos(p) {
    const gallery = document.getElementById('photoGallery');
    gallery.innerHTML = '';
    (p.photos||[]).forEach(photo => {
      const div = document.createElement('div');
      div.className = 'photo';
      div.innerHTML = `<img src="${photo.dataUrl}"/><button data-id="${photo.id}">×</button>`;
      gallery.appendChild(div);
    });
    gallery.querySelectorAll('button').forEach(b => b.onclick = async () => {
      await DB.projects.removePhoto(currentProjectId, parseInt(b.dataset.id));
      const proj = await DB.projects.get(currentProjectId);
      renderPhotos(proj);
    });
  }

  async function addPhotos(files) {
    for (const f of files) {
      const dataUrl = await new Promise(res => {
        const r = new FileReader(); r.onload = e => res(e.target.result); r.readAsDataURL(f);
      });
      await DB.projects.addPhoto(currentProjectId, dataUrl);
    }
    const proj = await DB.projects.get(currentProjectId);
    renderPhotos(proj);
  }

  async function saveSchematic(data) {
    await DB.projects.saveSchematic(currentProjectId, data);
    alert('Schematic saved!');
  }

  async function deleteProject() {
    if (!confirm('Delete this project?')) return;
    await DB.projects.delete(currentProjectId);
    backToList();
  }

  function backToList() {
    document.getElementById('projectsList').classList.remove('hidden');
    document.getElementById('projectDetail').classList.add('hidden');
    renderList();
  }

  return { renderList, openForm, openProject, assignPart, addPhotos, saveSchematic,
    deleteProject, backToList, getCurrentId: () => currentProjectId };
})();