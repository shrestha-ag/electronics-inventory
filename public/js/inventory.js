const Inventory = (() => {
  const CATEGORIES = ['Resistor','Capacitor','Inductor','Diode','Transistor','IC','Microcontroller','Devboard','Display','Sensor','Connector','LED','Switch','Module','Other'];

  async function render() {
    const search = document.getElementById('searchParts').value.toLowerCase();
    const filter = document.getElementById('filterCategory').value;
    const parts = await DB.parts.getAll();
    const tbody = document.querySelector('#partsTable tbody');
    tbody.innerHTML = '';
    parts
      .filter(p => !filter || p.category === filter)
      .filter(p => !search || p.name.toLowerCase().includes(search) || (p.value||'').toLowerCase().includes(search))
      .forEach(p => {
        const tr = document.createElement('tr');
        tr.innerHTML = `
          <td>${p.name}</td>
          <td>${p.category||''}</td>
          <td>${p.value||''}</td>
          <td>${p.quantity||0}</td>
          <td>${p.location||''}</td>
          <td>${p.datasheet ? `<a href="${p.datasheet}" target="_blank">link</a>` : ''}</td>
          <td>
            <button data-edit="${p.id}">✏️</button>
            <button data-del="${p.id}" class="danger">🗑</button>
          </td>`;
        tbody.appendChild(tr);
      });
    tbody.querySelectorAll('[data-edit]').forEach(b => b.onclick = () => openForm(parseInt(b.dataset.edit)));
    tbody.querySelectorAll('[data-del]').forEach(b => b.onclick = async () => {
      if (confirm('Delete this part?')) { await DB.parts.delete(parseInt(b.dataset.del)); render(); }
    });
  }

  function populateCategoryFilter() {
    const sel = document.getElementById('filterCategory');
    sel.innerHTML = '<option value="">All Categories</option>' +
      CATEGORIES.map(c => `<option>${c}</option>`).join('');
  }

  async function openForm(id=null) {
    const part = id ? await DB.parts.get(id) : {};
    const body = document.getElementById('modalBody');
    body.innerHTML = `
      <h3>${id ? 'Edit' : 'Add'} Part</h3>
      <div class="form-group"><label>Name *</label><input id="f-name" value="${part.name||''}"/></div>
      <div class="form-group"><label>Category</label>
        <select id="f-cat">${CATEGORIES.map(c => `<option ${c===part.category?'selected':''}>${c}</option>`).join('')}</select>
      </div>
      <div class="form-group"><label>Value / Specification</label><input id="f-val" value="${part.value||''}" placeholder="e.g. 10kΩ, 100µF, ATmega328"/></div>
      <div class="form-group"><label>Quantity</label><input type="number" id="f-qty" value="${part.quantity||0}" min="0"/></div>
      <div class="form-group"><label>Location</label><input id="f-loc" value="${part.location||''}" placeholder="e.g. Bin A3"/></div>
      <div class="form-group"><label>Datasheet URL</label><input id="f-ds" value="${part.datasheet||''}"/></div>
      <div class="form-group"><label>Notes</label><textarea id="f-notes">${part.notes||''}</textarea></div>
      <button class="primary" id="f-save">Save</button>`;
    document.getElementById('modal').classList.remove('hidden');
    document.getElementById('f-save').onclick = async () => {
      const obj = {
        name: document.getElementById('f-name').value.trim(),
        category: document.getElementById('f-cat').value,
        value: document.getElementById('f-val').value,
        quantity: parseInt(document.getElementById('f-qty').value)||0,
        location: document.getElementById('f-loc').value,
        datasheet: document.getElementById('f-ds').value,
        notes: document.getElementById('f-notes').value,
      };
      if (!obj.name) return alert('Name required');
      if (id) { obj.id = id; await DB.parts.put(obj); } else { await DB.parts.add(obj); }
      document.getElementById('modal').classList.add('hidden');
      render();
    };
  }

  return { render, openForm, populateCategoryFilter, CATEGORIES };
})();