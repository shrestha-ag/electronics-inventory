const Schematic = (() => {
  let graph, paper;

  function init() {
    if (graph) return;
    graph = new joint.dia.Graph();
    paper = new joint.dia.Paper({
      el: document.getElementById('schematicPaper'),
      model: graph,
      width: 1200,
      height: 600,
      gridSize: 10,
      drawGrid: true,
      background: { color: '#fafbfc' },
      defaultLink: () => new joint.shapes.standard.Link({
        attrs: { line: { stroke: '#1e3a8a', strokeWidth: 2 } }
      }),
      linkPinning: false,
      validateConnection: (vS, mS, vT, mT) => vS !== vT
    });

    // Double-click on link to delete
    paper.on('link:pointerdblclick', (linkView) => {
      if (confirm('Delete this connection?')) linkView.model.remove();
    });

    // Right-click element to delete
    paper.on('element:contextmenu', (elView, evt) => {
      evt.preventDefault();
      if (confirm('Delete this component from diagram?')) elView.model.remove();
    });
  }

  async function addComponent() {
    const projId = Projects.getCurrentId();
    const proj = await DB.projects.get(projId);
    const parts = await DB.parts.getAll();
    const assigned = (proj.components||[]).map(c => parts.find(p => p.id === c.partId)).filter(Boolean);

    if (assigned.length === 0) {
      alert('Assign parts to this project first (Components tab).');
      return;
    }

    const body = document.getElementById('modalBody');
    body.innerHTML = `
      <h3>Add Component to Diagram</h3>
      <div class="form-group"><label>Component</label>
        <select id="sc-part">${assigned.map(p => `<option value="${p.id}">${p.name} (${p.value||''})</option>`).join('')}</select>
      </div>
      <div class="form-group"><label>Pins</label><input type="number" id="sc-pins" value="2" min="1" max="40"/></div>
      <button class="primary" id="sc-add">Add</button>`;
    document.getElementById('modal').classList.remove('hidden');
    document.getElementById('sc-add').onclick = () => {
      const partId = parseInt(document.getElementById('sc-part').value);
      const pins = parseInt(document.getElementById('sc-pins').value)||2;
      const part = assigned.find(p => p.id === partId);
      createElement(part, pins, 100, 100);
      document.getElementById('modal').classList.add('hidden');
    };
  }

  function createElement(part, pinCount, x, y) {
    const width = Math.max(120, 30 + pinCount * 15);
    const height = 80;
    const ports = [];
    for (let i = 0; i < pinCount; i++) {
      ports.push({
        id: `p${i}`,
        group: i % 2 === 0 ? 'top' : 'bottom',
        attrs: { label: { text: `${i+1}` } }
      });
    }

    const el = new joint.shapes.standard.Rectangle({
      position: { x, y },
      size: { width, height },
      attrs: {
        body: { fill: '#dbeafe', stroke: '#1e3a8a', strokeWidth: 2, rx: 6, ry: 6 },
        label: { text: `${part.name}\n${part.value||''}`, fill: '#1e3a8a', fontSize: 12, fontWeight: 'bold' }
      },
      ports: {
        groups: {
          top: { position: 'top', attrs: { circle: { r: 5, magnet: true, fill: '#1e3a8a' } }, label: { position: 'top' } },
          bottom: { position: 'bottom', attrs: { circle: { r: 5, magnet: true, fill: '#1e3a8a' } }, label: { position: 'bottom' } }
        },
        items: ports
      }
    });
    el.prop('partId', part.id);
    graph.addCell(el);
  }

  function load(data) {
    init();
    graph.clear();
    if (data) {
      try { graph.fromJSON(data); } catch(e) { console.error('Schematic load error', e); }
    }
  }

  function getData() { return graph ? graph.toJSON() : null; }

  function clear() {
    if (confirm('Clear the entire schematic?')) graph.clear();
  }

  return { init, addComponent, load, getData, clear };
})();