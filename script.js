const blocks = [];

function addBlock(type) {
  const id = Date.now() + Math.random();
  if (type === 'print') {
    blocks.push({ id, type: 'print', value: 'Hello, PyBlock!' });
  } else if (type === 'var') {
    blocks.push({ id, type: 'var', name: 'x', value: '10' });
  }
  render();
}

function removeBlock(id) {
  const idx = blocks.findIndex(b => b.id === id);
  if (idx !== -1) blocks.splice(idx, 1);
  render();
}

function updateBlock(id, field, val) {
  const block = blocks.find(b => b.id === id);
  if (block) {
    block[field] = val;
    generateCode();
  }
}

function render() {
  const list = document.getElementById('workspace-list');
  if (blocks.length === 0) {
    list.innerHTML = '<p class="empty-hint">Click a block in the toolbox to add it here.</p>';
    generateCode();
    return;
  }

  list.innerHTML = '';
  blocks.forEach(b => {
    const div = document.createElement('div');
    div.className = 'block-item';

    if (b.type === 'print') {
      div.innerHTML = `
        <span>Print</span>
        <input type="text" value="${b.value}" oninput="updateBlock(${b.id}, 'value', this.value)" />
        <button class="remove-btn" onclick="removeBlock(${b.id})">✕</button>
      `;
    } else if (b.type === 'var') {
      div.innerHTML = `
        <span>Set</span>
        <input type="text" value="${b.name}" style="max-width:70px" oninput="updateBlock(${b.id}, 'name', this.value)" />
        <span>=</span>
        <input type="text" value="${b.value}" oninput="updateBlock(${b.id}, 'value', this.value)" />
        <button class="remove-btn" onclick="removeBlock(${b.id})">✕</button>
      `;
    }
    list.appendChild(div);
  });

  generateCode();
}

function generateCode() {
  const lines = blocks.map(b => {
    if (b.type === 'print') {
      return `print("${b.value}")`;
    } else if (b.type === 'var') {
      return `${b.name || 'x'} = ${b.value || '0'}`;
    }
    return '';
  });

  document.getElementById('code-output').textContent =
    lines.length ? lines.join('\n') : '# Your Python code will appear here';
}
