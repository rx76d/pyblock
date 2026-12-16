document.addEventListener('contextmenu', event => event.preventDefault());
document.onkeydown = function(e) {
    if(e.keyCode == 123) return false; 
    if(e.ctrlKey && e.shiftKey && (e.keyCode == 'I'.charCodeAt(0) || e.keyCode == 'C'.charCodeAt(0) || e.keyCode == 'J'.charCodeAt(0))) return false;
    if(e.ctrlKey && e.keyCode == 'U'.charCodeAt(0)) return false;
}

window.author = "Rudra";
console.log("%c PyBlock by Rudra ", "background: #4f46e5; color: white; padding: 5px; border-radius: 5px; font-weight: bold;");
console.log("Check out my work: https://github.com/rudrap2009");

let isAdvanced = false;
let pyodide = null;
let draggedBlockId = null;
let inputResolver = null;

function switchMobileTab(tabName) {
    const tToolbox = document.getElementById('mobile-toolbox');
    const tWorkspace = document.getElementById('mobile-workspace');
    const tCode = document.getElementById('mobile-code');
    const btnTool = document.getElementById('tab-toolbox');
    const btnWork = document.getElementById('tab-workspace');
    const btnCode = document.getElementById('tab-code');

    [btnTool, btnWork, btnCode].forEach(b => { b.classList.remove('mobile-tab-active', 'text-indigo-600'); b.classList.add('text-gray-500'); });
    tToolbox.classList.remove('flex'); tToolbox.classList.add('hidden');
    tWorkspace.classList.remove('flex'); tWorkspace.classList.add('hidden');
    tCode.classList.remove('flex'); tCode.classList.add('hidden');

    if (tabName === 'toolbox') { tToolbox.classList.remove('hidden'); tToolbox.classList.add('flex'); btnTool.classList.add('mobile-tab-active', 'text-indigo-600'); btnTool.classList.remove('text-gray-500'); } 
    else if (tabName === 'workspace') { tWorkspace.classList.remove('hidden'); tWorkspace.classList.add('flex'); btnWork.classList.add('mobile-tab-active', 'text-indigo-600'); btnWork.classList.remove('text-gray-500'); } 
    else if (tabName === 'code') { tCode.classList.remove('hidden'); tCode.classList.add('flex'); btnCode.classList.add('mobile-tab-active', 'text-indigo-600'); btnCode.classList.remove('text-gray-500'); }
}

const consoleArea = document.getElementById('console-area');
const resizer = document.getElementById('resizer');
const toggleBtn = document.getElementById('console-toggle-btn');
let isResizing = false;

function startResize(e) { if(e.target === toggleBtn) return; isResizing = true; document.addEventListener('mousemove', resize); document.addEventListener('mouseup', stopResize); document.body.style.cursor = 'row-resize'; }
function resize(e) { if (!isResizing) return; const sidebarHeight = document.querySelector('aside.w-\\[400px\\]').offsetHeight; const newHeight = sidebarHeight - e.clientY; if (newHeight > 50 && newHeight < sidebarHeight - 100) consoleArea.style.height = `${newHeight}px`; }
function stopResize() { isResizing = false; document.removeEventListener('mousemove', resize); document.removeEventListener('mouseup', stopResize); document.body.style.cursor = 'default'; }
function toggleConsole() { if (consoleArea.style.height === '30px') { consoleArea.style.height = '200px'; toggleBtn.innerText = '▼'; } else { consoleArea.style.height = '30px'; toggleBtn.innerText = '▲'; } }
function clearConsole() { document.getElementById('console-output').innerText = ''; }

const termInput = document.getElementById('term-input');
const inputLine = document.getElementById('input-line');
termInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && inputResolver) {
        const val = termInput.value;
        document.getElementById('console-output').innerText += val + '\n';
        termInput.value = '';
        inputLine.classList.add('hidden');
        inputResolver(val);
        inputResolver = null;
    }
});

function waitForInput() {
    return new Promise((resolve) => {
        inputLine.classList.remove('hidden');
        termInput.focus();
        inputResolver = resolve;
        const scroll = document.getElementById('console-scroll');
        scroll.scrollTop = scroll.scrollHeight;
        termInput.click(); 
    });
}

async function loadPyodideEngine() {
    if (!pyodide) {
        document.getElementById('run-btn').innerText = 'Loading...';
        pyodide = await loadPyodide();
        await pyodide.loadPackage("micropip");
        pyodide.setStdout({ batched: (msg) => { const consoleOut = document.getElementById('console-output'); consoleOut.innerText += msg + '\n'; const scroll = document.getElementById('console-scroll'); scroll.scrollTop = scroll.scrollHeight; } });
        window.waitForInput = waitForInput;
        document.getElementById('run-btn').innerHTML = `<svg class="w-3 h-3" fill="currentColor" viewBox="0 0 20 20"><path fill-rule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM9.555 7.168A1 1 0 008 8v4a1 1 0 001.555.832l3-2a1 1 0 000-1.664l-3-2z" clip-rule="evenodd"></path></svg> Run`;
    }
}

async function runPython() {
    await loadPyodideEngine();
    let userCode = document.getElementById('python-code').innerText;
    document.getElementById('console-output').innerText = ">>> Running...\n";
    let execCode = userCode.replace(/\binput\(/g, "await input(").replace(/\btime\.sleep\(/g, "await asyncio.sleep(").replace(/\bdef /g, "async def "); 
    const wrappedCode = `
import asyncio
import builtins
import micropip
from js import waitForInput
async def input(prompt=""):
print(prompt, end="")
return await waitForInput()
builtins.input = input
async def main():
${execCode.split('\n').map(line => '    ' + line).join('\n')}
await main()
    `;
    try { await pyodide.runPythonAsync(wrappedCode); } catch (err) { document.getElementById('console-output').innerText += `\nError:\n${err}`; }
}

const labels = {
    print: { basic: "Say Something", adv: "print()" },
    input: { basic: "Ask User", adv: "input()" },
    variable: { basic: "Set Variable", adv: "Variable =" },
    f_string: { basic: "Join Text", adv: "f-String" },
    if: { basic: "Check If", adv: "if ... else" },
    loop: { basic: "Repeat x Times", adv: "for loop" },
    while: { basic: "While Condition", adv: "while loop" },
    compare: { basic: "Compare Values", adv: "Logic == < >" },
    logic_op: { basic: "Logic", adv: "Logical Op" },
    try_except: { basic: "Catch Errors", adv: "try / except" },
    math: { basic: "Do Math", adv: "Calculation" },
    random: { basic: "Random Number", adv: "random()" },
    list_create: { basic: "Make List", adv: "List []" },
    list_append: { basic: "Add to List", adv: ".append()" },
    list_remove: { basic: "Remove Item", adv: ".remove()" },
    list_get: { basic: "Get Item", adv: "list[i]" },
    dict_create: { basic: "Make Dictionary", adv: "Dict {}" },
    dict_get: { basic: "Get Value", adv: "dict[k]" },
    str_len: { basic: "Count Letters", adv: "len()" },
    str_case: { basic: "Change Case", adv: ".upper()" },
    import_lib: { basic: "Use Tool", adv: "import" },
    pip_install: { basic: "Install Tool", adv: "pip install" },
    function_def: { basic: "Define Function", adv: "def function()" },
    return: { basic: "Return Result", adv: "return" },
    class_def: { basic: "Define Class", adv: "class Name:" }
};

const blockStyles = {
    print: ['border-blue-500', 'bg-blue-100', 'text-blue-900'],
    input: ['border-blue-500', 'bg-blue-100', 'text-blue-900'],
    variable: ['border-orange-500', 'bg-orange-100', 'text-orange-900'],
    f_string: ['border-blue-600', 'bg-blue-50', 'text-blue-900'],
    math: ['border-purple-500', 'bg-purple-100', 'text-purple-900'],
    random: ['border-purple-400', 'bg-purple-50', 'text-purple-900'],
    compare: ['border-green-600', 'bg-green-50', 'text-green-900'],
    logic_op: ['border-green-700', 'bg-green-50', 'text-green-900'],
    list_create: ['border-indigo-500', 'bg-indigo-100', 'text-indigo-900'],
    list_append: ['border-indigo-400', 'bg-indigo-50', 'text-indigo-900'],
    list_remove: ['border-indigo-400', 'bg-indigo-50', 'text-indigo-900'],
    list_get: ['border-indigo-400', 'bg-indigo-50', 'text-indigo-900'],
    dict_create: ['border-violet-500', 'bg-violet-100', 'text-violet-900'],
    dict_get: ['border-violet-400', 'bg-violet-50', 'text-violet-900'],
    str_len: ['border-gray-500', 'bg-gray-100', 'text-gray-900'],
    str_case: ['border-gray-500', 'bg-gray-100', 'text-gray-900'],
    loop: ['border-yellow-500', 'bg-yellow-100', 'text-yellow-900'],
    while: ['border-red-500', 'bg-red-100', 'text-red-900'],
    if: ['border-green-500', 'bg-green-100', 'text-green-900'],
    try_except: ['border-rose-500', 'bg-rose-100', 'text-rose-900'],
    import_lib: ['border-pink-500', 'bg-pink-100', 'text-pink-900'],
    pip_install: ['border-pink-600', 'bg-pink-100', 'text-pink-900'],
    function_def: ['border-cyan-600', 'bg-cyan-100', 'text-cyan-900'],
    return: ['border-cyan-700', 'bg-cyan-50', 'text-cyan-900'],
    class_def: ['border-slate-600', 'bg-slate-100', 'text-slate-900']
};

document.querySelectorAll('.toolbox-btn').forEach(btn => {
    btn.className += ' w-full text-left px-3 py-2 rounded border-l-4 shadow-sm hover:shadow hover:translate-x-1 transition-all text-xs font-semibold mb-1.5 flex items-center gap-2';
});

let blocks = [];
let nextId = 1;

function filterBlocks() {
    const input = document.getElementById('search-box');
    const filter = input.value.toUpperCase();
    const buttons = document.getElementsByClassName('toolbox-btn');
    const categories = document.getElementsByClassName('toolbox-category');
    for (let c of categories) c.style.display = "block";
    for (let i = 0; i < buttons.length; i++) {
        const txtValue = buttons[i].getAttribute('data-type') + (buttons[i].textContent || "");
        buttons[i].style.display = txtValue.toUpperCase().indexOf(filter) > -1 ? "" : "none";
    }
}

function toggleMode() {
    isAdvanced = !isAdvanced;
    const bBasic = document.getElementById('mode-basic');
    const bAdv = document.getElementById('mode-advanced');
    const label = document.getElementById('mode-label');
    if(isAdvanced) {
        bBasic.classList.replace('text-indigo-600', 'text-gray-400'); bBasic.classList.remove('bg-white', 'shadow-sm');
        bAdv.classList.add('bg-white', 'shadow-sm'); bAdv.classList.replace('text-gray-400', 'text-indigo-600');
        label.innerText = "Developer Mode"; label.classList.replace('text-indigo-600', 'text-gray-600');
    } else {
        bAdv.classList.replace('text-indigo-600', 'text-gray-400'); bAdv.classList.remove('bg-white', 'shadow-sm');
        bBasic.classList.add('bg-white', 'shadow-sm'); bBasic.classList.replace('text-gray-400', 'text-indigo-600');
        label.innerText = "Student Mode"; label.classList.replace('text-gray-600', 'text-indigo-600');
    }
    updateToolboxText();
    render();
}

function updateToolboxText() {
    document.querySelectorAll('.toolbox-btn').forEach(btn => {
        const type = btn.getAttribute('data-type');
        if (labels[type]) btn.innerText = isAdvanced ? labels[type].adv : labels[type].basic;
    });
}

function handleDragStart(e, id) {
    if (!e.target.closest('.drag-handle')) { e.preventDefault(); return; }
    draggedBlockId = id; e.dataTransfer.effectAllowed = 'move'; e.dataTransfer.setData('text/plain', id);
}
function handleDragOver(e, id) { e.preventDefault(); e.dataTransfer.dropEffect = 'move'; const el = document.getElementById(`block-${id}`); el.classList.add('drag-over'); }
function handleDragLeave(e, id) { const el = document.getElementById(`block-${id}`); el.classList.remove('drag-over'); }
function handleDrop(e, targetId) {
    e.preventDefault(); const el = document.getElementById(`block-${targetId}`); el.classList.remove('drag-over');
    if (draggedBlockId === targetId) return;
    function swap(list) {
        const dragIdx = list.findIndex(b => b.id === draggedBlockId);
        const targetIdx = list.findIndex(b => b.id === targetId);
        if (dragIdx !== -1 && targetIdx !== -1) { [list[dragIdx], list[targetIdx]] = [list[targetIdx], list[dragIdx]]; return true; }
        for (const b of list) {
             if (b.children && swap(b.children)) return true;
             if (b.elseChildren && swap(b.elseChildren)) return true;
             if (b.elifSections) { for(let s of b.elifSections) { if(swap(s.children)) return true; } }
             if (b.exceptChildren && swap(b.exceptChildren)) return true;
        }
        return false;
    }
    swap(blocks); render();
}

function createBlock(type) {
    const id = nextId++;
    const base = { id, type };
    switch(type) {
        case 'print': return { ...base, value: 'Hello', printType: 'text' };
        case 'variable': return { ...base, name: 'x', value: '0', valueType: 'code' };
        case 'f_string': return { ...base, varName: 'msg', template: 'Value is {x}' };
        case 'math': return { ...base, varName: 'res', left: '10', operator: '+', right: '5' };
        case 'random': return { ...base, varName: 'rand', min: '1', max: '100' };
        case 'compare': return { ...base, varName: 'check', left: 'x', operator: '==', right: '10', leftType: 'code', rightType: 'code' };
        case 'logic_op': return { ...base, varName: 'res', left: 'True', operator: 'and', right: 'False' };
        case 'input': return { ...base, varName: 'user_in', prompt: 'Name?', inputType: 'str' };
        case 'list_create': return { ...base, name: 'my_list', items: '1, 2, 3' };
        case 'list_append': return { ...base, name: 'my_list', value: 'new_item', valueType: 'text' };
        case 'list_remove': return { ...base, name: 'my_list', value: 'item', valueType: 'text' };
        case 'list_get': return { ...base, varName: 'item', listName: 'my_list', index: '0' };
        case 'dict_create': return { ...base, name: 'my_data', key: 'name', val: 'John', valType: 'text' };
        case 'dict_get': return { ...base, varName: 'val', dictName: 'my_data', key: 'name' };
        case 'str_len': return { ...base, varName: 'length', text: 'text_var' };
        case 'str_case': return { ...base, varName: 'new_txt', text: 'text_var', caseType: 'upper' };
        case 'loop': return { ...base, count: '5', iterVar: 'i', children: [] };
        case 'while': return { ...base, condition: 'x < 10', children: [] };
        case 'if': return { ...base, condition: 'x > 5', children: [], elseChildren: [], elifSections: [] };
        case 'try_except': return { ...base, children: [], exceptChildren: [] };
        case 'import_lib': return { ...base, libName: 'math' };
        case 'pip_install': return { ...base, pkg: 'faker' };
        case 'function_def': return { ...base, funcName: 'my_func', children: [], params: [] };
        case 'return': return { ...base, value: '0', returnType: 'code' };
        case 'class_def': return { ...base, className: 'MyClass', children: [] };
        default: return null;
    }
}

function addBlock(type, parentId = null, targetList = 'children', sectionId = null, e = null) {
    if(e) e.stopPropagation();
    const newBlock = createBlock(type);
    if (!newBlock) return;

    if (parentId === null) {
        blocks.push(newBlock);
    } else {
        const parent = findBlock(blocks, parentId);
        if (parent) {
            if (targetList === 'elifChildren' && sectionId !== null) {
                const section = parent.elifSections.find(s => s.id === sectionId);
                if(section) section.children.push(newBlock);
            } else {
                if (!parent[targetList]) parent[targetList] = [];
                parent[targetList].push(newBlock);
            }
        }
    }
    render();
}

function addElifSection(blockId) {
    const block = findBlock(blocks, blockId);
    if(block) {
        block.elifSections.push({ id: Date.now(), condition: 'x < 0', children: [] });
        render();
    }
}

function removeElifSection(blockId, sectionId) {
    const block = findBlock(blocks, blockId);
    if(block) {
        block.elifSections = block.elifSections.filter(s => s.id !== sectionId);
        render();
    }
}

function updateElifCondition(blockId, sectionId, val) {
    const block = findBlock(blocks, blockId);
    if(block) {
        const section = block.elifSections.find(s => s.id === sectionId);
        if(section) { section.condition = val; renderCode(); }
    }
}

function updateBlock(id, field, value) {
    const block = findBlock(blocks, id);
    if (block) { block[field] = value; renderCode(); }
}

function addParam(id) {
    const block = findBlock(blocks, id);
    if(block) { block.params.push('arg' + (block.params.length + 1)); render(); }
}

function removeParam(id, index) {
    const block = findBlock(blocks, id);
    if(block) { block.params.splice(index, 1); render(); }
}

function updateParam(id, index, val) {
    const block = findBlock(blocks, id);
    if(block) { block.params[index] = val; renderCode(); }
}

function deleteBlock(id) {
    function remove(list, id) {
        const idx = list.findIndex(b => b.id === id);
        if (idx !== -1) { list.splice(idx, 1); return true; }
        for (const b of list) {
            if (b.children && remove(b.children, id)) return true;
            if (b.elseChildren && remove(b.elseChildren, id)) return true;
            if (b.elifSections) { for(let s of b.elifSections) { if(remove(s.children, id)) return true; } }
            if (b.exceptChildren && remove(b.exceptChildren, id)) return true;
        }
        return false;
    }
    remove(blocks, id);
    render();
}

function findBlock(list, id) {
    for (const block of list) {
        if (block.id === id) return block;
        if (block.children) { const f = findBlock(block.children, id); if (f) return f; }
        if (block.elseChildren) { const f = findBlock(block.elseChildren, id); if (f) return f; }
        if (block.elifSections) { for(let s of block.elifSections) { const f = findBlock(s.children, id); if(f) return f; } }
        if (block.exceptChildren) { const f = findBlock(block.exceptChildren, id); if (f) return f; }
    }
    return null;
}

function renderTypeInput(id, field, typeField, val, type) {
    const opt1 = isAdvanced ? '" "' : 'Text';
    const opt2 = isAdvanced ? '&lt;/&gt;' : 'Num/Var';
    return `
        <select class="block-select" onchange="updateBlock(${id}, '${typeField}', this.value)">
            <option value="text" ${type === 'text' ? 'selected' : ''}>${opt1}</option>
            <option value="code" ${type === 'code' ? 'selected' : ''}>${opt2}</option>
        </select>
        <input type="text" class="block-input w-full" value="${val}" oninput="updateBlock(${id}, '${field}', this.value)">
    `;
}

function render() {
    const ws = document.getElementById('workspace');
    const empty = document.getElementById('empty-state');
    ws.innerHTML = '';
    if (blocks.length === 0) empty.style.display = 'flex';
    else {
        empty.style.display = 'none';
        blocks.forEach(b => ws.appendChild(renderBlockHTML(b)));
    }
    renderCode();
}

function renderBlockHTML(block) {
    const div = document.createElement('div');
    div.id = `block-${block.id}`;
    div.setAttribute('draggable', 'true');
    div.ondragstart = (e) => handleDragStart(e, block.id);
    div.ondragover = (e) => handleDragOver(e, block.id);
    div.ondragleave = (e) => handleDragLeave(e, block.id);
    div.ondrop = (e) => handleDrop(e, block.id);

    const [border, bg, text] = blockStyles[block.type] || ['border-gray-400', 'bg-white', 'text-gray-700'];
    div.className = `block-anim relative group rounded shadow-sm border-l-4 mb-2 ${border} ${bg} text-xs draggable-block transition-all`;

    let label = labels[block.type] ? (isAdvanced ? labels[block.type].adv : labels[block.type].basic) : block.type;
    const iC = 'block-input';
    const sC = 'block-select';

    let inner = `
        <div class="p-2 flex items-center gap-2 select-none">
            <div class="drag-handle mr-1" draggable="true" ondragstart="handleDragStart(event, ${block.id})" title="Drag to move">
                <div class="grip-row"><div class="grip-dot"></div><div class="grip-dot"></div></div>
                <div class="grip-row"><div class="grip-dot"></div><div class="grip-dot"></div></div>
                <div class="grip-row"><div class="grip-dot"></div><div class="grip-dot"></div></div>
            </div>
            <span class="font-bold uppercase tracking-wider opacity-80 ${text} mr-1 cursor-default">${label}</span>
            <div class="flex-1 flex items-center flex-wrap gap-2">
    `;

    if (block.type === 'print') inner += renderTypeInput(block.id, 'value', 'printType', block.value, block.printType);
    else if (block.type === 'variable') { inner += `<input class="${iC} w-16" value="${block.name}" oninput="updateBlock(${block.id}, 'name', this.value)"><span class="opacity-50">${isAdvanced ? '=' : 'to'}</span>`; inner += renderTypeInput(block.id, 'value', 'valueType', block.value, block.valueType); }
    else if (block.type === 'math') {
        const ops = isAdvanced ? [{v:'+',t:'+'}, {v:'-',t:'-'}, {v:'*',t:'*'}, {v:'/',t:'/'}, {v:'**',t:'**'}, {v:'%',t:'%'}, {v:'//',t:'//'}] : [{v:'+',t:'+'}, {v:'-',t:'-'}, {v:'*',t:'x'}, {v:'/',t:'÷'}];
        let opOptions = ops.map(o => `<option value="${o.v}" ${block.operator===o.v?'selected':''}>${o.t}</option>`).join('');
        inner += `<input class="${iC} w-12" value="${block.varName}" oninput="updateBlock(${block.id}, 'varName', this.value)"><span class="opacity-50">${isAdvanced ? '=' : 'to'}</span><input class="${iC} w-12" value="${block.left}" oninput="updateBlock(${block.id}, 'left', this.value)"><select class="${sC}" onchange="updateBlock(${block.id}, 'operator', this.value)">${opOptions}</select><input class="${iC} w-12" value="${block.right}" oninput="updateBlock(${block.id}, 'right', this.value)">`;
    }
    else if (block.type === 'compare') {
        const ops = isAdvanced ? [{v:'==',t:'=='}, {v:'!=',t:'!='}, {v:'>',t:'>'}, {v:'<',t:'<'}, {v:'>=',t:'>='}, {v:'<=',t:'<='}] : [{v:'==',t:'Is Equal'}, {v:'!=',t:'Not Equal'}, {v:'>',t:'Greater'}, {v:'<',t:'Less'}];
        let opOptions = ops.map(o => `<option value="${o.v}" ${block.operator===o.v?'selected':''}>${o.t}</option>`).join('');
        inner += `<input class="${iC} w-12" value="${block.varName}" oninput="updateBlock(${block.id}, 'varName', this.value)"><span class="opacity-50">${isAdvanced ? '=' : 'to'}</span>`; inner += renderTypeInput(block.id, 'left', 'leftType', block.left, block.leftType); inner += `<select class="${sC}" onchange="updateBlock(${block.id}, 'operator', this.value)">${opOptions}</select>`; inner += renderTypeInput(block.id, 'right', 'rightType', block.right, block.rightType);
    }
    else if (block.type === 'input') {
        const typeOpts = isAdvanced ? [{v:'str', t:'str'}, {v:'int', t:'int'}, {v:'float', t:'float'}] : [{v:'str', t:'Text'}, {v:'int', t:'Number'}, {v:'float', t:'Decimal'}];
        const typeSelect = `<select class="${sC} w-16" onchange="updateBlock(${block.id}, 'inputType', this.value)">${typeOpts.map(o => `<option value="${o.v}" ${block.inputType===o.v?'selected':''}>${o.t}</option>`).join('')}</select>`;
        const arrow = isAdvanced ? '->' : 'save to'; const askText = isAdvanced ? '' : 'Ask';
        inner += `<span class="opacity-50">${askText}</span><input class="${iC} w-20" value="${block.prompt}" oninput="updateBlock(${block.id}, 'prompt', this.value)"><span class="opacity-50">${arrow}</span><input class="${iC} w-16" value="${block.varName}" oninput="updateBlock(${block.id}, 'varName', this.value)"><span class="opacity-50">as</span>${typeSelect}`;
    }
    else if (block.type === 'if' || block.type === 'while') {
        inner += `<input class="${iC} w-full" value="${block.condition}" placeholder="x > 5" oninput="updateBlock(${block.id}, 'condition', this.value)">`;
    }

    else if (block.type === 'f_string') inner += `<input class="${iC} w-12" value="${block.varName}" oninput="updateBlock(${block.id}, 'varName', this.value)"><span class="opacity-50">${isAdvanced ? '= f"' : 'to "'}</span><input class="${iC} w-32" value="${block.template}" oninput="updateBlock(${block.id}, 'template', this.value)"><span class="opacity-50">"</span>`;
    else if (block.type === 'loop') inner += `<span class="opacity-50">x</span> <input type="number" class="${iC} w-12" value="${block.count}" oninput="updateBlock(${block.id}, 'count', this.value)">`;
    else if (block.type === 'import_lib') inner += `<input class="${iC} w-24" value="${block.libName}" oninput="updateBlock(${block.id}, 'libName', this.value)">`;
    else if (block.type === 'pip_install') inner += `<input class="${iC} w-32" value="${block.pkg}" placeholder="package" oninput="updateBlock(${block.id}, 'pkg', this.value)">`;
    else if (block.type === 'function_def') { inner += `<input class="${iC} w-24" value="${block.funcName}" oninput="updateBlock(${block.id}, 'funcName', this.value)"><span class="opacity-50">(</span>`; block.params.forEach((p, idx) => { inner += `<div class="flex items-center"><input class="param-input" value="${p}" oninput="updateParam(${block.id}, ${idx}, this.value)"><span onclick="removeParam(${block.id}, ${idx})" class="text-red-400 hover:text-red-600 cursor-pointer ml-1 text-[9px] font-bold">✕</span></div>`; }); inner += `<button onclick="addParam(${block.id})" class="sub-add-btn text-blue-500 bg-blue-100 px-1 rounded text-[10px] font-bold border border-blue-200">+</button><span class="opacity-50">)</span>`; }
    else if (block.type === 'class_def') inner += `<input class="${iC} w-24" value="${block.className}" oninput="updateBlock(${block.id}, 'className', this.value)">`;
    else if (block.type === 'return') inner += renderTypeInput(block.id, 'value', 'returnType', block.value, block.returnType);
    else if (block.type === 'random') inner += `<input class="${iC} w-12" value="${block.varName}" oninput="updateBlock(${block.id}, 'varName', this.value)"><span class="opacity-50">${isAdvanced ? '= Rand(' : 'to Rand('}</span><input class="${iC} w-12" value="${block.min}" oninput="updateBlock(${block.id}, 'min', this.value)"><span class="opacity-50">,</span><input class="${iC} w-12" value="${block.max}" oninput="updateBlock(${block.id}, 'max', this.value)"><span class="opacity-50">)</span>`;
    else if (block.type === 'list_create') inner += `<input class="${iC} w-16" value="${block.name}" oninput="updateBlock(${block.id}, 'name', this.value)"><span class="opacity-50">${isAdvanced ? '= [' : 'to ['}</span><input class="${iC} w-32" value="${block.items}" oninput="updateBlock(${block.id}, 'items', this.value)"><span class="opacity-50">]</span>`;
    else if (block.type === 'list_append') { inner += `<input class="${iC} w-16" value="${block.name}" oninput="updateBlock(${block.id}, 'name', this.value)"><span class="opacity-50">add</span>`; inner += renderTypeInput(block.id, 'value', 'valueType', block.value, block.valueType); }
    else if (block.type === 'list_remove') { inner += `<input class="${iC} w-16" value="${block.name}" oninput="updateBlock(${block.id}, 'name', this.value)"><span class="opacity-50">remove</span>`; inner += renderTypeInput(block.id, 'value', 'valueType', block.value, block.valueType); }
    else if (block.type === 'list_get') inner += `<input class="${iC} w-12" value="${block.varName}" oninput="updateBlock(${block.id}, 'varName', this.value)"><span class="opacity-50">${isAdvanced ? '=' : 'to'}</span><input class="${iC} w-16" value="${block.listName}" oninput="updateBlock(${block.id}, 'listName', this.value)"><span class="opacity-50">at</span><input class="${iC} w-10" value="${block.index}" oninput="updateBlock(${block.id}, 'index', this.value)">`;
    else if (block.type === 'dict_create') { inner += `<input class="${iC} w-16" value="${block.name}" oninput="updateBlock(${block.id}, 'name', this.value)"><span class="opacity-50">${isAdvanced ? '= {' : 'to {'}</span><input class="${iC} w-14" value="${block.key}" oninput="updateBlock(${block.id}, 'key', this.value)"><span class="opacity-50">:</span>`; inner += renderTypeInput(block.id, 'val', 'valType', block.val, block.valType); inner += `<span class="opacity-50">}</span>`; }
    else if (block.type === 'dict_get') inner += `<input class="${iC} w-12" value="${block.varName}" oninput="updateBlock(${block.id}, 'varName', this.value)"><span class="opacity-50">${isAdvanced ? '=' : 'to'}</span><input class="${iC} w-16" value="${block.dictName}" oninput="updateBlock(${block.id}, 'dictName', this.value)"><span class="opacity-50">key</span><input class="${iC} w-14" value="${block.key}" oninput="updateBlock(${block.id}, 'key', this.value)">`;
    else if (block.type === 'str_len') inner += `<input class="${iC} w-12" value="${block.varName}" oninput="updateBlock(${block.id}, 'varName', this.value)"><span class="opacity-50">${isAdvanced ? '= len(' : 'to len('}</span><input class="${iC} w-24" value="${block.text}" oninput="updateBlock(${block.id}, 'text', this.value)"><span class="opacity-50">)</span>`;
    else if (block.type === 'str_case') { inner += `<input class="${iC} w-12" value="${block.varName}" oninput="updateBlock(${block.id}, 'varName', this.value)"><span class="opacity-50">${isAdvanced ? '=' : 'to'}</span><input class="${iC} w-24" value="${block.text}" oninput="updateBlock(${block.id}, 'text', this.value)"><select class="${sC}" onchange="updateBlock(${block.id}, 'caseType', this.value)"><option value="upper" ${block.caseType==='upper'?'selected':''}>UPPER</option><option value="lower" ${block.caseType==='lower'?'selected':''}>lower</option></select>`; }
    else if (block.type === 'logic_op') { inner += `<input class="${iC} w-12" value="${block.varName}" oninput="updateBlock(${block.id}, 'varName', this.value)"><span class="opacity-50">${isAdvanced ? '=' : 'is'}</span><input class="${iC} w-12" value="${block.left}" oninput="updateBlock(${block.id}, 'left', this.value)"><select class="${sC}" onchange="updateBlock(${block.id}, 'operator', this.value)"><option value="and" ${block.operator==='and'?'selected':''}>AND</option><option value="or" ${block.operator==='or'?'selected':''}>OR</option></select><input class="${iC} w-12" value="${block.right}" oninput="updateBlock(${block.id}, 'right', this.value)">`; }

    inner += `</div><button onclick="deleteBlock(${block.id})" class="ml-2 text-gray-300 hover:text-red-500 opacity-0 group-hover:opacity-100 transition">✕</button></div>`;

    if (block.children) {
        inner += `<div class="pl-4 pr-2 pb-1 border-l-2 border-dashed border-black/10 ml-2"><div id="child-${block.id}-c" class="min-h-[20px]"></div></div>`;
        inner += `<div class="pl-6 pb-2 flex gap-1 opacity-0 group-hover:opacity-100 transition">
            <button onclick="addBlock('print',${block.id}, 'children', null, event)" class="sub-add-btn bg-blue-200 text-[9px] px-2 py-0.5 rounded">+Say</button>
            <button onclick="addBlock('if',${block.id}, 'children', null, event)" class="sub-add-btn bg-green-200 text-[9px] px-2 py-0.5 rounded">+If</button>
            <button onclick="addBlock('variable',${block.id}, 'children', null, event)" class="sub-add-btn bg-orange-200 text-[9px] px-2 py-0.5 rounded">+Var</button>
        </div>`;
    }

    if (block.elifSections && block.elifSections.length > 0) {
         block.elifSections.forEach(section => {
             inner += `<div class="flex items-center px-2 py-1 bg-gray-50 border-t border-dashed border-gray-200">
                <span class="text-[10px] font-bold text-gray-500 uppercase mr-2">${isAdvanced ? 'ELIF' : 'ELSE IF'}</span>
                <input class="block-input h-5 w-32 text-xs" value="${section.condition}" oninput="updateElifCondition(${block.id}, ${section.id}, this.value)">
                <button onclick="removeElifSection(${block.id}, ${section.id})" class="text-red-400 hover:text-red-600 ml-auto text-[9px]">✕</button>
             </div>
             <div class="pl-4 pr-2 pb-1 border-l-2 border-dashed border-black/10 ml-2"><div id="child-${block.id}-elif-${section.id}" class="min-h-[20px]"></div></div>
             <div class="pl-6 pb-2 flex gap-1 opacity-0 group-hover:opacity-100 transition">
                <button onclick="addBlock('print',${block.id}, 'elifChildren', ${section.id}, event)" class="sub-add-btn bg-gray-200 text-[9px] px-2 py-0.5 rounded">+Say</button>
                <button onclick="addBlock('variable',${block.id}, 'elifChildren', ${section.id}, event)" class="sub-add-btn bg-gray-200 text-[9px] px-2 py-0.5 rounded">+Var</button>
             </div>`;
         });
    }

    if (block.elseChildren) {
        inner += `<div class="flex items-center px-2 py-1 bg-gray-50 border-t border-dashed border-gray-200 justify-between">
                    <span class="text-[10px] font-bold text-gray-400 uppercase">ELSE</span>
                    ${block.type === 'if' ? `<button onclick="addElifSection(${block.id})" class="text-[9px] text-indigo-500 hover:text-indigo-700 font-bold">+ ${isAdvanced?'Elif':'Else If'}</button>` : ''}
                  </div>
                  <div class="pl-4 pr-2 pb-1 border-l-2 border-dashed border-black/10 ml-2"><div id="child-${block.id}-e" class="min-h-[20px]"></div></div>
                  <div class="pl-6 pb-2 flex gap-1 opacity-0 group-hover:opacity-100 transition">
                     <button onclick="addBlock('print',${block.id}, 'elseChildren', null, event)" class="sub-add-btn bg-gray-200 text-[9px] px-2 py-0.5 rounded border border-gray-300">+Say</button>
                     <button onclick="addBlock('if',${block.id}, 'elseChildren', null, event)" class="sub-add-btn bg-gray-200 text-[9px] px-2 py-0.5 rounded border border-gray-300">+If</button>
                  </div>`;
    }

    if (block.exceptChildren) {
        inner += `<div class="px-2 py-1 text-[10px] font-bold text-rose-400 bg-rose-50 border-t border-dashed border-rose-200">ON ERROR (EXCEPT)</div><div class="pl-4 pr-2 pb-1 border-l-2 border-dashed border-rose-200 ml-2"><div id="child-${block.id}-ex" class="min-h-[20px]"></div></div>
        <div class="pl-6 pb-2 flex gap-1 opacity-0 group-hover:opacity-100 transition">
             <button onclick="addBlock('print',${block.id}, 'exceptChildren', null, event)" class="sub-add-btn bg-rose-100 text-rose-800 text-[9px] px-2 py-0.5 rounded">+Say</button>
        </div>`;
    }

    div.innerHTML = inner;
    setTimeout(() => {
        if (block.children) block.children.forEach(c => document.getElementById(`child-${block.id}-c`).appendChild(renderBlockHTML(c)));
        if (block.elseChildren) block.elseChildren.forEach(c => document.getElementById(`child-${block.id}-e`).appendChild(renderBlockHTML(c)));
        if (block.elifSections) block.elifSections.forEach(s => s.children.forEach(c => document.getElementById(`child-${block.id}-elif-${s.id}`).appendChild(renderBlockHTML(c))));
        if (block.exceptChildren) block.exceptChildren.forEach(c => document.getElementById(`child-${block.id}-ex`).appendChild(renderBlockHTML(c)));
    }, 0);
    return div;
}

function copyCode() { navigator.clipboard.writeText(document.getElementById('python-code').innerText); const btn = document.getElementById('copy-btn'); btn.innerText = '✓'; btn.classList.add('border-gray-400', 'bg-[#444]'); setTimeout(() => { btn.innerText = "Copy"; btn.classList.remove('border-gray-400', 'bg-[#444]'); }, 1500); }
function downloadCode() { const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([document.getElementById('python-code').innerText], {type: "text/plain"})); a.download = "main.py"; document.body.appendChild(a); a.click(); document.body.removeChild(a); }

function renderCode() {
    const codeEl = document.getElementById('python-code');
    const numEl = document.getElementById('line-numbers');
    let imports = new Set();
    function scan(list) {
        list.forEach(b => {
            if(b.type === 'sleep') imports.add('import time');
            if(b.type === 'random') imports.add('import random');
            if(b.type === 'math' && (b.left.includes('math') || b.right.includes('math'))) imports.add('import math');
            if(b.type === 'import_lib') imports.add(`import ${b.libName}`);
            if(b.children) scan(b.children);
            if(b.elseChildren) scan(b.elseChildren);
            if(b.elifSections) b.elifSections.forEach(s => scan(s.children));
            if(b.exceptChildren) scan(b.exceptChildren);
        });
    }
    scan(blocks);

    let html = '';
    imports.forEach(i => html += `<span class="syn-keyword">${i}</span>\n`);
    if(imports.size > 0) html += '\n';

    html += genHTML(blocks, 0);
    codeEl.innerHTML = html || '<span class="syn-comment"># Ready to build...</span>';
    numEl.innerHTML = Array(codeEl.innerText.split('\n').length).fill(0).map((_,i)=>i+1).join('<br>');
}

function genHTML(list, ind) {
    let out = '';
    const sp = '&nbsp;&nbsp;&nbsp;&nbsp;'.repeat(ind);
    list.forEach(b => {
        if(b.type === 'print') out += `${sp}<span class="syn-func">print</span>(${fmt(b.value, b.printType)})\n`;
        else if(b.type === 'variable') out += `${sp}${b.name} = <span class="syn-num">${fmt(b.value, b.valueType)}</span>\n`;
        else if(b.type === 'f_string') out += `${sp}${b.varName} = f<span class="syn-string">"${b.template}"</span>\n`;
        else if(b.type === 'math') out += `${sp}${b.varName} = ${b.left} ${b.operator} ${b.right}\n`;
        else if(b.type === 'random') out += `${sp}${b.varName} = <span class="syn-plain">random</span>.<span class="syn-func">randint</span>(${b.min}, ${b.max})\n`;
        else if(b.type === 'input') {
            let rhs = `<span class="syn-func">input</span>(<span class="syn-string">"${b.prompt}"</span>)`;
            if (b.inputType === 'int') rhs = `<span class="syn-func">int</span>(${rhs})`;
            if (b.inputType === 'float') rhs = `<span class="syn-func">float</span>(${rhs})`;
            out += `${sp}${b.varName} = ${rhs}\n`;
        }
        else if(b.type === 'if') {
            out += `${sp}<span class="syn-keyword">if</span> ${b.condition}:\n` + (genHTML(b.children, ind+1) || `${sp}&nbsp;&nbsp;&nbsp;&nbsp;<span class="syn-keyword">pass</span>\n`);
            if(b.elifSections) {
                b.elifSections.forEach(s => {
                    out += `${sp}<span class="syn-keyword">elif</span> ${s.condition}:\n` + (genHTML(s.children, ind+1) || `${sp}&nbsp;&nbsp;&nbsp;&nbsp;<span class="syn-keyword">pass</span>\n`);
                });
            }
            if(b.elseChildren && b.elseChildren.length) {
                out += `${sp}<span class="syn-keyword">else</span>:\n` + genHTML(b.elseChildren, ind+1);
            }
        }

        else if(b.type === 'loop') out += `${sp}<span class="syn-keyword">for</span> ${b.iterVar} <span class="syn-keyword">in</span> <span class="syn-func">range</span>(${b.count}):\n` + (genHTML(b.children, ind+1) || `${sp}&nbsp;&nbsp;&nbsp;&nbsp;<span class="syn-keyword">pass</span>\n`);
        else if(b.type === 'while') out += `${sp}<span class="syn-keyword">while</span> ${b.condition}:\n` + (genHTML(b.children, ind+1) || `${sp}&nbsp;&nbsp;&nbsp;&nbsp;<span class="syn-keyword">pass</span>\n`);
        else if(b.type === 'try_except') {
            out += `${sp}<span class="syn-keyword">try</span>:\n` + (genHTML(b.children, ind+1) || `${sp}&nbsp;&nbsp;&nbsp;&nbsp;<span class="syn-keyword">pass</span>\n`);
            out += `${sp}<span class="syn-keyword">except</span> Exception <span class="syn-keyword">as</span> e:\n` + (genHTML(b.exceptChildren, ind+1) || `${sp}&nbsp;&nbsp;&nbsp;&nbsp;<span class="syn-func">print</span>(e)\n`);
        }
        else if(b.type === 'function_def') {
            const pStr = b.params.join(', ');
            out += `\n${sp}<span class="syn-keyword">def</span> <span class="syn-func">${b.funcName}</span>(${pStr}):\n` + (genHTML(b.children, ind+1) || `${sp}&nbsp;&nbsp;&nbsp;&nbsp;<span class="syn-keyword">pass</span>\n`);
        }
        else if(b.type === 'list_create') out += `${sp}${b.name} = [${b.items}]\n`;
        else if(b.type === 'list_append') out += `${sp}${b.name}.<span class="syn-func">append</span>(${fmt(b.value, b.valueType)})\n`;
        else if(b.type === 'list_remove') out += `${sp}${b.name}.<span class="syn-func">remove</span>(${fmt(b.value, b.valueType)})\n`;
        else if(b.type === 'list_get') out += `${sp}${b.varName} = ${b.listName}[${b.index}]\n`;
        else if(b.type === 'dict_create') out += `${sp}${b.name} = {<span class="syn-string">"${b.key}"</span>: ${fmt(b.val, b.valType)}}\n`;
        else if(b.type === 'dict_get') out += `${sp}${b.varName} = ${b.dictName}[<span class="syn-string">"${b.key}"</span>]\n`;
        else if(b.type === 'str_len') out += `${sp}${b.varName} = <span class="syn-func">len</span>(${b.text})\n`;
        else if(b.type === 'str_case') out += `${sp}${b.varName} = ${b.text}.<span class="syn-func">${b.caseType}</span>()\n`;
        else if(b.type === 'return') out += `${sp}<span class="syn-keyword">return</span> ${fmt(b.value, b.returnType)}\n`;
        else if(b.type === 'compare') out += `${sp}${b.varName} = ${fmt(b.left, b.leftType)} ${b.operator} ${fmt(b.right, b.rightType)}\n`;
        else if(b.type === 'logic_op') out += `${sp}${b.varName} = ${b.left} <span class="syn-keyword">${b.operator}</span> ${b.right}\n`;
        else if(b.type === 'class_def') out += `\n${sp}<span class="syn-keyword">class</span> <span class="syn-func">${b.className}</span>:\n` + (genHTML(b.children, ind+1) || `${sp}&nbsp;&nbsp;&nbsp;&nbsp;<span class="syn-keyword">pass</span>\n`);
        else if(b.type === 'sleep') out += `${sp}<span class="syn-plain">time</span>.<span class="syn-func">sleep</span>(<span class="syn-num">${b.seconds}</span>)\n`;
        else if(b.type === 'import_lib') out += `${sp}<span class="syn-keyword">import</span> ${b.libName}\n`;
        else if(b.type === 'pip_install') out += `${sp}<span class="syn-keyword">await</span> <span class="syn-plain">micropip</span>.<span class="syn-func">install</span>(<span class="syn-string">"${b.pkg}"</span>)\n`;
    });
    return out;
}

function fmt(val, type) { return type === 'text' ? `"${val}"` : val; }

updateToolboxText();
render();
