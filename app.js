/* ════════════════════════════════════
   SISTEMA NINJA BRUNO — app.js
   Core: navigation, particles, toast
   ════════════════════════════════════ */

// ── PDF.js worker ──
if (typeof pdfjsLib !== 'undefined') {
  pdfjsLib.GlobalWorkerOptions.workerSrc =
    'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';
}

// ── Particles ──
(function spawnParticles() {
  const container = document.getElementById('particles');
  if (!container) return;
  const colors = ['#00d9ff', '#ff006e', '#39ff14', '#9d4edd', '#ff9800'];
  for (let i = 0; i < 40; i++) {
    const p = document.createElement('div');
    p.className = 'particle';
    p.style.cssText = `
      left: ${Math.random() * 100}%;
      background: ${colors[Math.floor(Math.random() * colors.length)]};
      width: ${Math.random() * 3 + 1}px;
      height: ${Math.random() * 3 + 1}px;
      animation-duration: ${Math.random() * 15 + 10}s;
      animation-delay: ${Math.random() * 10}s;
    `;
    container.appendChild(p);
  }
})();

// ── Toast ──
function toast(msg, type = 'info', duration = 3500) {
  const el = document.getElementById('toast');
  el.textContent = msg;
  el.className = `toast show ${type}`;
  clearTimeout(el._timer);
  el._timer = setTimeout(() => el.classList.remove('show'), duration);
}

// ── Navigation ──
function openModule(name) {
  document.getElementById('home').style.display = 'none';
  document.getElementById('modules').innerHTML = '';

  const mod = document.createElement('div');
  mod.className = 'module active';
  mod.id = `mod-${name}`;
  document.getElementById('modules').appendChild(mod);

  // Call builder
  const builders = {
    extrator:  buildExtrator,
    imagens:   buildImagens,
    unir:      buildUnir,
    dividir:   buildDividir,
    intercalar:buildIntercalar,
    excluir:   buildExcluir,
    renomear:  buildRenomear,
    romaneios: buildRomaneios,
    proteger:  buildProteger,
    otimizar:  buildOtimizar,
    transcrever: buildTranscrever,
    carimbos:  buildCarimbos,
  };

  if (builders[name]) builders[name](mod);
  else mod.innerHTML = '<p style="color:var(--text2); padding:40px;">Módulo em construção...</p>';
}

function goHome() {
  document.getElementById('home').style.display = 'block';
  document.getElementById('modules').innerHTML = '';
}

// ── Helpers ──
function makeHeader(parent, icon, title) {
  const h = document.createElement('div');
  h.className = 'mod-header';
  h.innerHTML = `
    <h2>${icon} ${title}</h2>
    <button class="btn-back" onclick="goHome()">⬅ Menu Principal</button>
  `;
  parent.appendChild(h);
}

function makeCard(parent, icon, title) {
  const w = document.createElement('div');
  w.className = 'm-card';
  const hd = document.createElement('div');
  hd.className = 'm-card-header';
  hd.innerHTML = `<span class="icon">${icon}</span><h3>${title}</h3>`;
  const body = document.createElement('div');
  body.className = 'm-card-body';
  w.appendChild(hd);
  w.appendChild(body);
  parent.appendChild(w);
  return body;
}

function matchesAcceptedFile(file, accept) {
  if (!accept) return true;
  const rules = accept.split(',').map(rule => rule.trim()).filter(Boolean);
  if (!rules.length) return true;

  const fileName = (file.name || '').toLowerCase();
  const fileType = (file.type || '').toLowerCase();

  return rules.some(rule => {
    const value = rule.toLowerCase();
    if (value.startsWith('.')) return fileName.endsWith(value);
    if (value.endsWith('/*')) return fileType.startsWith(value.slice(0, -1));
    return fileType === value;
  });
}

function makeDropZone(parent, accept, multiple, onFiles) {
  const dz = document.createElement('div');
  dz.className = 'drop-zone';
  dz.innerHTML = `
    <div class="drop-icon">📂</div>
    <p class="drop-text">Arraste arquivos aqui ou <strong>clique para selecionar</strong></p>
    <input type="file" accept="${accept}" ${multiple ? 'multiple' : ''} />
  `;
  parent.appendChild(dz);

  const input = dz.querySelector('input');
  input.addEventListener('change', () => onFiles(Array.from(input.files)));
  dz.addEventListener('dragover', e => { e.preventDefault(); dz.classList.add('dragover'); });
  dz.addEventListener('dragleave', () => dz.classList.remove('dragover'));
  dz.addEventListener('drop', e => {
    e.preventDefault();
    dz.classList.remove('dragover');
    const files = Array.from(e.dataTransfer.files).filter(file => matchesAcceptedFile(file, accept));
    if (files.length) onFiles(files);
  });
  return dz;
}

function makeFileList(parent) {
  const ul = document.createElement('ul');
  ul.className = 'file-list';
  parent.appendChild(ul);
  return ul;
}

function addFileItem(ul, file, onRemove) {
  const li = document.createElement('li');
  li.className = 'file-item';
  const size = file.size > 1024*1024
    ? `${(file.size/1024/1024).toFixed(1)} MB`
    : `${(file.size/1024).toFixed(0)} KB`;
  li.innerHTML = `
    <span>📄</span>
    <span class="file-name">${file.name}</span>
    <span class="file-size">${size}</span>
    <button class="file-rm" title="Remover">✕</button>
  `;
  li.querySelector('.file-rm').onclick = () => { li.remove(); onRemove && onRemove(); };
  ul.appendChild(li);
  return li;
}

function makeLog(parent) {
  const box = document.createElement('div');
  box.className = 'log-box';
  parent.appendChild(box);
  return {
    el: box,
    add(msg, type = 'ok') {
      const ts = new Date().toLocaleTimeString('pt-BR');
      const span = document.createElement('span');
      span.className = `log-line ${type}`;
      span.textContent = `[${ts}] ${msg}`;
      box.appendChild(span);
      box.scrollTop = box.scrollHeight;
    },
    clear() { box.innerHTML = ''; }
  };
}

function makeProgress(parent) {
  const wrap = document.createElement('div');
  wrap.className = 'progress-bar-wrap';
  const bar = document.createElement('div');
  bar.className = 'progress-bar';
  wrap.appendChild(bar);
  parent.appendChild(wrap);
  return {
    set(pct) { bar.style.width = Math.min(100, pct) + '%'; },
    reset()  { bar.style.width = '0%'; }
  };
}

function formGroup(parent, labelText, inputHtml, id) {
  const g = document.createElement('div');
  g.className = 'form-group';
  g.innerHTML = `<label for="${id || ''}">${labelText}</label>${inputHtml}`;
  parent.appendChild(g);
  return g.querySelector('input,select,textarea');
}

function downloadBlob(blob, filename) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 3000);
}

async function copyTextToClipboard(text) {
  if (navigator.clipboard && window.isSecureContext) {
    await navigator.clipboard.writeText(text);
    return;
  }

  const area = document.createElement('textarea');
  area.value = text;
  area.setAttribute('readonly', '');
  area.style.position = 'fixed';
  area.style.opacity = '0';
  area.style.pointerEvents = 'none';
  document.body.appendChild(area);
  area.focus();
  area.select();

  const copied = document.execCommand('copy');
  document.body.removeChild(area);
  if (!copied) throw new Error('Não foi possível copiar o texto');
}

function fmtSize(bytes) {
  if (bytes > 1024*1024) return `${(bytes/1024/1024).toFixed(1)} MB`;
  return `${(bytes/1024).toFixed(0)} KB`;
}

// ── Prevent default form submission ──
document.addEventListener('submit', e => e.preventDefault());
