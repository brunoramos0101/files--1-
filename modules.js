/* ════════════════════════════════════
   SISTEMA NINJA BRUNO — modules.js
  All 12 module UI builders
   ════════════════════════════════════ */

/* ══════════════════════════════
   1. EXTRAIR & RENOMEAR
══════════════════════════════ */
function buildExtrator(parent) {
  makeHeader(parent, '📄', 'EXTRAIR & RENOMEAR PDF');

  let srcFile = null;
  let pageCount = 0;

  // File selection
  const cardFiles = makeCard(parent, '📁', 'Arquivo de Origem');
  makeDropZone(cardFiles, '.pdf', false, files => {
    srcFile = files[0];
    log.add(`✓ Arquivo: ${srcFile.name} (${fmtSize(srcFile.size)})`, 'info');
    PDFTools.pageCount(srcFile).then(n => {
      pageCount = n;
      log.add(`✓ Total de páginas: ${n}`, 'ok');
      toast(`PDF carregado: ${n} página(s)`, 'success');
    }).catch(() => log.add('Erro ao ler PDF', 'err'));
  });

  // Mode
  const cardMode = makeCard(parent, '⚙️', 'Configurações de Extração');

  const modeLabel = document.createElement('label');
  modeLabel.textContent = 'Modo';
  cardMode.appendChild(modeLabel);

  const radioGroup = document.createElement('div');
  radioGroup.className = 'radio-group';
  radioGroup.innerHTML = `
    <label class="radio-label"><input type="radio" name="ext_mode" value="all" checked> Todas as páginas</label>
    <label class="radio-label"><input type="radio" name="ext_mode" value="range"> Intervalo / Seleção</label>
  `;
  cardMode.appendChild(radioGroup);

  const rangeDiv = document.createElement('div');
  rangeDiv.style.display = 'none';
  const rangeInput = formGroup(rangeDiv, 'Páginas (ex: 1,3,5-10)', '<input type="text" id="ext_range" placeholder="1,3,5-10" />', 'ext_range');
  cardMode.appendChild(rangeDiv);

  radioGroup.addEventListener('change', e => {
    rangeDiv.style.display = e.target.value === 'range' ? 'block' : 'none';
  });

  const row = document.createElement('div');
  row.className = 'form-row';
  cardMode.appendChild(row);

  const prefixInput  = formGroup(row, 'Prefixo', '<input type="text" id="ext_prefix" value="DOC_" />', 'ext_prefix');
  const startInput   = formGroup(row, 'Início', '<input type="number" id="ext_start" value="1" min="0" />', 'ext_start');
  const digitsInput  = formGroup(row, 'Dígitos', '<input type="number" id="ext_digits" value="3" min="1" max="6" />', 'ext_digits');
  const suffixInput  = formGroup(row, 'Sufixo', '<input type="text" id="ext_suffix" />', 'ext_suffix');

  // Actions
  const cardAct = makeCard(parent, '⚡', 'Ação');
  const prog = makeProgress(cardAct);
  const log  = makeLog(cardAct);

  const btnRow = document.createElement('div');
  btnRow.className = 'btn-row';
  cardAct.appendChild(btnRow);

  const btnExtract = document.createElement('button');
  btnExtract.className = 'btn btn-primary';
  btnExtract.innerHTML = '▶ Extrair e Baixar';
  btnExtract.onclick = async () => {
    if (!srcFile) { toast('Selecione um PDF primeiro!', 'error'); return; }
    btnExtract.disabled = true;
    prog.reset();
    log.clear();
    log.add('Iniciando extração...', 'info');

    try {
      const mode = document.querySelector('[name="ext_mode"]:checked').value;
      let pages;

      if (mode === 'range') {
        pages = PDFTools.parseRanges(rangeInput.value, pageCount);
      } else {
        pages = Array.from({ length: pageCount }, (_, i) => i + 1);
      }

      const prefix  = prefixInput.value || 'DOC_';
      const start   = parseInt(startInput.value) || 1;
      const digits  = parseInt(digitsInput.value) || 3;
      const suffix  = suffixInput.value || '';

      log.add(`Extraindo ${pages.length} página(s)...`, 'info');
      const blobs = await PDFTools.extractPages(srcFile, pages, prefix, digits, start, suffix, p => prog.set(p));

      if (blobs.length === 1) {
        downloadBlob(blobs[0].blob, blobs[0].name);
        log.add(`✅ Baixado: ${blobs[0].name}`, 'ok');
      } else {
        const zip = new JSZip();
        blobs.forEach(({ blob, name }) => zip.file(name, blob));
        const zipBlob = await zip.generateAsync({ type: 'blob' });
        downloadBlob(zipBlob, `${prefix}paginas.zip`);
        log.add(`✅ ZIP com ${blobs.length} arquivo(s) baixado!`, 'ok');
      }
      toast('Extração concluída!', 'success');
    } catch (e) {
      log.add(`❌ Erro: ${e.message}`, 'err');
      toast('Erro na extração', 'error');
    } finally {
      btnExtract.disabled = false;
    }
  };
  btnRow.appendChild(btnExtract);
}

/* ══════════════════════════════
   2. IMAGENS PARA PDF
══════════════════════════════ */
function buildImagens(parent) {
  makeHeader(parent, '🖼️', 'IMAGENS PARA PDF');

  const files = [];
  const cardFiles = makeCard(parent, '🖼️', 'Selecionar Imagens');

  makeDropZone(cardFiles, 'image/*', true, newFiles => {
    newFiles.forEach(f => {
      if (!files.find(x => x.name === f.name && x.size === f.size)) {
        files.push(f);
        addFileItem(ul, f, () => {
          const i = files.indexOf(f);
          if (i !== -1) files.splice(i, 1);
          log.add(`Removido: ${f.name}`, 'warn');
        });
        log.add(`Adicionado: ${f.name}`, 'info');
      }
    });
  });

  const ul = makeFileList(cardFiles);

  const cardCfg = makeCard(parent, '⚙️', 'Opções');
  const nameInput = formGroup(cardCfg, 'Nome do arquivo de saída', '<input type="text" id="img_name" value="imagens_combinadas.pdf" />', 'img_name');

  const cardAct = makeCard(parent, '⚡', 'Ação');
  const prog = makeProgress(cardAct);
  const log  = makeLog(cardAct);

  const btnRow = document.createElement('div');
  btnRow.className = 'btn-row';
  cardAct.appendChild(btnRow);

  const btn = document.createElement('button');
  btn.className = 'btn btn-purple';
  btn.innerHTML = '▶ Converter para PDF';
  btn.onclick = async () => {
    if (!files.length) { toast('Adicione pelo menos uma imagem!', 'error'); return; }
    btn.disabled = true;
    prog.reset();
    log.clear();
    log.add(`Convertendo ${files.length} imagem(ns)...`, 'info');
    try {
      const blob = await PDFTools.imagesToPdf(files, p => prog.set(p));
      downloadBlob(blob, nameInput.value || 'imagens.pdf');
      log.add(`✅ PDF gerado com ${files.length} página(s)!`, 'ok');
      toast('PDF criado com sucesso!', 'success');
    } catch(e) {
      log.add(`❌ ${e.message}`, 'err');
      toast('Erro na conversão', 'error');
    } finally { btn.disabled = false; }
  };
  btnRow.appendChild(btn);

  log.add('Pronto. Adicione imagens e clique em Converter.', 'info');
}

/* ══════════════════════════════
   3. UNIR PDFs
══════════════════════════════ */
function buildUnir(parent) {
  makeHeader(parent, '🔗', 'UNIR PDFs');

  const files = [];
  const cardFiles = makeCard(parent, '📁', 'Adicionar PDFs');

  makeDropZone(cardFiles, '.pdf', true, newFiles => {
    newFiles.forEach(f => {
      files.push(f);
      const li = addFileItem(ul, f, () => {
        const i = files.indexOf(f);
        if (i !== -1) files.splice(i, 1);
      });
      log.add(`Adicionado: ${f.name}`, 'info');
    });
  });

  const ul = makeFileList(cardFiles);

  const cardCfg = makeCard(parent, '⚙️', 'Opções');
  const nameInput = formGroup(cardCfg, 'Nome do arquivo de saída', '<input type="text" id="unir_name" value="unido.pdf" />', 'unir_name');

  const cardAct = makeCard(parent, '⚡', 'Ação');
  const prog = makeProgress(cardAct);
  const log  = makeLog(cardAct);

  const btnRow = document.createElement('div');
  btnRow.className = 'btn-row';
  cardAct.appendChild(btnRow);

  const btn = document.createElement('button');
  btn.className = 'btn btn-success';
  btn.innerHTML = '▶ Unir PDFs';
  btn.onclick = async () => {
    if (files.length < 2) { toast('Adicione pelo menos 2 PDFs!', 'error'); return; }
    btn.disabled = true;
    prog.reset();
    log.clear();
    log.add(`Unindo ${files.length} PDFs...`, 'info');
    try {
      const blob = await PDFTools.merge(files, p => prog.set(p));
      downloadBlob(blob, nameInput.value || 'unido.pdf');
      log.add(`✅ PDF unido com sucesso! (${fmtSize(blob.size)})`, 'ok');
      toast('PDFs unidos com sucesso!', 'success');
    } catch(e) {
      log.add(`❌ ${e.message}`, 'err');
      toast('Erro ao unir PDFs', 'error');
    } finally { btn.disabled = false; }
  };
  btnRow.appendChild(btn);

  log.add('Pronto. Adicione PDFs, reordene arrastando e clique em Unir.', 'info');
}

/* ══════════════════════════════
   4. DIVIDIR PDF
══════════════════════════════ */
function buildDividir(parent) {
  makeHeader(parent, '✂️', 'DIVIDIR PDF');

  let srcFile = null;
  let pageCount = 0;

  const cardFiles = makeCard(parent, '📁', 'Arquivo de Origem');
  makeDropZone(cardFiles, '.pdf', false, files => {
    srcFile = files[0];
    PDFTools.pageCount(srcFile).then(n => {
      pageCount = n;
      log.add(`✓ ${srcFile.name} — ${n} página(s)`, 'ok');
      toast(`PDF: ${n} páginas`, 'success');
    });
  });

  const cardMode = makeCard(parent, '⚙️', 'Modo de Divisão');

  const radioGroup = document.createElement('div');
  radioGroup.className = 'radio-group';
  radioGroup.innerHTML = `
    <label class="radio-label"><input type="radio" name="div_mode" value="equal" checked> Partes iguais</label>
    <label class="radio-label"><input type="radio" name="div_mode" value="custom"> Intervalos personalizados</label>
    <label class="radio-label"><input type="radio" name="div_mode" value="each"> Uma por página</label>
  `;
  cardMode.appendChild(radioGroup);

  const equalDiv = document.createElement('div');
  const partsInput = formGroup(equalDiv, 'Número de partes', '<input type="number" value="2" min="2" id="div_parts" />', 'div_parts');
  cardMode.appendChild(equalDiv);

  const customDiv = document.createElement('div');
  customDiv.style.display = 'none';
  const customInput = formGroup(customDiv, 'Intervalos (ex: 1-5, 6-10, 11-fim)', '<textarea id="div_custom" rows="3" placeholder="1-5\n6-10\n11-fim"></textarea>', 'div_custom');
  cardMode.appendChild(customDiv);

  radioGroup.addEventListener('change', e => {
    equalDiv.style.display  = e.target.value === 'equal'  ? 'block' : 'none';
    customDiv.style.display = e.target.value === 'custom' ? 'block' : 'none';
  });

  const cardAct = makeCard(parent, '⚡', 'Ação');
  const prog = makeProgress(cardAct);
  const log  = makeLog(cardAct);

  const btnRow = document.createElement('div');
  btnRow.className = 'btn-row';
  cardAct.appendChild(btnRow);

  const btn = document.createElement('button');
  btn.className = 'btn btn-magenta';
  btn.innerHTML = '▶ Dividir PDF';
  btn.onclick = async () => {
    if (!srcFile) { toast('Selecione um PDF!', 'error'); return; }
    btn.disabled = true;
    prog.reset();
    log.clear();

    try {
      const mode = document.querySelector('[name="div_mode"]:checked').value;
      let ranges = [];
      const base = srcFile.name.replace('.pdf','');

      if (mode === 'each') {
        for (let i = 1; i <= pageCount; i++)
          ranges.push({ from: i, to: i, name: `${base}_pag${String(i).padStart(3,'0')}.pdf` });

      } else if (mode === 'equal') {
        const parts = parseInt(partsInput.value) || 2;
        const size  = Math.ceil(pageCount / parts);
        for (let i = 0; i < parts; i++) {
          const from = i * size + 1;
          const to   = Math.min((i+1) * size, pageCount);
          if (from <= to) ranges.push({ from, to, name: `${base}_parte${i+1}.pdf` });
        }
      } else {
        const lines = customInput.value.split('\n').filter(l => l.trim());
        lines.forEach((line, i) => {
          const [a, b] = line.trim().split('-');
          const from = parseInt(a);
          const to   = b === 'fim' || !b ? pageCount : parseInt(b);
          ranges.push({ from, to, name: `${base}_parte${i+1}.pdf` });
        });
      }

      log.add(`Criando ${ranges.length} parte(s)...`, 'info');
      const blobs = await PDFTools.split(srcFile, ranges, p => prog.set(p));

      if (blobs.length === 1) {
        downloadBlob(blobs[0].blob, blobs[0].name);
      } else {
        const zip = new JSZip();
        blobs.forEach(({ blob, name }) => zip.file(name, blob));
        const zipBlob = await zip.generateAsync({ type: 'blob' });
        downloadBlob(zipBlob, `${base}_dividido.zip`);
      }

      log.add(`✅ ${blobs.length} parte(s) gerada(s)!`, 'ok');
      toast('PDF dividido com sucesso!', 'success');
    } catch(e) {
      log.add(`❌ ${e.message}`, 'err');
      toast('Erro na divisão', 'error');
    } finally { btn.disabled = false; }
  };
  btnRow.appendChild(btn);
  log.add('Pronto.', 'info');
}

/* ══════════════════════════════
   5. INTERCALAR PDFs
══════════════════════════════ */
function buildIntercalar(parent) {
  makeHeader(parent, '🔀', 'INTERCALAR PDFs');

  // ── DOCUMENTO PRINCIPAL ──
  let mainFile = null;
  let mainPageCount = 0;
  const cardMain = makeCard(parent, '📄', 'Documento Principal');

  const mainDz = makeDropZone(cardMain, '.pdf', false, files => {
    mainFile = files[0];
    PDFTools.pageCount(mainFile).then(n => {
      mainPageCount = n;
      mainInfoEl.textContent = `✓ ${mainFile.name}  —  ${n} página(s)`;
      mainInfoEl.style.color = 'var(--green)';
      log.add(`✓ Principal: ${mainFile.name} — ${n} página(s)`, 'ok');
      toast(`PDF principal: ${n} páginas`, 'success');
    }).catch(() => log.add('Erro ao ler PDF principal', 'err'));
  });

  const mainInfoEl = document.createElement('p');
  mainInfoEl.style.cssText = 'margin-top:10px;font-size:12px;color:var(--text2);font-family:"Share Tech Mono",monospace;';
  mainInfoEl.textContent = 'Nenhum arquivo selecionado';
  cardMain.appendChild(mainInfoEl);

  // ── DOCUMENTOS SECUNDÁRIOS ──
  const cardDocs = makeCard(parent, '📁', 'Documentos a Intercalar');

  const docsContainer = document.createElement('div');
  docsContainer.id = 'int-docs-container';
  cardDocs.appendChild(docsContainer);

  const docStates = [];

  function renumberDocs() {
    docsContainer.querySelectorAll('.int-doc-title').forEach((el, i) => {
      el.textContent = `📎 Documento ${i + 1}`;
    });
  }

  function addDocItem() {
    const state = { file: null, pageCount: 0 };

    const wrap = document.createElement('div');
    wrap.className = 'int-doc-item';

    // Header
    const hdr = document.createElement('div');
    hdr.className = 'int-doc-header';
    const titleEl = document.createElement('span');
    titleEl.className = 'int-doc-title';
    titleEl.textContent = `📎 Documento ${docStates.length + 1}`;
    const rmBtn = document.createElement('button');
    rmBtn.className = 'int-doc-rm';
    rmBtn.textContent = '✕ Remover';
    rmBtn.onclick = () => {
      const i = docStates.indexOf(state);
      if (i !== -1) docStates.splice(i, 1);
      wrap.remove();
      renumberDocs();
      log.add('Documento removido.', 'warn');
    };
    hdr.appendChild(titleEl);
    hdr.appendChild(rmBtn);
    wrap.appendChild(hdr);

    // Drop zone (compacta)
    const dzWrap = document.createElement('div');
    dzWrap.className = 'int-dz-wrap';
    const dz = document.createElement('div');
    dz.className = 'drop-zone int-drop-zone';
    dz.innerHTML = `
      <div class="drop-icon" style="font-size:24px;margin-bottom:6px">📂</div>
      <p class="drop-text" style="font-size:12px">Arraste ou <strong>clique para selecionar</strong></p>
      <input type="file" accept=".pdf" />
    `;
    const inp = dz.querySelector('input');
    const fileLabel = document.createElement('p');
    fileLabel.style.cssText = 'margin-top:8px;font-size:11px;color:var(--text2);font-family:"Share Tech Mono",monospace;text-align:center;';
    fileLabel.textContent = 'Nenhum arquivo';

    function handleFiles(files) {
      state.file = files[0];
      PDFTools.pageCount(state.file).then(n => {
        state.pageCount = n;
        endInput.value = n;
        endInput.max = n;
        startInput.max = n;
        fileLabel.textContent = `✓ ${state.file.name} (${n} pág.)`;
        fileLabel.style.color = 'var(--green)';
        log.add(`Doc ${titleEl.textContent}: ${state.file.name} — ${n} páginas`, 'info');
      });
    }
    inp.addEventListener('change', () => handleFiles(Array.from(inp.files)));
    dz.addEventListener('dragover', e => { e.preventDefault(); dz.classList.add('dragover'); });
    dz.addEventListener('dragleave', () => dz.classList.remove('dragover'));
    dz.addEventListener('drop', e => {
      e.preventDefault(); dz.classList.remove('dragover');
      const f = Array.from(e.dataTransfer.files).filter(f => f.name.endsWith('.pdf'));
      if (f.length) handleFiles(f);
    });

    dzWrap.appendChild(dz);
    dzWrap.appendChild(fileLabel);
    wrap.appendChild(dzWrap);

    // Config grid
    const cfgGrid = document.createElement('div');
    cfgGrid.className = 'int-cfg-grid';
    wrap.appendChild(cfgGrid);

    const startInput   = formGroup(cfgGrid, 'Pág. inicial', '<input type="number" value="1" min="1" />', '');
    const endInput     = formGroup(cfgGrid, 'Pág. final',   '<input type="number" value="9999" min="1" />', '');
    const insertInput  = formGroup(cfgGrid, 'Qtd. páginas a inserir', '<input type="number" value="1" min="1" />', '');
    const intervalInput= formGroup(cfgGrid, 'A cada X págs. do principal', '<input type="number" value="1" min="1" />', '');

    state.getConfig = () => ({
      file:        state.file,
      startPage:   parseInt(startInput.value)   || 1,
      endPage:     parseInt(endInput.value)     || 9999,
      insertCount: parseInt(insertInput.value)  || 1,
      interval:    parseInt(intervalInput.value)|| 1,
    });

    docStates.push(state);
    docsContainer.appendChild(wrap);
  }

  // Inicia com 1 doc
  addDocItem();

  const addBtn = document.createElement('button');
  addBtn.className = 'btn btn-ghost';
  addBtn.innerHTML = '＋ Adicionar outro documento';
  addBtn.style.cssText = 'margin-top:16px;width:100%;';
  addBtn.onclick = addDocItem;
  cardDocs.appendChild(addBtn);

  // ── OPÇÕES ──
  const cardCfg = makeCard(parent, '⚙️', 'Opções de Saída');
  const nameInput = formGroup(cardCfg, 'Nome do arquivo de saída', '<input type="text" id="int_name" value="intercalado.pdf" />', 'int_name');

  // ── AÇÃO ──
  const cardAct = makeCard(parent, '⚡', 'Ação');
  const prog = makeProgress(cardAct);
  const log  = makeLog(cardAct);

  const btnRow = document.createElement('div');
  btnRow.className = 'btn-row';
  cardAct.appendChild(btnRow);

  const btn = document.createElement('button');
  btn.className = 'btn btn-primary';
  btn.innerHTML = '▶ Intercalar';
  btn.onclick = async () => {
    if (!mainFile) { toast('Selecione o documento principal!', 'error'); return; }
    const configs = docStates.map(d => d.getConfig()).filter(c => c.file);
    if (!configs.length) { toast('Adicione e selecione pelo menos 1 documento para intercalar!', 'error'); return; }

    btn.disabled = true;
    prog.reset();
    log.clear();

    log.add(`Documento principal: ${mainFile.name} (${mainPageCount} págs.)`, 'info');
    configs.forEach((c, i) => log.add(`Doc ${i+1}: ${c.file.name} · págs. ${c.startPage}-${c.endPage} · inserir ${c.insertCount} a cada ${c.interval}`, 'info'));

    try {
      const blob = await PDFTools.interleaveAdvanced(mainFile, configs, p => prog.set(p));
      downloadBlob(blob, nameInput.value || 'intercalado.pdf');
      log.add(`✅ PDF intercalado com sucesso! (${fmtSize(blob.size)})`, 'ok');
      toast('PDFs intercalados com sucesso!', 'success');
    } catch(e) {
      log.add(`❌ ${e.message}`, 'err');
      toast('Erro na intercalação', 'error');
    } finally { btn.disabled = false; }
  };
  btnRow.appendChild(btn);
  log.add('Selecione o documento principal e configure os documentos a intercalar.', 'info');
}

/* ══════════════════════════════
   6. EXCLUIR PÁGINAS
══════════════════════════════ */
function buildExcluir(parent) {
  makeHeader(parent, '🗑️', 'EXCLUIR PÁGINAS');

  let srcFile = null;
  let pageCount = 0;

  const cardFiles = makeCard(parent, '📁', 'Arquivo de Origem');
  makeDropZone(cardFiles, '.pdf', false, files => {
    srcFile = files[0];
    PDFTools.pageCount(srcFile).then(n => {
      pageCount = n;
      log.add(`✓ ${srcFile.name} — ${n} página(s)`, 'ok');
    });
  });

  const cardMode = makeCard(parent, '⚙️', 'Configuração');

  const radioGroup = document.createElement('div');
  radioGroup.className = 'radio-group';
  radioGroup.innerHTML = `
    <label class="radio-label"><input type="radio" name="del_mode" value="manual" checked> Páginas específicas</label>
    <label class="radio-label"><input type="radio" name="del_mode" value="odd"> Páginas ímpares</label>
    <label class="radio-label"><input type="radio" name="del_mode" value="even"> Páginas pares</label>
  `;
  cardMode.appendChild(radioGroup);

  const manualDiv = document.createElement('div');
  const pagesInput = formGroup(manualDiv, 'Páginas a excluir (ex: 2,4,7-10)', '<input type="text" id="del_pages" placeholder="2,4,7-10" />', 'del_pages');
  cardMode.appendChild(manualDiv);

  radioGroup.addEventListener('change', e => {
    manualDiv.style.display = e.target.value === 'manual' ? 'block' : 'none';
  });

  const nameInput = formGroup(cardMode, 'Nome de saída', '<input type="text" id="del_name" value="sem_paginas.pdf" />', 'del_name');

  const cardAct = makeCard(parent, '⚡', 'Ação');
  const prog = makeProgress(cardAct);
  const log  = makeLog(cardAct);

  const btnRow = document.createElement('div');
  btnRow.className = 'btn-row';
  cardAct.appendChild(btnRow);

  const btn = document.createElement('button');
  btn.className = 'btn btn-danger';
  btn.innerHTML = '▶ Excluir Páginas';
  btn.onclick = async () => {
    if (!srcFile) { toast('Selecione um PDF!', 'error'); return; }
    btn.disabled = true;
    prog.reset();
    log.clear();

    try {
      const mode = document.querySelector('[name="del_mode"]:checked').value;
      let pages;
      if (mode === 'odd')  pages = PDFTools.parsePattern('odd',  pageCount);
      else if (mode === 'even') pages = PDFTools.parsePattern('even', pageCount);
      else pages = PDFTools.parseRanges(pagesInput.value, pageCount);

      if (!pages.length) { toast('Nenhuma página para excluir!', 'warn'); btn.disabled = false; return; }
      log.add(`Excluindo ${pages.length} página(s): ${pages.slice(0,10).join(', ')}${pages.length>10?'...':''}`, 'warn');

      const blob = await PDFTools.deletePages(srcFile, pages, p => prog.set(p));
      downloadBlob(blob, nameInput.value || 'sem_paginas.pdf');
      log.add(`✅ Concluído! ${pageCount - pages.length} página(s) restante(s).`, 'ok');
      toast('Páginas excluídas!', 'success');
    } catch(e) {
      log.add(`❌ ${e.message}`, 'err');
      toast('Erro ao excluir páginas', 'error');
    } finally { btn.disabled = false; }
  };
  btnRow.appendChild(btn);
  log.add('Pronto.', 'info');
}

/* ══════════════════════════════
   7. RENOMEAR ARQUIVOS
══════════════════════════════ */
function buildRenomear(parent) {
  makeHeader(parent, '📝', 'RENOMEAR ARQUIVOS');

  const files = [];
  const cardFiles = makeCard(parent, '📁', 'Selecionar PDFs');

  makeDropZone(cardFiles, '.pdf', true, newFiles => {
    newFiles.forEach(f => {
      files.push(f);
      addFileItem(ul, f, () => {
        files.splice(files.indexOf(f), 1);
        updatePreview();
      });
    });
    updatePreview();
  });

  const ul = makeFileList(cardFiles);

  const cardCfg = makeCard(parent, '⚙️', 'Padrão de Renomeação');

  const row = document.createElement('div');
  row.className = 'form-row';
  cardCfg.appendChild(row);

  const prefixInput  = formGroup(row, 'Prefixo', '<input type="text" id="ren_pre" value="DOC_" />', 'ren_pre');
  const startInput   = formGroup(row, 'Início', '<input type="number" id="ren_start" value="1" min="0" />', 'ren_start');
  const digitsInput  = formGroup(row, 'Dígitos', '<input type="number" id="ren_dig" value="3" min="1" max="6" />', 'ren_dig');
  const suffixInput  = formGroup(row, 'Sufixo', '<input type="text" id="ren_suf" />', 'ren_suf');

  [prefixInput, startInput, digitsInput, suffixInput].forEach(i => {
    i.addEventListener('input', updatePreview);
  });

  const previewCard = makeCard(parent, '👁️', 'Pré-visualização');
  const previewTable = document.createElement('div');
  previewTable.style.maxHeight = '200px';
  previewTable.style.overflowY = 'auto';
  previewCard.appendChild(previewTable);

  function updatePreview() {
    const prefix = prefixInput.value || '';
    const start  = parseInt(startInput.value) || 1;
    const digits = parseInt(digitsInput.value) || 3;
    const suffix = suffixInput.value || '';
    if (!files.length) { previewTable.innerHTML = '<p style="color:var(--text2);font-size:12px;">Nenhum arquivo adicionado.</p>'; return; }
    const rows = files.slice(0, 20).map((f, i) => {
      const num = String(start + i).padStart(digits, '0');
      const newName = `${prefix}${num}${suffix}.pdf`;
      return `<tr><td>${f.name}</td><td>→</td><td style="color:var(--cyan)">${newName}</td></tr>`;
    }).join('');
    previewTable.innerHTML = `<table class="data-table"><thead><tr><th>Original</th><th></th><th>Novo nome</th></tr></thead><tbody>${rows}</tbody></table>`;
  }

  const cardAct = makeCard(parent, '⚡', 'Ação');
  const log = makeLog(cardAct);

  const btnRow = document.createElement('div');
  btnRow.className = 'btn-row';
  cardAct.appendChild(btnRow);

  const btn = document.createElement('button');
  btn.className = 'btn btn-success';
  btn.innerHTML = '▶ Baixar Renomeados (ZIP)';
  btn.onclick = async () => {
    if (!files.length) { toast('Adicione PDFs!', 'error'); return; }
    btn.disabled = true;
    log.clear();

    const prefix = prefixInput.value || '';
    const start  = parseInt(startInput.value) || 1;
    const digits = parseInt(digitsInput.value) || 3;
    const suffix = suffixInput.value || '';

    try {
      const zip = new JSZip();
      for (let i = 0; i < files.length; i++) {
        const num = String(start + i).padStart(digits, '0');
        const newName = `${prefix}${num}${suffix}.pdf`;
        zip.file(newName, files[i]);
        log.add(`${files[i].name} → ${newName}`, 'info');
      }
      const zipBlob = await zip.generateAsync({ type: 'blob' });
      downloadBlob(zipBlob, 'renomeados.zip');
      log.add(`✅ ZIP com ${files.length} arquivo(s) baixado!`, 'ok');
      toast('Arquivos renomeados!', 'success');
    } catch(e) {
      log.add(`❌ ${e.message}`, 'err');
    } finally { btn.disabled = false; }
  };
  btnRow.appendChild(btn);

  updatePreview();
  log.add('Pronto. Configure o padrão e veja a pré-visualização.', 'info');
}

/* ══════════════════════════════
   8. ROMANEIOS
══════════════════════════════ */
function buildRomaneios(parent) {
  makeHeader(parent, '🚚', 'GERADOR DE ROMANEIOS');

  const cardInfo = makeCard(parent, '📋', 'Dados do Romaneio');

  const row1 = document.createElement('div');
  row1.className = 'form-row';
  cardInfo.appendChild(row1);
  const numInput  = formGroup(row1, 'Nº do Romaneio', '<input type="text" id="rom_num" value="001" />', 'rom_num');
  const remInput  = formGroup(row1, 'Remetente', '<input type="text" id="rom_rem" />', 'rom_rem');
  const destInput = formGroup(row1, 'Destinatário', '<input type="text" id="rom_dest" />', 'rom_dest');

  const row2 = document.createElement('div');
  row2.className = 'form-row';
  cardInfo.appendChild(row2);
  const endInput  = formGroup(row2, 'Endereço', '<input type="text" id="rom_end" />', 'rom_end');
  const cidInput  = formGroup(row2, 'Cidade/UF', '<input type="text" id="rom_cid" />', 'rom_cid');

  const obsInput = formGroup(cardInfo, 'Observações', '<textarea id="rom_obs" rows="2"></textarea>', 'rom_obs');

  const cardItems = makeCard(parent, '📦', 'Itens');

  // Table header
  const hrow = document.createElement('div');
  hrow.className = 'rom-header-row';
  hrow.innerHTML = '<span>Descrição</span><span>Qtd</span><span>Peso(kg)</span><span>Valor(R$)</span><span></span>';
  cardItems.appendChild(hrow);

  const itemsDiv = document.createElement('div');
  cardItems.appendChild(itemsDiv);

  let itemCount = 0;
  function addItem() {
    itemCount++;
    const row = document.createElement('div');
    row.className = 'rom-row';
    row.innerHTML = `
      <input type="text" placeholder="Descrição" id="ri_desc_${itemCount}" />
      <input type="number" placeholder="Qtd" id="ri_qtd_${itemCount}" value="1" min="1" />
      <input type="number" placeholder="0" id="ri_peso_${itemCount}" step="0.1" min="0" />
      <input type="number" placeholder="0.00" id="ri_val_${itemCount}" step="0.01" min="0" />
      <button class="file-rm" onclick="this.parentElement.remove()" style="font-size:18px">✕</button>
    `;
    itemsDiv.appendChild(row);
  }
  addItem(); addItem(); addItem();

  const addBtn = document.createElement('button');
  addBtn.className = 'btn btn-ghost';
  addBtn.innerHTML = '+ Adicionar Item';
  addBtn.style.marginTop = '8px';
  addBtn.onclick = addItem;
  cardItems.appendChild(addBtn);

  const cardAct = makeCard(parent, '⚡', 'Gerar Romaneio');
  const log = makeLog(cardAct);

  const btnRow = document.createElement('div');
  btnRow.className = 'btn-row';
  cardAct.appendChild(btnRow);

  const btn = document.createElement('button');
  btn.className = 'btn btn-purple';
  btn.innerHTML = '▶ Gerar PDF';
  btn.onclick = async () => {
    btn.disabled = true;
    log.clear();
    log.add('Gerando romaneio...', 'info');

    try {
      const rows = itemsDiv.querySelectorAll('.rom-row');
      const items = Array.from(rows).map(r => ({
        descricao: r.querySelector('input[placeholder="Descrição"]')?.value || '',
        qtd:       r.querySelector('input[placeholder="Qtd"]')?.value || '',
        peso:      r.querySelector('input[placeholder="0"]')?.value || '',
        valor:     r.querySelector('input[placeholder="0.00"]')?.value || '',
      })).filter(i => i.descricao);

      const data = {
        numero:       document.getElementById('rom_num')?.value,
        remetente:    document.getElementById('rom_rem')?.value,
        destinatario: document.getElementById('rom_dest')?.value,
        endereco:     document.getElementById('rom_end')?.value,
        cidade:       document.getElementById('rom_cid')?.value,
        obs:          document.getElementById('rom_obs')?.value,
        items,
      };

      const blob = await PDFTools.generateRomaneio(data);
      const fname = `Romaneio_${data.numero || '001'}.pdf`;
      downloadBlob(blob, fname);
      log.add(`✅ Romaneio ${fname} gerado!`, 'ok');
      toast('Romaneio gerado!', 'success');
    } catch(e) {
      log.add(`❌ ${e.message}`, 'err');
      toast('Erro ao gerar romaneio', 'error');
    } finally { btn.disabled = false; }
  };
  btnRow.appendChild(btn);
  log.add('Preencha os dados e clique em Gerar PDF.', 'info');
}

/* ══════════════════════════════
   9. PROTEGER PDF
══════════════════════════════ */
function buildProteger(parent) {
  makeHeader(parent, '🔒', 'PROTEGER PDF');

  let srcFile = null;

  const cardFiles = makeCard(parent, '📁', 'Arquivo de Origem');
  makeDropZone(cardFiles, '.pdf', false, files => {
    srcFile = files[0];
    log.add(`✓ ${srcFile.name} carregado.`, 'ok');
  });

  const cardCfg = makeCard(parent, '🔑', 'Configuração de Senha');

  const infoBox = document.createElement('div');
  infoBox.style.cssText = 'background:var(--bg);border:1px solid var(--orange);border-radius:8px;padding:14px;margin-bottom:16px;font-size:12px;color:var(--orange);';
  infoBox.innerHTML = `⚠️ <strong>Nota técnica:</strong> A criptografia de PDF via browser tem limitações. 
  Esta função adiciona metadados de proteção e faz o download do arquivo processado. 
  Para proteção por senha robusta, utilize um software desktop como LibreOffice ou iLovePDF (online).`;
  cardCfg.appendChild(infoBox);

  const pwdInput  = formGroup(cardCfg, 'Senha do Usuário', '<input type="password" id="prot_user" placeholder="Senha para abrir o PDF" />', 'prot_user');
  const nameInput = formGroup(cardCfg, 'Nome de saída', '<input type="text" id="prot_name" value="protegido.pdf" />', 'prot_name');

  const cardAct = makeCard(parent, '⚡', 'Ação');
  const prog = makeProgress(cardAct);
  const log  = makeLog(cardAct);

  const btnRow = document.createElement('div');
  btnRow.className = 'btn-row';
  cardAct.appendChild(btnRow);

  const btn = document.createElement('button');
  btn.className = 'btn btn-primary';
  btn.innerHTML = '▶ Processar PDF';
  btn.onclick = async () => {
    if (!srcFile) { toast('Selecione um PDF!', 'error'); return; }
    btn.disabled = true;
    prog.reset();
    log.clear();
    log.add('Processando PDF...', 'info');
    try {
      const blob = await PDFTools.protect(srcFile, pwdInput.value, '', p => prog.set(p));
      downloadBlob(blob, nameInput.value || 'protegido.pdf');
      log.add('✅ Arquivo processado e baixado!', 'ok');
      toast('PDF processado!', 'success');
    } catch(e) {
      log.add(`❌ ${e.message}`, 'err');
    } finally { btn.disabled = false; }
  };
  btnRow.appendChild(btn);
  log.add('Pronto.', 'info');
}

/* ══════════════════════════════
   10. OTIMIZAR SCAN
══════════════════════════════ */
function buildOtimizar(parent) {
  makeHeader(parent, '✨', 'OTIMIZAR SCAN');

  let srcFile = null;

  const cardFiles = makeCard(parent, '📁', 'Arquivo PDF');
  makeDropZone(cardFiles, '.pdf', false, files => {
    srcFile = files[0];
    log.add(`✓ ${srcFile.name} (${fmtSize(srcFile.size)})`, 'ok');
    PDFTools.pageCount(srcFile).then(n => log.add(`Total: ${n} página(s)`, 'info'));
  });

  const cardCfg = makeCard(parent, '⚙️', 'Configurações de Otimização');

  const infoBox = document.createElement('div');
  infoBox.style.cssText = 'background:var(--bg);border:1px solid var(--cyan);border-radius:8px;padding:14px;margin-bottom:16px;font-size:12px;color:var(--text2);';
  infoBox.innerHTML = `💡 <strong>Como funciona:</strong> Este módulo renderiza cada página via Canvas e reaplicar 
  ajustes de DPI/cor/contraste, reconstruindo o PDF com imagens otimizadas. Requer que o PDF tenha páginas visíveis 
  (funciona melhor com scans). O processo roda totalmente no browser, sem upload para servidor.`;
  cardCfg.appendChild(infoBox);

  const row = document.createElement('div');
  row.className = 'form-row';
  cardCfg.appendChild(row);

  const scaleG = document.createElement('div');
  scaleG.className = 'form-group';
  scaleG.innerHTML = `
    <label>Escala de renderização <span id="scale_val" style="color:var(--cyan)">2x</span></label>
    <input type="range" id="opt_scale" min="1" max="4" step="0.5" value="2" />
  `;
  row.appendChild(scaleG);
  document.addEventListener('input', e => {
    if (e.target.id === 'opt_scale') document.getElementById('scale_val').textContent = e.target.value + 'x';
  });

  const qualG = document.createElement('div');
  qualG.className = 'form-group';
  qualG.innerHTML = `
    <label>Qualidade JPEG <span id="qual_val" style="color:var(--cyan)">85%</span></label>
    <input type="range" id="opt_qual" min="60" max="100" step="1" value="85" />
  `;
  row.appendChild(qualG);
  document.addEventListener('input', e => {
    if (e.target.id === 'opt_qual') document.getElementById('qual_val').textContent = e.target.value + '%';
  });

  const nameInput = formGroup(cardCfg, 'Nome de saída', '<input type="text" id="opt_name" value="scan_otimizado.pdf" />', 'opt_name');

  const cardAct = makeCard(parent, '⚡', 'Ação');
  const prog = makeProgress(cardAct);
  const log  = makeLog(cardAct);

  const btnRow = document.createElement('div');
  btnRow.className = 'btn-row';
  cardAct.appendChild(btnRow);

  const btn = document.createElement('button');
  btn.className = 'btn btn-magenta';
  btn.innerHTML = '▶ Otimizar PDF';
  btn.onclick = async () => {
    if (!srcFile) { toast('Selecione um PDF!', 'error'); return; }
    if (typeof pdfjsLib === 'undefined') { toast('PDF.js não carregado', 'error'); return; }

    btn.disabled = true;
    prog.reset();
    log.clear();
    log.add('Carregando PDF...', 'info');

    try {
      const scale   = parseFloat(document.getElementById('opt_scale').value) || 2;
      const quality = parseInt(document.getElementById('opt_qual').value) / 100 || 0.85;
      const outName = document.getElementById('opt_name').value || 'scan_otimizado.pdf';

      const buf     = await PDFTools.readFile(srcFile);
      const pdfDoc  = await pdfjsLib.getDocument({ data: buf }).promise;
      const total   = pdfDoc.numPages;

      const outPdf  = await PDFLib.PDFDocument.create();

      for (let i = 1; i <= total; i++) {
        log.add(`Renderizando página ${i}/${total}...`, 'info');
        prog.set(Math.round((i / total) * 90));

        const page = await pdfDoc.getPage(i);
        const vp   = page.getViewport({ scale });

        const canvas = document.createElement('canvas');
        canvas.width  = vp.width;
        canvas.height = vp.height;
        const ctx = canvas.getContext('2d');

        await page.render({ canvasContext: ctx, viewport: vp }).promise;

        const dataUrl = canvas.toDataURL('image/jpeg', quality);
        const base64  = dataUrl.split(',')[1];
        const imgBytes = Uint8Array.from(atob(base64), c => c.charCodeAt(0));

        const img = await outPdf.embedJpg(imgBytes);
        const { width: iw, height: ih } = img.scale(1);
        const newPage = outPdf.addPage([iw, ih]);
        newPage.drawImage(img, { x: 0, y: 0, width: iw, height: ih });

        log.add(`✓ Página ${i} processada (${vp.width}×${vp.height}px)`, 'ok');
      }

      prog.set(95);
      log.add('Salvando PDF...', 'info');
      const bytes = await outPdf.save();
      const blob  = new Blob([bytes], { type: 'application/pdf' });
      downloadBlob(blob, outName);
      prog.set(100);
      log.add(`✅ PDF otimizado: ${fmtSize(blob.size)}`, 'ok');
      toast('PDF otimizado com sucesso!', 'success');
    } catch(e) {
      log.add(`❌ ${e.message}`, 'err');
      toast('Erro na otimização', 'error');
      console.error(e);
    } finally { btn.disabled = false; }
  };
  btnRow.appendChild(btn);
  log.add('⚡ Pronto. Este processo pode levar alguns minutos para PDFs grandes.', 'info');
}

/* ══════════════════════════════
   11. EXTRAIR CARIMBOS
══════════════════════════════ */
function buildCarimbos(parent) {
  makeHeader(parent, '🖊️', 'EXTRAIR CARIMBOS — PNG TRANSPARENTE');

  let pdfFile    = null;
  let pdfDoc     = null;
  let pageCount  = 0;
  let currentPage= 1;
  let displayVP  = null;  // viewport usado no canvas de visualização
  let selection  = null;  // {x, y, w, h} em coordenadas do canvas display
  const savedSelections = []; // [{ id, pageNum, rect:{x,y,w,h} }]
  let selCounter = 1;
  let isDrawing  = false;
  let startX = 0, startY = 0;
  const DISPLAY_SCALE = 1.5; // escala para visualização na tela

  // ── Arquivo ──
  const cardFile = makeCard(parent, '📄', 'Arquivo PDF');
  makeDropZone(cardFile, '.pdf', false, async files => {
    pdfFile = files[0];
    selection = null;
    savedSelections.length = 0;
    selCounter = 1;
    updateSelInfo();
    renderSavedSelections();
    const buf = await PDFTools.readFile(pdfFile);
    pdfDoc = await pdfjsLib.getDocument({ data: buf }).promise;
    pageCount  = pdfDoc.numPages;
    currentPage= 1;
    fileInfoEl.textContent = `✓ ${pdfFile.name}  —  ${pageCount} página(s)`;
    fileInfoEl.style.color = 'var(--green)';
    log.add(`PDF carregado: ${pdfFile.name} — ${pageCount} página(s)`, 'ok');
    pageLabel.textContent = `Página 1 / ${pageCount}`;
    await renderPage(currentPage);
  });
  const fileInfoEl = document.createElement('p');
  fileInfoEl.style.cssText = 'margin-top:10px;font-size:12px;color:var(--text2);font-family:"Share Tech Mono",monospace;';
  fileInfoEl.textContent = 'Nenhum arquivo selecionado';
  cardFile.appendChild(fileInfoEl);

  // ── Visualizador + Seleção ──
  const cardViewer = makeCard(parent, '🎯', 'Visualizar e Selecionar Carimbo');

  // Navegação de páginas
  const navRow = document.createElement('div');
  navRow.className = 'carimbo-nav';
  const btnPrev = document.createElement('button');
  btnPrev.className = 'btn btn-ghost'; btnPrev.style.padding = '6px 14px';
  btnPrev.textContent = '◀ Anterior';
  btnPrev.onclick = async () => {
    if (!pdfDoc || currentPage <= 1) return;
    currentPage--; pageLabel.textContent = `Página ${currentPage} / ${pageCount}`;
    await renderPage(currentPage);
  };
  const pageLabel = document.createElement('span');
  pageLabel.style.cssText = 'font-family:"Share Tech Mono",monospace;font-size:13px;color:var(--cyan);';
  pageLabel.textContent = '—';
  const btnNext = document.createElement('button');
  btnNext.className = 'btn btn-ghost'; btnNext.style.padding = '6px 14px';
  btnNext.textContent = 'Próxima ▶';
  btnNext.onclick = async () => {
    if (!pdfDoc || currentPage >= pageCount) return;
    currentPage++; pageLabel.textContent = `Página ${currentPage} / ${pageCount}`;
    await renderPage(currentPage);
  };
  navRow.appendChild(btnPrev);
  navRow.appendChild(pageLabel);
  navRow.appendChild(btnNext);
  cardViewer.appendChild(navRow);

  // Container do canvas
  const canvasWrap = document.createElement('div');
  canvasWrap.className = 'carimbo-canvas-wrap';
  const pdfCanvas = document.createElement('canvas');
  pdfCanvas.className = 'carimbo-pdf-canvas';
  const selCanvas = document.createElement('canvas');
  selCanvas.className = 'carimbo-sel-canvas';
  canvasWrap.appendChild(pdfCanvas);
  canvasWrap.appendChild(selCanvas);

  const hint = document.createElement('p');
  hint.style.cssText = 'font-size:11px;color:var(--text2);margin-top:8px;text-align:center;';
  hint.textContent = '🖱️ Clique e arraste para selecionar a área do carimbo';
  cardViewer.appendChild(canvasWrap);
  cardViewer.appendChild(hint);

  // Info da seleção
  const selInfoDiv = document.createElement('div');
  selInfoDiv.className = 'carimbo-sel-info';
  cardViewer.appendChild(selInfoDiv);

  function updateSelInfo() {
    if (!selection) {
      selInfoDiv.innerHTML = '<span style="color:var(--text3);font-family:\'Share Tech Mono\',monospace;font-size:12px;">Nenhuma área selecionada</span>';
      return;
    }
    const { x, y, w, h } = selection;
    selInfoDiv.innerHTML = `
      <span style="color:var(--cyan);font-family:'Share Tech Mono',monospace;font-size:12px;">
        📐 Pág. ${currentPage} · X=${Math.round(x)} Y=${Math.round(y)} &nbsp;|&nbsp; ${Math.round(w)} × ${Math.round(h)} px
      </span>
      <button id="clr-sel" style="margin-left:12px;background:none;border:1px solid var(--red);color:var(--red);
        padding:3px 10px;border-radius:4px;font-size:11px;cursor:pointer;">✕ Limpar</button>
    `;
    document.getElementById('clr-sel').onclick = () => {
      selection = null;
      updateSelInfo();
      drawSelection();
    };
  }

  // Render page
  async function renderPage(num) {
    if (!pdfDoc) return;
    const page = await pdfDoc.getPage(num);
    displayVP = page.getViewport({ scale: DISPLAY_SCALE });
    pdfCanvas.width  = selCanvas.width  = displayVP.width;
    pdfCanvas.height = selCanvas.height = displayVP.height;
    canvasWrap.style.width  = displayVP.width  + 'px';
    canvasWrap.style.height = displayVP.height + 'px';
    const ctx = pdfCanvas.getContext('2d');
    await page.render({ canvasContext: ctx, viewport: displayVP }).promise;
    selection = null;
    updateSelInfo();
    drawSelection();
  }

  // Draw selection rectangle on overlay canvas
  function drawSelection() {
    const ctx = selCanvas.getContext('2d');
    ctx.clearRect(0, 0, selCanvas.width, selCanvas.height);

    // Mostra seleções já salvas da página atual em laranja.
    savedSelections
      .filter(item => item.pageNum === currentPage)
      .forEach(item => {
        const { x, y, w, h } = item.rect;
        ctx.strokeStyle = '#ff9800';
        ctx.lineWidth = 2;
        ctx.setLineDash([4, 4]);
        ctx.strokeRect(x, y, w, h);
        ctx.fillStyle = 'rgba(255,152,0,0.10)';
        ctx.fillRect(x, y, w, h);
      });

    if (!selection) return;
    const { x, y, w, h } = selection;
    ctx.strokeStyle = '#00d9ff';
    ctx.lineWidth   = 2;
    ctx.setLineDash([6, 3]);
    ctx.strokeRect(x, y, w, h);
    ctx.fillStyle = 'rgba(0,217,255,0.08)';
    ctx.fillRect(x, y, w, h);

    const sz = 8;
    ctx.setLineDash([]);
    ctx.fillStyle = '#00d9ff';
    [[x, y],[x+w, y],[x, y+h],[x+w, y+h]].forEach(([cx, cy]) => {
      ctx.fillRect(cx - sz/2, cy - sz/2, sz, sz);
    });
  }

  // Mouse events for selection
  selCanvas.style.cursor = 'crosshair';
  selCanvas.addEventListener('mousedown', e => {
    if (!pdfDoc) return;
    isDrawing = true;
    const r = selCanvas.getBoundingClientRect();
    startX = e.clientX - r.left;
    startY = e.clientY - r.top;
    selection = { x: startX, y: startY, w: 0, h: 0 };
  });
  selCanvas.addEventListener('mousemove', e => {
    if (!isDrawing) return;
    const r = selCanvas.getBoundingClientRect();
    const curX = e.clientX - r.left;
    const curY = e.clientY - r.top;
    selection = {
      x: Math.min(startX, curX), y: Math.min(startY, curY),
      w: Math.abs(curX - startX), h: Math.abs(curY - startY),
    };
    drawSelection();
  });
  selCanvas.addEventListener('mouseup', () => {
    isDrawing = false;
    if (selection && (selection.w < 5 || selection.h < 5)) {
      selection = null;
    }
    updateSelInfo();
    drawSelection();
  });
  selCanvas.addEventListener('mouseleave', () => { if (isDrawing) isDrawing = false; });

  const addSelRow = document.createElement('div');
  addSelRow.className = 'btn-row';
  addSelRow.style.marginTop = '12px';
  cardViewer.appendChild(addSelRow);

  const btnAddSelection = document.createElement('button');
  btnAddSelection.className = 'btn btn-primary';
  btnAddSelection.textContent = '➕ Adicionar à Coleção';
  btnAddSelection.onclick = () => {
    if (!pdfDoc)    { toast('Selecione um PDF!', 'error'); return; }
    if (!selection) { toast('Faça uma seleção para adicionar', 'warn'); return; }

    savedSelections.push({
      id: selCounter++,
      pageNum: currentPage,
      rect: {
        x: selection.x,
        y: selection.y,
        w: selection.w,
        h: selection.h,
      },
    });

    renderSavedSelections();
    drawSelection();
    log.add(`Seleção adicionada: pág ${currentPage} (${Math.round(selection.w)}x${Math.round(selection.h)} px)`, 'ok');
    toast('Carimbo adicionado à coleção', 'success');
  };
  addSelRow.appendChild(btnAddSelection);

  const btnClearSelection = document.createElement('button');
  btnClearSelection.className = 'btn btn-ghost';
  btnClearSelection.textContent = 'Limpar Seleção Atual';
  btnClearSelection.onclick = () => {
    selection = null;
    updateSelInfo();
    drawSelection();
  };
  addSelRow.appendChild(btnClearSelection);

  // ── Configurações ──
  const cardCfg = makeCard(parent, '⚙️', 'Configurações de Exportação');

  const cfgRow = document.createElement('div');
  cfgRow.className = 'form-row';
  cardCfg.appendChild(cfgRow);

  // Escala de qualidade
  const scaleG = document.createElement('div');
  scaleG.className = 'form-group';
  scaleG.innerHTML = `
    <label>Escala de qualidade <span id="cb_scale_val" style="color:var(--cyan)">4x</span></label>
    <input type="range" id="cb_scale" min="1" max="6" step="0.5" value="4" />
  `;
  cfgRow.appendChild(scaleG);
  document.addEventListener('input', e => {
    if (e.target.id === 'cb_scale') document.getElementById('cb_scale_val').textContent = e.target.value + 'x';
  });

  // Remover fundo branco
  const bgG = document.createElement('div');
  bgG.className = 'form-group';
  bgG.innerHTML = `
    <label>Remover fundo branco</label>
    <div class="radio-group" style="margin:0">
      <label class="radio-label"><input type="checkbox" id="cb_rm_bg" checked> Ativar remoção de fundo</label>
    </div>
    <div id="cb_thresh_wrap" style="margin-top:10px;">
      <label style="margin-bottom:4px">Limite de branco <span id="cb_thresh_val" style="color:var(--orange)">238</span></label>
      <input type="range" id="cb_thresh" min="180" max="255" step="1" value="238" style="accent-color:var(--orange)" />
    </div>
  `;
  cfgRow.appendChild(bgG);
  document.addEventListener('input', e => {
    if (e.target.id === 'cb_thresh') document.getElementById('cb_thresh_val').textContent = e.target.value;
  });
  document.addEventListener('change', e => {
    if (e.target.id === 'cb_rm_bg') {
      document.getElementById('cb_thresh_wrap').style.display = e.target.checked ? 'block' : 'none';
    }
  });

  const nameInput = formGroup(cardCfg, 'Nome base do arquivo', '<input type="text" id="cb_name" value="carimbo" />', 'cb_name');

  // ── Coleção de seleções ──
  const cardSel = makeCard(parent, '🧩', 'Coleção de Carimbos Selecionados');
  const selTips = document.createElement('div');
  selTips.className = 'carimbo-multi-tip';
  selTips.innerHTML = 'Selecione os carimbos em qualquer página e clique em <strong>Adicionar à Coleção</strong>. Depois exporte tudo em um único ZIP.';
  cardSel.appendChild(selTips);

  const selCount = document.createElement('p');
  selCount.className = 'carimbo-multi-count';
  cardSel.appendChild(selCount);

  const selList = document.createElement('ul');
  selList.className = 'carimbo-multi-list';
  cardSel.appendChild(selList);

  const selBtnRow = document.createElement('div');
  selBtnRow.className = 'btn-row';
  cardSel.appendChild(selBtnRow);

  const btnClearCollection = document.createElement('button');
  btnClearCollection.className = 'btn btn-ghost';
  btnClearCollection.textContent = '🗑️ Limpar Coleção';
  btnClearCollection.onclick = () => {
    savedSelections.length = 0;
    renderSavedSelections();
    drawSelection();
    toast('Coleção limpa', 'warn');
  };
  selBtnRow.appendChild(btnClearCollection);

  function renderSavedSelections() {
    selCount.textContent = `Carimbos salvos: ${savedSelections.length}`;
    selList.innerHTML = '';

    if (!savedSelections.length) {
      const li = document.createElement('li');
      li.className = 'carimbo-multi-empty';
      li.textContent = 'Nenhum carimbo adicionado ainda.';
      selList.appendChild(li);
      return;
    }

    savedSelections.forEach((item, index) => {
      const li = document.createElement('li');
      li.className = 'carimbo-multi-item';
      li.innerHTML = `
        <span>#${String(index + 1).padStart(2, '0')} · Página ${item.pageNum} · ${Math.round(item.rect.w)}x${Math.round(item.rect.h)} px</span>
        <button class="carimbo-multi-rm" title="Remover">✕</button>
      `;
      li.querySelector('.carimbo-multi-rm').onclick = () => {
        const idx = savedSelections.findIndex(sel => sel.id === item.id);
        if (idx !== -1) savedSelections.splice(idx, 1);
        renderSavedSelections();
        drawSelection();
      };
      selList.appendChild(li);
    });
  }
  renderSavedSelections();

  // ── Modo em Lote ──
  const cardLote = makeCard(parent, '📦', 'Exportação em Lote');
  const loteInfo = document.createElement('div');
  loteInfo.style.cssText = 'background:var(--bg);border:1px solid var(--orange);border-radius:8px;padding:14px;margin-bottom:16px;font-size:12px;color:var(--orange);';
  loteInfo.innerHTML = `📋 <strong>Modo Lote:</strong> Aplica a mesma seleção a todas as páginas do PDF atual,
    ou a múltiplos arquivos PDF. Cada página/arquivo gera um PNG separado em um ZIP.`;
  cardLote.appendChild(loteInfo);

  // Múltiplos PDFs em lote
  const batchFiles = [];
  const batchDropLabel = document.createElement('p');
  batchDropLabel.style.cssText = 'font-size:12px;color:var(--text2);margin-bottom:8px;';
  batchDropLabel.textContent = 'PDFs adicionais para lote (opcional — deixe vazio para usar só o arquivo acima):';
  cardLote.appendChild(batchDropLabel);

  const batchUl = makeFileList(cardLote);
  makeDropZone(cardLote, '.pdf', true, files => {
    files.forEach(f => {
      batchFiles.push(f);
      addFileItem(batchUl, f, () => { batchFiles.splice(batchFiles.indexOf(f), 1); });
      log.add(`Lote: ${f.name}`, 'info');
    });
  });

  // Opção: todas as páginas ou só a atual
  const loteMode = document.createElement('div');
  loteMode.className = 'radio-group';
  loteMode.style.marginTop = '12px';
  loteMode.innerHTML = `
    <label class="radio-label"><input type="radio" name="lote_mode" value="current" checked> Só a página atual</label>
    <label class="radio-label"><input type="radio" name="lote_mode" value="all"> Todas as páginas do PDF</label>
  `;
  cardLote.appendChild(loteMode);

  // ── Ação ──
  const cardAct = makeCard(parent, '⚡', 'Ação');
  const prog = makeProgress(cardAct);
  const log  = makeLog(cardAct);

  const btnRow = document.createElement('div');
  btnRow.className = 'btn-row';
  cardAct.appendChild(btnRow);

  // Helper: extrair carimbo de uma página com a seleção atual
  async function extractFromPage(pagePdfDoc, pageNum, rect, scale, removeWhite, threshold) {
    const page = await pagePdfDoc.getPage(pageNum);
    const vp   = page.getViewport({ scale });

    // Renderiza em alta qualidade
    const offCanvas = document.createElement('canvas');
    offCanvas.width  = vp.width;
    offCanvas.height = vp.height;
    await page.render({ canvasContext: offCanvas.getContext('2d'), viewport: vp }).promise;

    // Escala de conversão: displayVP → vp (alta qualidade)
    const sf = scale / DISPLAY_SCALE;
    const sx = Math.round(rect.x * sf);
    const sy = Math.round(rect.y * sf);
    const ex = Math.round((rect.x + rect.w) * sf);
    const ey = Math.round((rect.y + rect.h) * sf);

    const x1 = Math.max(0, Math.min(vp.width - 1, sx));
    const y1 = Math.max(0, Math.min(vp.height - 1, sy));
    const x2 = Math.max(x1 + 1, Math.min(vp.width, ex));
    const y2 = Math.max(y1 + 1, Math.min(vp.height, ey));
    const sw = Math.round(x2 - x1);
    const sh = Math.round(y2 - y1);

    if (sw < 2 || sh < 2) throw new Error('Seleção muito pequena');

    const crop = document.createElement('canvas');
    crop.width  = sw;
    crop.height = sh;
    const cCtx = crop.getContext('2d');
    cCtx.drawImage(offCanvas, x1, y1, sw, sh, 0, 0, sw, sh);

    // Remove fundo branco → transparente
    if (removeWhite) {
      const imgData = cCtx.getImageData(0, 0, sw, sh);
      const d = imgData.data;
      for (let i = 0; i < d.length; i += 4) {
        if (d[i] >= threshold && d[i+1] >= threshold && d[i+2] >= threshold) {
          d[i+3] = 0;
        }
      }
      cCtx.putImageData(imgData, 0, 0);
    }

    return new Promise(res => crop.toBlob(blob => res(blob), 'image/png'));
  }

  // Botão: PNG individual (página atual)
  const btnSingle = document.createElement('button');
  btnSingle.className = 'btn btn-primary';
  btnSingle.innerHTML = '▶ Baixar PNG (página atual)';
  btnSingle.onclick = async () => {
    if (!pdfDoc)    { toast('Selecione um PDF!', 'error'); return; }
    if (!selection) { toast('Faça uma seleção no visualizador!', 'error'); return; }
    btnSingle.disabled = true;
    prog.reset(); log.clear();
    try {
      const scale     = parseFloat(document.getElementById('cb_scale').value)  || 4;
      const removeWh  = document.getElementById('cb_rm_bg').checked;
      const threshold = parseInt(document.getElementById('cb_thresh').value)   || 238;
      const baseName  = document.getElementById('cb_name').value               || 'carimbo';

      log.add(`Extraindo página ${currentPage} em ${scale}x...`, 'info');
      prog.set(30);
      const blob = await extractFromPage(pdfDoc, currentPage, selection, scale, removeWh, threshold);
      prog.set(100);
      downloadBlob(blob, `${baseName}_pag${currentPage}.png`);
      log.add(`✅ PNG exportado! Tamanho: ${fmtSize(blob.size)}`, 'ok');
      toast('Carimbo extraído!', 'success');
    } catch(e) {
      log.add(`❌ ${e.message}`, 'err');
      toast('Erro na extração', 'error');
    } finally { btnSingle.disabled = false; }
  };
  btnRow.appendChild(btnSingle);

  // Botão: salvar coleção de seleções (várias páginas/áreas)
  const btnCollection = document.createElement('button');
  btnCollection.className = 'btn btn-success';
  btnCollection.innerHTML = '💾 Salvar Coleção (ZIP)';
  btnCollection.onclick = async () => {
    if (!pdfDoc) { toast('Selecione um PDF!', 'error'); return; }
    if (!savedSelections.length) { toast('Adicione carimbos à coleção primeiro', 'warn'); return; }

    btnCollection.disabled = true;
    prog.reset();
    log.clear();

    try {
      const scale     = parseFloat(document.getElementById('cb_scale').value)  || 4;
      const removeWh  = document.getElementById('cb_rm_bg').checked;
      const threshold = parseInt(document.getElementById('cb_thresh').value)   || 238;
      const baseName  = document.getElementById('cb_name').value               || 'carimbo';

      const zip = new JSZip();
      const total = savedSelections.length;
      let done = 0;

      log.add(`Exportando ${total} carimbo(s) em alta qualidade (${scale}x)...`, 'info');

      for (const [idx, sel] of savedSelections.entries()) {
        const fileName = `${baseName}_${String(idx + 1).padStart(3, '0')}_pag${String(sel.pageNum).padStart(3, '0')}.png`;
        const blob = await extractFromPage(pdfDoc, sel.pageNum, sel.rect, scale, removeWh, threshold);
        zip.file(fileName, blob);
        done++;
        prog.set(Math.round((done / total) * 95));
        log.add(`✓ ${fileName}`, 'ok');
      }

      const zipBlob = await zip.generateAsync({ type: 'blob' });
      downloadBlob(zipBlob, `${baseName}_multicarimbos.zip`);
      prog.set(100);
      log.add(`✅ ZIP gerado com ${total} carimbo(s)! (${fmtSize(zipBlob.size)})`, 'ok');
      toast('Coleção exportada com sucesso!', 'success');
    } catch(e) {
      log.add(`❌ ${e.message}`, 'err');
      toast('Erro ao exportar coleção', 'error');
    } finally { btnCollection.disabled = false; }
  };
  btnRow.appendChild(btnCollection);

  // Botão: Lote (ZIP)
  const btnLote = document.createElement('button');
  btnLote.className = 'btn btn-magenta';
  btnLote.innerHTML = '📦 Baixar em Lote (ZIP)';
  btnLote.onclick = async () => {
    if (!pdfDoc)    { toast('Selecione um PDF!', 'error'); return; }
    if (!selection) { toast('Faça uma seleção no visualizador!', 'error'); return; }
    btnLote.disabled = true;
    prog.reset(); log.clear();

    try {
      const scale     = parseFloat(document.getElementById('cb_scale').value)  || 4;
      const removeWh  = document.getElementById('cb_rm_bg').checked;
      const threshold = parseInt(document.getElementById('cb_thresh').value)   || 238;
      const baseName  = document.getElementById('cb_name').value               || 'carimbo';
      const loteMode  = document.querySelector('[name="lote_mode"]:checked').value;
      const zip       = new JSZip();
      let total = 0, done = 0;

      // Monta lista de {doc, name}
      const tasks = [];

      if (loteMode === 'all') {
        // Todas as páginas do PDF principal
        for (let p = 1; p <= pageCount; p++) {
          tasks.push({ doc: pdfDoc, pageNum: p, name: `${baseName}_pag${String(p).padStart(3,'0')}.png` });
        }
      } else {
        tasks.push({ doc: pdfDoc, pageNum: currentPage, name: `${baseName}_pag${currentPage}.png` });
      }

      // PDFs adicionais (lote externo) — todas as páginas de cada um
      for (const f of batchFiles) {
        const buf = await PDFTools.readFile(f);
        const doc = await pdfjsLib.getDocument({ data: buf }).promise;
        const basePdf = f.name.replace('.pdf','');
        for (let p = 1; p <= doc.numPages; p++) {
          tasks.push({ doc, pageNum: p, name: `${basePdf}_pag${String(p).padStart(3,'0')}.png` });
        }
      }

      total = tasks.length;
      log.add(`Exportando ${total} imagem(ns)...`, 'info');

      for (const t of tasks) {
        log.add(`Processando: ${t.name}`, 'info');
        const blob = await extractFromPage(t.doc, t.pageNum, selection, scale, removeWh, threshold);
        zip.file(t.name, blob);
        done++;
        prog.set(Math.round((done / total) * 95));
      }

      const zipBlob = await zip.generateAsync({ type: 'blob' });
      downloadBlob(zipBlob, `${baseName}_lote.zip`);
      prog.set(100);
      log.add(`✅ ZIP com ${total} PNG(s) baixado! (${fmtSize(zipBlob.size)})`, 'ok');
      toast('Lote exportado com sucesso!', 'success');
    } catch(e) {
      log.add(`❌ ${e.message}`, 'err');
      toast('Erro no lote', 'error');
    } finally { btnLote.disabled = false; }
  };
  btnRow.appendChild(btnLote);

  log.add('Selecione áreas em qualquer página e use "Adicionar à Coleção" para salvar vários carimbos.', 'info');
}

/* ══════════════════════════════
   12. TRANSCREVER TEXTOS ESCANEADOS
══════════════════════════════ */
function buildTranscrever(parent) {
  makeHeader(parent, '🧠', 'TRANSCREVER TEXTOS ESCANEADOS');

  const files = [];
  let latestResults = [];
  let hasRecognizedText = false;

  const cardFiles = makeCard(parent, '📚', 'Arquivos para OCR');

  const note = document.createElement('div');
  note.className = 'ocr-note';
  note.innerHTML = `
    <strong>OCR para scans:</strong> envie PDFs escaneados ou imagens e o sistema fará a transcrição no navegador.
    No primeiro uso, o idioma OCR pode levar alguns segundos para baixar e inicializar.
  `;
  cardFiles.appendChild(note);

  const ul = makeFileList(cardFiles);
  makeDropZone(cardFiles, '.pdf,image/*', true, newFiles => {
    const validFiles = newFiles.filter(file => PDFTools.isPdfFile(file) || PDFTools.isImageFile(file));
    if (!validFiles.length) {
      toast('Adicione PDFs ou imagens válidos', 'warn');
      return;
    }

    validFiles.forEach(file => {
      const alreadyAdded = files.some(existing => (
        existing.name === file.name &&
        existing.size === file.size &&
        existing.lastModified === file.lastModified
      ));

      if (alreadyAdded) return;
      files.push(file);
      addFileItem(ul, file, () => {
        const index = files.indexOf(file);
        if (index !== -1) files.splice(index, 1);
        log.add(`Removido: ${file.name}`, 'warn');
      });
      log.add(`Adicionado: ${file.name}`, 'info');
    });
  });

  const cardCfg = makeCard(parent, '⚙️', 'Configurações de OCR');
  const row = document.createElement('div');
  row.className = 'form-row';
  cardCfg.appendChild(row);

  const profileSelect = formGroup(
    row,
    'Perfil OCR',
    `
      <select id="ocr_profile">
        <option value="documento" selected>Documento</option>
        <option value="nota_fiscal">Nota fiscal</option>
        <option value="foto_celular">Foto de celular</option>
      </select>
    `,
    'ocr_profile'
  );

  const langSelect = formGroup(
    row,
    'Idioma principal',
    `
      <select id="ocr_lang">
        <option value="por" selected>Português</option>
        <option value="eng">English</option>
        <option value="spa">Español</option>
      </select>
    `,
    'ocr_lang'
  );

  const scaleGroup = document.createElement('div');
  scaleGroup.className = 'form-group';
  scaleGroup.innerHTML = `
    <label>Escala para OCR <span class="ocr-inline-value">2.2x</span></label>
    <input type="range" min="1" max="4" step="0.2" value="2.2" />
  `;
  row.appendChild(scaleGroup);
  const scaleInput = scaleGroup.querySelector('input');
  const scaleValue = scaleGroup.querySelector('.ocr-inline-value');
  scaleInput.addEventListener('input', () => {
    scaleValue.textContent = scaleInput.value + 'x';
  });

  const keepGroup = document.createElement('div');
  keepGroup.className = 'form-group';
  keepGroup.innerHTML = `
    <label>Formato de saída</label>
    <div class="check-group ocr-checks">
      <label class="check-label"><input type="checkbox" checked /> Preservar quebras de linha</label>
    </div>
  `;
  row.appendChild(keepGroup);
  const keepBreaksInput = keepGroup.querySelector('input');

  const profileHint = document.createElement('div');
  profileHint.className = 'ocr-profile-hint';
  cardCfg.appendChild(profileHint);

  const pagesInput = formGroup(
    cardCfg,
    'Páginas do PDF (opcional)',
    '<input type="text" id="ocr_pages" placeholder="1,3,5-8" />',
    'ocr_pages'
  );

  const outNameInput = formGroup(
    cardCfg,
    'Nome base de saída',
    '<input type="text" id="ocr_name" value="transcricao_scan" />',
    'ocr_name'
  );

  const cardAct = makeCard(parent, '⚡', 'Ação');
  const statusLine = document.createElement('div');
  statusLine.className = 'ocr-status';
  statusLine.textContent = 'Pronto para transcrever PDFs e imagens escaneadas.';
  cardAct.appendChild(statusLine);

  const prog = makeProgress(cardAct);
  const log  = makeLog(cardAct);

  const btnRow = document.createElement('div');
  btnRow.className = 'btn-row';
  cardAct.appendChild(btnRow);

  const cardOut = makeCard(parent, '📝', 'Texto Transcrito');
  const stats = document.createElement('div');
  stats.className = 'ocr-stats';
  cardOut.appendChild(stats);

  const output = document.createElement('textarea');
  output.className = 'ocr-output';
  output.placeholder = 'O texto reconhecido aparecerá aqui...';
  output.spellcheck = false;
  cardOut.appendChild(output);

  function humanizeOCRStatus(status) {
    const labels = {
      'loading tesseract core': 'Carregando motor OCR',
      'initializing tesseract': 'Inicializando OCR',
      'loading language traineddata': 'Baixando idioma OCR',
      'initializing api': 'Inicializando API OCR',
      'recognizing text': 'Reconhecendo texto',
    };
    return labels[status] || status;
  }

  function renderStats(results = []) {
    const recognizedItems = results.filter(result => result.text).length;
    const charCount = results.reduce((sum, result) => sum + (result.text ? result.text.length : 0), 0);
    const confidences = results
      .map(result => result.confidence)
      .filter(confidence => typeof confidence === 'number');
    const avgConfidence = confidences.length
      ? `${Math.round(confidences.reduce((sum, value) => sum + value, 0) / confidences.length)}%`
      : '—';

    stats.innerHTML = `
      <div class="ocr-stat"><strong>${results.length}</strong><span>itens processados</span></div>
      <div class="ocr-stat"><strong>${recognizedItems}</strong><span>com texto detectado</span></div>
      <div class="ocr-stat"><strong>${charCount}</strong><span>caracteres</span></div>
      <div class="ocr-stat"><strong>${avgConfidence}</strong><span>confiança média</span></div>
    `;
  }

  function updateButtons() {
    const hasOutput = hasRecognizedText && output.value.trim().length > 0;
    btnCopy.disabled = !hasOutput;
    btnDownload.disabled = !hasOutput;
    btnDocx.disabled = !hasOutput;
    btnClear.disabled = !output.value.trim().length && !latestResults.length;
  }

  function outputBaseName() {
    return (outNameInput.value || 'transcricao_scan')
      .trim()
      .replace(/\.(txt|docx)$/i, '') || 'transcricao_scan';
  }

  function syncProfileHint() {
    const profile = PDFTools.getOCRProfile(profileSelect.value);
    scaleInput.value = String(profile.defaultScale);
    scaleValue.textContent = profile.defaultScale + 'x';
    profileHint.innerHTML = `
      <strong>${profile.name}:</strong> ${profile.description}
    `;
  }

  profileSelect.addEventListener('change', syncProfileHint);
  syncProfileHint();

  function applyResults(results) {
    latestResults = results;
    hasRecognizedText = results.some(result => result.text);
    const formatted = PDFTools.formatOCRResults(results);
    output.value = formatted || 'Nenhum texto identificado nos arquivos enviados.';
    renderStats(results);
    updateButtons();
  }

  const btnRun = document.createElement('button');
  btnRun.className = 'btn btn-primary';
  btnRun.innerHTML = '▶ Transcrever';
  btnRun.onclick = async () => {
    if (!files.length) {
      toast('Adicione ao menos um PDF ou imagem', 'error');
      return;
    }
    if (typeof Tesseract === 'undefined') {
      toast('Tesseract.js não carregado', 'error');
      return;
    }

    btnRun.disabled = true;
    hasRecognizedText = false;
    latestResults = [];
    output.value = '';
    prog.reset();
    log.clear();
    renderStats([]);
    updateButtons();
    statusLine.textContent = 'Preparando OCR...';

    try {
      const results = await PDFTools.transcribeScans(files, {
        profile: profileSelect.value,
        lang: langSelect.value,
        scale: parseFloat(scaleInput.value) || 2.2,
        pageRanges: pagesInput.value,
        preserveLineBreaks: keepBreaksInput.checked,
      }, {
        onStatus(status, task) {
          statusLine.textContent = task
            ? `${humanizeOCRStatus(status)} · ${task.label}`
            : humanizeOCRStatus(status);
        },
        onProgress(percent) {
          prog.set(percent);
        },
        onTaskStart(task, index, total) {
          log.add(`OCR ${index + 1}/${total}: ${task.label}`, 'info');
        },
        onTaskComplete(task, result) {
          const chars = result.text ? result.text.length : 0;
          const conf = typeof result.confidence === 'number'
            ? ` · confiança ${result.confidence}%`
            : '';
          log.add(
            `${result.text ? '✓' : '⚠'} ${task.label} · ${chars} caracteres${conf}`,
            result.text ? 'ok' : 'warn'
          );
        },
      });

      applyResults(results);
      if (hasRecognizedText) {
        statusLine.textContent = `Transcrição concluída em ${results.length} item(ns).`;
        toast('Transcrição concluída!', 'success');
      } else {
        statusLine.textContent = 'OCR finalizado sem texto detectado.';
        toast('Nenhum texto identificado', 'warn');
      }
    } catch (e) {
      statusLine.textContent = 'Falha na transcrição.';
      log.add(`❌ ${e.message}`, 'err');
      toast('Erro na transcrição', 'error');
    } finally {
      btnRun.disabled = false;
      updateButtons();
    }
  };
  btnRow.appendChild(btnRun);

  const btnCopy = document.createElement('button');
  btnCopy.className = 'btn btn-ghost';
  btnCopy.innerHTML = '📋 Copiar Texto';
  btnCopy.onclick = async () => {
    try {
      await copyTextToClipboard(output.value);
      toast('Texto copiado!', 'success');
    } catch (e) {
      toast(e.message || 'Não foi possível copiar', 'error');
    }
  };
  btnRow.appendChild(btnCopy);

  const btnDownload = document.createElement('button');
  btnDownload.className = 'btn btn-success';
  btnDownload.innerHTML = '💾 Baixar TXT';
  btnDownload.onclick = () => {
    const blob = new Blob([output.value], { type: 'text/plain;charset=utf-8' });
    downloadBlob(blob, `${outputBaseName()}.txt`);
    toast('TXT baixado!', 'success');
  };
  btnRow.appendChild(btnDownload);

  const btnDocx = document.createElement('button');
  btnDocx.className = 'btn btn-purple';
  btnDocx.innerHTML = '📄 Baixar DOCX';
  btnDocx.onclick = async () => {
    if (typeof docx === 'undefined') {
      toast('Biblioteca DOCX não carregada', 'error');
      return;
    }

    try {
      const blob = await PDFTools.buildOCRDocx(latestResults, {
        profile: profileSelect.value,
        lang: langSelect.value,
      });
      downloadBlob(blob, `${outputBaseName()}.docx`);
      toast('DOCX baixado!', 'success');
    } catch (e) {
      toast(e.message || 'Erro ao gerar DOCX', 'error');
    }
  };
  btnRow.appendChild(btnDocx);

  const btnClear = document.createElement('button');
  btnClear.className = 'btn btn-ghost';
  btnClear.innerHTML = '✕ Limpar';
  btnClear.onclick = () => {
    latestResults = [];
    hasRecognizedText = false;
    output.value = '';
    prog.reset();
    renderStats([]);
    statusLine.textContent = 'Resultado limpo. Pronto para nova transcrição.';
    updateButtons();
  };
  btnRow.appendChild(btnClear);

  output.addEventListener('input', updateButtons);
  renderStats([]);
  updateButtons();
  log.add('Envie scans em PDF ou imagem e clique em Transcrever.', 'info');
}
