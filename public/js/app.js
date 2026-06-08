document.addEventListener('DOMContentLoaded', async () => {
  // Request persistent storage so the browser won't auto-clear our data
  if (navigator.storage && navigator.storage.persist) {
    const isPersisted = await navigator.storage.persisted();
    if (!isPersisted) {
      const granted = await navigator.storage.persist();
      console.log(granted ? '✅ Storage will persist' : '⚠️ Storage may be cleared under pressure');
    }
  }
  await DB.open();
  Inventory.populateCategoryFilter();

  // Navigation
  document.querySelectorAll('.nav-btn[data-view]').forEach(btn => {
    btn.onclick = () => {
      document.querySelectorAll('.nav-btn[data-view]').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      document.querySelectorAll('.view').forEach(v => v.classList.remove('active'));
      document.getElementById(btn.dataset.view).classList.add('active');
      if (btn.dataset.view === 'dashboard') renderDashboard();
      if (btn.dataset.view === 'inventory') Inventory.render();
      if (btn.dataset.view === 'projects') Projects.backToList();
    };
  });

  // Modal close
  document.getElementById('modalClose').onclick = () => document.getElementById('modal').classList.add('hidden');

  // Inventory
  document.getElementById('addPartBtn').onclick = () => Inventory.openForm();
  document.getElementById('searchParts').oninput = Inventory.render;
  document.getElementById('filterCategory').onchange = Inventory.render;

  // Projects
  document.getElementById('addProjectBtn').onclick = () => Projects.openForm();
  document.getElementById('searchProjects').oninput = Projects.renderList;
  document.getElementById('backToProjects').onclick = Projects.backToList;
  document.getElementById('editProjectBtn').onclick = () => Projects.openForm(Projects.getCurrentId());
  document.getElementById('deleteProjectBtn').onclick = Projects.deleteProject;
  document.getElementById('assignPartBtn').onclick = Projects.assignPart;
  document.getElementById('photoUpload').onchange = (e) => Projects.addPhotos(e.target.files);

  // Tabs (event delegation — works even when project detail is hidden initially)
  document.getElementById('projectDetail').addEventListener('click', (e) => {
    const btn = e.target.closest('.tab-btn');
    if (!btn) return;

    const tabName = btn.dataset.tab;
    if (!tabName) return;

    // Scope queries to project detail so nav buttons aren't affected
    const detail = document.getElementById('projectDetail');
    detail.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
    detail.querySelectorAll('.tab-content').forEach(c => c.classList.remove('active'));

    btn.classList.add('active');
    const target = document.getElementById('tab-' + tabName);
    if (target) target.classList.add('active');

    if (tabName === 'schematic') {
      // Defer so the container has layout before JointJS measures it
      setTimeout(() => Schematic.init(), 0);
    }
  });

  // Schematic
  document.getElementById('addSchemComponent').onclick = Schematic.addComponent;
  document.getElementById('saveSchematic').onclick = () => Projects.saveSchematic(Schematic.getData());
  document.getElementById('clearSchematic').onclick = Schematic.clear;

  // Export / Import
  document.getElementById('exportBtn').onclick = async () => {
    const data = await DB.exportAll();
    const blob = new Blob([JSON.stringify(data, null, 2)], { type:'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `electronics-backup-${Date.now()}.json`;
    a.click();
  };
  document.getElementById('importBtn').onclick = () => document.getElementById('importFile').click();
  document.getElementById('importFile').onchange = async (e) => {
    const file = e.target.files[0]; if (!file) return;
    const text = await file.text();
    if (confirm('Import will ADD entries to your database. Continue?')) {
      await DB.importAll(JSON.parse(text));
      renderDashboard(); Inventory.render(); Projects.renderList();
      alert('Import complete!');
    }
  };

  async function renderDashboard() {
    const parts = await DB.parts.getAll();
    const projects = await DB.projects.getAll();
    document.getElementById('totalParts').textContent = parts.length;
    document.getElementById('totalProjects').textContent = projects.length;
    document.getElementById('totalAssigned').textContent =
      projects.reduce((sum, p) => sum + (p.components||[]).length, 0);
    document.getElementById('lowStock').textContent = parts.filter(p => (p.quantity||0) < 5).length;

    const recent = document.getElementById('recentProjects');
    recent.innerHTML = '';
    projects.slice(-6).reverse().forEach(p => {
      const card = document.createElement('div');
      card.className = 'proj-card';
      card.innerHTML = `<h3>${p.name}</h3><p>${(p.description||'').slice(0,60)}</p><div class="meta">${p.status||'Active'}</div>`;
      card.onclick = () => {
        document.querySelector('[data-view="projects"]').click();
        Projects.openProject(p.id);
      };
      recent.appendChild(card);
    });
  }

  renderDashboard();
});