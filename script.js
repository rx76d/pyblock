let isDevMode = false;
let pyodide = null;
const blocks = [];

async function initPyodide() {
  const btn = document.getElementById('run-btn');
  try {
    pyodide = await loadPyodide();
    btn.disabled = false;
    btn.textContent = '▶ Run';
  } catch (err) {
    btn.textContent = '❌ Pyodide Error';
    logTerminal(`Failed to load Pyodide: ${err.message}`);
  }
}

function toggleMode() {
  isDevMode = !isDevMode;
  document.getElementById('mode-toggle').textContent = isDevMode ? '🐍 Developer' : '🎓 Student';
  document.querySelectorAll('[data-label-student]').forEach(el => {
    el.textContent = isDevMode ? el.dataset.labelDev : el.dataset.labelStudent;
  });
  render();
}

function addBlock(type) {
  const id = Date.now() + Math.random();
  const defaults = {
    print: { value: '"Hello from PyBlock v3!"' },
    input: { name: 'user', prompt: 'Enter something: ' },
    var: { name: 'x', value: '10' },
    list: { name: 'items', value: '1, 2, 3' },
    if: { cond: 'x > 5' },
    for: { count: '3' },
    def: { name: 'greet', params: '' }
  };
  blocks.push({ id, type, indent: 0, ...defaults[type] });
  render();
}

function changeIndent(id, delta) {
  const b = blocks.find(x => x.id === id);
  if (b) {
    b.indent = Math.max(0, Math.min(4, b.indent + delta));
    render();
  }
}

function removeBlock(id) {
  const idx = blocks.findIndex(b => b.id === id);
  if (idx !== -1) blocks.splice(idx, 1);
  render();
}

function clearWorkspace() {
  blocks.length = 0;
  render();
}

function updateField(id, field, val) {
  const b = blocks.find(x => x.id === id);
  if (b) {
    b[field] = val;
    generateCode();
  }
}

function render() {
  const list = document.getElementById('workspace-list');
  if (blocks.length === 0) {
    list.innerHTML = '<p class="text-slate-500 text-sm">Add blocks from the toolbox to get started.</p>';
    generateCode();
    return;
  }

  list.innerHTML = '';
  blocks.forEach(b => {
    const row = document.createElement('div');
    row.style.marginLeft = `${b.indent * 18}px`;
    row.className = 'bg-gray-50 border border-gray-300 rounded p-2 flex items-center gap-2 text-sm text-gray-800';

    let fields = '';
    if (b.type === 'print') {
      fields = `<span class="text-sky-400 font-semibold">${isDevMode ? 'print' : 'Print'}</span>
                <input class="bg-white border border-gray-300 text-gray-800 rounded px-2 py-1 flex-1" value="${b.value}" oninput="updateField(${b.id},'value',this.value)">`;
    } else if (b.type === 'input') {
      fields = `<input class="bg-white border border-gray-300 text-gray-800 rounded px-2 py-1 w-20" value="${b.name}" oninput="updateField(${b.id},'name',this.value)">
                <span class="text-sky-400 font-semibold">${isDevMode ? '= input' : 'Ask'}</span>
                <input class="bg-white border border-gray-300 text-gray-800 rounded px-2 py-1 flex-1" value="${b.prompt}" oninput="updateField(${b.id},'prompt',this.value)">`;
    } else if (b.type === 'var') {
      fields = `<input class="bg-white border border-gray-300 text-gray-800 rounded px-2 py-1 w-20" value="${b.name}" oninput="updateField(${b.id},'name',this.value)">
                <span>=</span>
                <input class="bg-white border border-gray-300 text-gray-800 rounded px-2 py-1 flex-1" value="${b.value}" oninput="updateField(${b.id},'value',this.value)">`;
    } else if (b.type === 'list') {
      fields = `<input class="bg-white border border-gray-300 text-gray-800 rounded px-2 py-1 w-20" value="${b.name}" oninput="updateField(${b.id},'name',this.value)">
                <span class="text-amber-400">= [</span>
                <input class="bg-white border border-gray-300 text-gray-800 rounded px-2 py-1 flex-1" value="${b.value}" oninput="updateField(${b.id},'value',this.value)">
                <span class="text-amber-400">]</span>`;
    } else if (b.type === 'if') {
      fields = `<span class="text-purple-400 font-semibold">${isDevMode ? 'if' : 'If'}</span>
                <input class="bg-white border border-gray-300 text-gray-800 rounded px-2 py-1 flex-1" value="${b.cond}" oninput="updateField(${b.id},'cond',this.value)">`;
    } else if (b.type === 'for') {
      fields = `<span class="text-purple-400 font-semibold">${isDevMode ? 'for i in range' : 'Repeat'}</span>
                <input class="bg-white border border-gray-300 text-gray-800 rounded px-2 py-1 w-20" value="${b.count}" oninput="updateField(${b.id},'count',this.value)">`;
    } else if (b.type === 'def') {
      fields = `<span class="text-pink-400 font-semibold">def</span>
                <input class="bg-white border border-gray-300 text-gray-800 rounded px-2 py-1 flex-1" value="${b.name}" oninput="updateField(${b.id},'name',this.value)">
                <span>(${b.params})</span>`;
    }

    row.innerHTML = `
      ${fields}
      <button onclick="changeIndent(${b.id},-1)" class="px-1.5 py-0.5 bg-gray-200 hover:bg-gray-300 text-gray-700 rounded text-xs">←</button>
      <button onclick="changeIndent(${b.id},1)" class="px-1.5 py-0.5 bg-gray-200 hover:bg-gray-300 text-gray-700 rounded text-xs">→</button>
      <button onclick="removeBlock(${b.id})" class="px-1.5 py-0.5 bg-rose-600 text-white rounded text-xs">✕</button>
    `;
    list.appendChild(row);
  });

  generateCode();
}

function generateCode() {
  const lines = blocks.map(b => {
    const pad = '    '.repeat(b.indent);
    switch (b.type) {
      case 'print': return `${pad}print(${b.value})`;
      case 'input': return `${pad}${b.name} = input("${b.prompt}")`;
      case 'var': return `${pad}${b.name} = ${b.value}`;
      case 'list': return `${pad}${b.name} = [${b.value}]`;
      case 'if': return `${pad}if ${b.cond}:`;
      case 'for': return `${pad}for i in range(${b.count}):`;
      case 'def': return `${pad}def ${b.name}(${b.params}):`;
      default: return '';
    }
  });
  document.getElementById('code-output').textContent = lines.length ? lines.join('\n') : '# Empty workspace';
}

function logTerminal(text) {
  const term = document.getElementById('terminal-output');
  term.textContent += text + '\n';
  term.scrollTop = term.scrollHeight;
}

function clearTerminal() {
  document.getElementById('terminal-output').textContent = '';
}

async function runPython() {
  if (!pyodide) return;
  clearTerminal();
  const code = document.getElementById('code-output').textContent;
  pyodide.setStdout({ batched: (s) => logTerminal(s) });
  pyodide.setStderr({ batched: (s) => logTerminal('ERR: ' + s) });
  try {
    await pyodide.runPythonAsync(code);
  } catch (err) {
    logTerminal('Error: ' + err.message);
  }
}

function copyCode() {
  navigator.clipboard.writeText(document.getElementById('code-output').textContent);
}

render();
initPyodide();
