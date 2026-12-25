// ==UserScript==
// @name         MediaFire Batch Downloader — Baixar arquivos selecionados em lote
// @namespace    https://local.tools/mediafire-batch-download
// @version      1.1.0
// @description  Marque vários arquivos de uma pasta do MediaFire e baixe todos de uma vez / Batch download selected files from a MediaFire folder / Пакетная загрузка выбранных файлов из папки MediaFire
// @author       OpenCode
// @license      MIT
// @contributionURL     https://xkhalahari.github.io/apoio/
// @contributionAmount  R$ 5,00
// @homepageURL  https://github.com/xkhalahari/mediafire-batch-download
// @downloadURL  https://raw.githubusercontent.com/xkhalahari/mediafire-batch-download/main/mediafire-baixar-selecionados.user.js
// @updateURL    https://raw.githubusercontent.com/xkhalahari/mediafire-batch-download/main/mediafire-baixar-selecionados.user.js
// @match        https://www.mediafire.com/folder/*
// @match        https://mediafire.com/folder/*
// @match        https://www.mediafire.com/file/*
// @match        https://www.mediafire.com/file_premium/*
// @match        https://www.mediafire.com/download/*
// @run-at       document-idle
// @grant        GM_addStyle
// @grant        GM_getValue
// @grant        GM_setValue
// @noframes
// ==/UserScript==

(function () {
  'use strict';

  // ---------------------------------------------------------------------------
  // Configuração
  // ---------------------------------------------------------------------------
  const CFG = {
    chunkSize: 1000,          // itens por requisição na API da pasta
    defaultDelayMs: 2500,     // intervalo entre um download e outro
    maxSubfolderDepth: 4,     // profundidade máxima ao incluir subpastas
    tabFallbackTimeoutMs: 45000
  };

  const DIRECT_HOST_RE = /^https?:\/\/download\d+\.mediafire\.com\//i;
  const AUTO_MARKER = '#mfautodl=1';

  let panel = null;
  let allFiles = [];          // { name, size, href, quickkey }
  let rowEntries = [];        // { file, row, checkbox }
  let loading = false;
  let running = false;
  let abortRequested = false;

  const delayMs = () => {
    const v = Number(GM_getValue('mf_batch_delay', CFG.defaultDelayMs));
    return Number.isFinite(v) && v >= 500 ? Math.min(v, 30000) : CFG.defaultDelayMs;
  };
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));

  // ---------------------------------------------------------------------------
  // Estilo
  // ---------------------------------------------------------------------------
  GM_addStyle(`
    #mf-batch-panel {
      position: fixed; right: 18px; bottom: 18px; width: 470px; max-width: calc(100vw - 36px);
      z-index: 2147483000; background: #1b2130; color: #e8edf7;
      border: 1px solid #38435c; border-radius: 12px;
      box-shadow: 0 12px 40px rgba(0,0,0,.55);
      font: 13px/1.4 -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
      display: flex; flex-direction: column; overflow: hidden;
    }
    #mf-batch-panel * { box-sizing: border-box; }
    #mf-batch-panel.mf-collapsed > .mf-body,
    #mf-batch-panel.mf-collapsed > .mf-footer { display: none; }
    .mf-head {
      display: flex; align-items: center; gap: 8px; padding: 10px 12px;
      background: #252e42; border-bottom: 1px solid #38435c; font-weight: 700;
    }
    .mf-head .mf-title { flex: 1; }
    .mf-head button {
      background: transparent; border: 0; color: #aab6cf; cursor: pointer;
      font-size: 16px; line-height: 1; padding: 2px 6px; border-radius: 4px;
    }
    .mf-head button:hover { background: #36425c; color: #fff; }
    .mf-body { padding: 10px 12px; }
    .mf-note {
      background: #2b3449; border-left: 3px solid #f0b429; color: #d7deeb;
      padding: 7px 9px; border-radius: 4px; font-size: 11.5px; margin-bottom: 10px;
    }
    .mf-toolbar { display: flex; gap: 6px; flex-wrap: wrap; align-items: center; margin-bottom: 8px; }
    .mf-toolbar input[type="search"], .mf-toolbar input[type="number"] {
      background: #121724; color: #e8edf7; border: 1px solid #3b4660;
      border-radius: 6px; padding: 5px 8px; font-size: 12px; outline: none;
    }
    .mf-toolbar input[type="search"] { flex: 1; min-width: 130px; }
    .mf-toolbar input[type="number"] { width: 68px; }
    .mf-toolbar label { display: inline-flex; align-items: center; gap: 5px; font-size: 12px; cursor: pointer; }
    #mf-batch-panel button.mf-btn {
      background: #313c54; color: #e8edf7; border: 1px solid #465371;
      border-radius: 6px; padding: 5px 9px; cursor: pointer; font-size: 12px;
    }
    #mf-batch-panel button.mf-btn:hover:not(:disabled) { background: #3e4b67; }
    #mf-batch-panel button.mf-btn:disabled { opacity: .5; cursor: not-allowed; }
    #mf-batch-panel button.mf-primary {
      background: #22c55e; border-color: #22c55e; color: #082313; font-weight: 700; flex: 1;
    }
    #mf-batch-panel button.mf-primary:hover:not(:disabled) { background: #34d671; }
    #mf-batch-panel button.mf-danger {
      background: #dc2626; border-color: #dc2626; color: #fff; font-weight: 700;
    }
    .mf-list {
      max-height: 44vh; overflow-y: auto; border: 1px solid #354059;
      border-radius: 6px; background: #141a27;
    }
    .mf-row {
      display: flex; align-items: center; gap: 8px; padding: 6px 8px;
      border-bottom: 1px solid #232c3f; cursor: pointer;
    }
    .mf-row:last-child { border-bottom: 0; }
    .mf-row:hover { background: #1e273a; }
    .mf-row input[type="checkbox"] { width: 15px; height: 15px; flex: 0 0 auto; cursor: pointer; accent-color: #22c55e; }
    .mf-row .mf-name { flex: 1; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .mf-row .mf-size { color: #8c9ab5; font-size: 11px; flex: 0 0 auto; }
    .mf-empty { padding: 18px; text-align: center; color: #8c9ab5; }
    .mf-footer {
      padding: 9px 12px 11px; border-top: 1px solid #38435c;
      display: flex; flex-direction: column; gap: 7px; background: #1f2738;
    }
    .mf-actions { display: flex; gap: 7px; align-items: center; }
    .mf-status { font-size: 11.5px; color: #a9b6d0; min-height: 16px; }
    .mf-log {
      max-height: 74px; overflow-y: auto; font-size: 11px; color: #94a3bd;
      background: #141a27; border: 1px solid #303a52; border-radius: 5px;
      padding: 5px 7px; display: none;
    }
    .mf-log.mf-show { display: block; }
    .mf-log div { padding: 1px 0; }
    .mf-log .mf-err { color: #f87171; }
    .mf-log .mf-ok { color: #4ade80; }
  `);

  // ---------------------------------------------------------------------------
  // Aba individual aberta pelo script (fallback): clica no botão e fecha
  // ---------------------------------------------------------------------------
  function handleAutoFilePage() {
    if (location.hash !== AUTO_MARKER) return;

    let triggered = false;
    const closeLater = () => setTimeout(() => { try { window.close(); } catch (_) {} }, 4000);

    const tryTrigger = () => {
      if (triggered) return;
      const btn =
        document.querySelector('#downloadButton') ||
        document.querySelector('.download_link .input') ||
        document.querySelector('a[aria-label="Download file"]');
      if (!btn) return;

      const href = btn.getAttribute('href');
      triggered = true;
      if (href && DIRECT_HOST_RE.test(href)) {
        location.replace(href);
      } else {
        btn.click();
      }
      closeLater();
    };

    const obs = new MutationObserver(tryTrigger);
    obs.observe(document.documentElement, { childList: true, subtree: true });
    tryTrigger();
    setTimeout(() => obs.disconnect(), CFG.tabFallbackTimeoutMs);
  }

  // ---------------------------------------------------------------------------
  // Utilitários
  // ---------------------------------------------------------------------------
  function formatSize(bytes) {
    const n = Number(bytes);
    if (!Number.isFinite(n) || n <= 0) return '';
    const units = ['B', 'KB', 'MB', 'GB', 'TB'];
    let i = 0, v = n;
    while (v >= 1024 && i < units.length - 1) { v /= 1024; i++; }
    return `${v.toFixed(v >= 100 || i === 0 ? 0 : 1)} ${units[i]}`;
  }

  function log(msg, kind) {
    const box = panel && panel.querySelector('.mf-log');
    if (!box) return;
    box.classList.add('mf-show');
    const line = document.createElement('div');
    if (kind) line.className = kind;
    line.textContent = `[${new Date().toLocaleTimeString('pt-BR')}] ${msg}`;
    box.appendChild(line);
    box.scrollTop = box.scrollHeight;
  }

  function setStatus(msg) {
    const el = panel && panel.querySelector('.mf-status');
    if (el) el.textContent = msg;
  }

  function getFolderKeyFromUrl() {
    const parts = location.pathname.split('/').filter(Boolean);
    // /folder/<key>...
    if (parts[0] === 'folder' && parts[1]) return parts[1];
    return null;
  }

  async function apiGet(endpoint, params) {
    const qs = new URLSearchParams({ ...params, response_format: 'json' });
    const res = await fetch(`/api/1.4/${endpoint}?${qs.toString()}`, {
      credentials: 'include',
      headers: { 'X-Requested-With': 'XMLHttpRequest' }
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const json = await res.json();
    const resp = json && json.response;
    if (!resp || resp.result !== 'Success') {
      throw new Error((resp && resp.message) || 'resposta inválida da API');
    }
    return resp;
  }

  // Lista arquivos de uma pasta via API interna do MediaFire (paginação inclusa)
  async function fetchFolderFiles(folderKey) {
    const found = [];
    const seenKeys = new Set();

    for (let chunk = 1; chunk <= 100; chunk++) {
      const resp = await apiGet('folder/get_content.php', {
        content_type: 'files',
        filter: 'all',
        order_by: 'name',
        order_direction: 'asc',
        chunk: String(chunk),
        chunk_size: String(CFG.chunkSize),
        version: '1.5',
        folder_key: folderKey
      });

      const files = (resp.folder_content && resp.folder_content.files) || [];
      let added = 0;
      for (const f of files) {
        const href = f.links && (f.links.normal_download || f.links.view);
        const key = f.quickkey || href;
        if (!href || !key || seenKeys.has(key)) continue;
        seenKeys.add(key);
        found.push({
          name: f.filename || 'Sem nome',
          size: f.size || 0,
          href,
          quickkey: f.quickkey || ''
        });
        added++;
      }
      if (added === 0 || files.length < CFG.chunkSize) break;
    }
    return found;
  }

  // Lista subpastas de uma pasta
  async function fetchSubfolders(folderKey) {
    const resp = await apiGet('folder/get_content.php', {
      content_type: 'folders',
      chunk: '1',
      chunk_size: '1000',
      version: '1.5',
      folder_key: folderKey
    });
    const folders = (resp.folder_content && resp.folder_content.folders) || [];
    return folders.map((f) => f.folderkey).filter(Boolean);
  }

  // Fallback: ler a lista já renderizada na página se a API falhar
  function scrapeVisibleFiles() {
    const items = document.querySelectorAll('#main_list li, .file-list li, li[id^="file"]');
    const out = [];
    const seen = new Set();
    items.forEach((li) => {
      const a = li.querySelector('a[href*="/file/"], a[href*="/file_premium/"]');
      if (!a) return;
      const href = a.href;
      if (seen.has(href)) return;
      seen.add(href);
      const nameNode = li.querySelector('.filename, .name, [title]');
      let name = (nameNode && (nameNode.getAttribute('title') || nameNode.textContent)) || a.textContent || '';
      name = name.trim();
      if (!name) {
        const seg = href.split('/').filter(Boolean).pop() || 'Arquivo';
        name = decodeURIComponent(seg);
      }
      out.push({ name, size: 0, href, quickkey: '' });
    });
    return out;
  }

  async function loadAll(includeSubfolders) {
    if (loading || running) return;
    const rootKey = getFolderKeyFromUrl();
    if (!rootKey) return;

    loading = true;
    updateButtons();
    setStatus('Carregando lista de arquivos...');
    const collected = [];
    const seen = new Set();
    const visitedFolders = new Set();

    const addUnique = (list) => {
      for (const f of list) {
        const id = f.quickkey || f.href;
        if (seen.has(id)) continue;
        seen.add(id);
        collected.push(f);
      }
    };

    const visit = async (key, depth) => {
      if (visitedFolders.has(key)) return;
      visitedFolders.add(key);
      addUnique(await fetchFolderFiles(key));
      if (includeSubfolders && depth < CFG.maxSubfolderDepth) {
        const subs = await fetchSubfolders(key);
        for (const sub of subs) {
          setStatus(`Carregando subpastas... (${visitedFolders.size} pastas, ${collected.length} arquivos)`);
          await visit(sub, depth + 1);
        }
      }
    };

    try {
      await visit(rootKey, 0);
    } catch (err) {
      console.warn('[MF Lote] API falhou, usando lista da página:', err);
      log('API indisponível; lendo arquivos visíveis na página.', 'mf-err');
      addUnique(scrapeVisibleFiles());
    }

    allFiles = collected;
    loading = false;
    renderList();
    setStatus(`${allFiles.length} arquivo(s) encontrado(s). Selecione os que deseja baixar.`);
    log(`Lista carregada: ${allFiles.length} arquivo(s).`);
  }

  // ---------------------------------------------------------------------------
  // Resolução do link direto e disparo do download
  // ---------------------------------------------------------------------------
  function extractDirectUrl(html) {
    const text = html.replace(/&amp;/g, '&');
    const patterns = [
      /<a[^>]+id=["']downloadButton["'][^>]+href=["']([^"']+)["']/i,
      /<a[^>]+href=["']([^"']+)["'][^>]+id=["']downloadButton["']/i,
      /aria-label=["']Download file["']\s+href=["']([^"']+)["']/i,
      /href=["']([^"']+)["'][^>]+aria-label=["']Download file["']/i,
      /\bkNO\s*=\s*["'](https?:\/\/[^"']+)["']/i,
      /["'](https?:\/\/download\d+\.mediafire\.com\/[^"'\s<>]+)["']/i
    ];
    for (const re of patterns) {
      const m = text.match(re);
      if (m && DIRECT_HOST_RE.test(m[1])) return m[1];
    }
    return null;
  }

  async function resolveDirectUrl(file) {
    const res = await fetch(file.href, { credentials: 'include' });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const html = await res.text();
    const direct = extractDirectUrl(html);
    if (direct) return direct;

    // Página redirecionou direto para o host de download
    if (DIRECT_HOST_RE.test(res.url)) return res.url;
    return null;
  }

  function triggerDownload(url, name) {
    const a = document.createElement('a');
    a.href = url;
    a.download = name;
    a.rel = 'noopener';
    a.style.display = 'none';
    document.body.appendChild(a);
    a.click();
    setTimeout(() => a.remove(), 1000);
  }

  function openFallbackTab(file) {
    const url = file.href + (file.href.includes('#') ? '&mfautodl=1' : AUTO_MARKER);
    const w = window.open(url, '_blank');
    if (!w) throw new Error('pop-up bloqueado (permita pop-ups para o MediaFire)');
  }

  async function startDownloads() {
    if (running || loading) return;
    const selected = rowEntries.filter((e) => e.checkbox.checked).map((e) => e.file);
    if (!selected.length) {
      setStatus('Marque pelo menos um arquivo antes de começar.');
      return;
    }

    running = true;
    abortRequested = false;
    updateButtons();
    log(`Iniciando ${selected.length} download(s).`);

    let ok = 0;
    const delay = delayMs();

    for (let i = 0; i < selected.length; i++) {
      if (abortRequested) break;
      const file = selected[i];
      setStatus(`Baixando ${i + 1}/${selected.length}: ${file.name}`);
      try {
        const direct = await resolveDirectUrl(file);
        if (abortRequested) break;
        if (direct) {
          triggerDownload(direct, file.name);
        } else {
          openFallbackTab(file);
          log(`Aba aberta para resolver: ${file.name}`);
        }
        ok++;
        log(`OK (${i + 1}/${selected.length}): ${file.name}`, 'mf-ok');
      } catch (err) {
        log(`Falha: ${file.name} — ${err.message}`, 'mf-err');
      }

      if (i < selected.length - 1 && !abortRequested) await wait(delay);
    }

    running = false;
    updateButtons();
    setStatus(abortRequested
      ? `Interrompido. ${ok} de ${selected.length} enviado(s).`
      : `Concluído: ${ok} de ${selected.length} arquivo(s) enviado(s) ao navegador.`);
    log(abortRequested ? 'Processo interrompido pelo usuário.' : 'Fim do lote.');
  }

  // ---------------------------------------------------------------------------
  // Interface
  // ---------------------------------------------------------------------------
  function updateButtons() {
    if (!panel) return;
    const downloadBtn = panel.querySelector('.mf-primary');
    const stopBtn = panel.querySelector('.mf-danger');
    const count = rowEntries.filter((e) => e.checkbox.checked).length;
    downloadBtn.disabled = running || loading || count === 0;
    downloadBtn.textContent = `⬇ Baixar selecionados (${count})`;
    stopBtn.style.display = running ? '' : 'none';
    panel.querySelectorAll('.mf-reload, .mf-subfolders').forEach((el) => { el.disabled = running || loading; });
  }

  function renderList() {
    if (!panel) return;
    const list = panel.querySelector('.mf-list');
    list.textContent = '';
    rowEntries = [];
    const frag = document.createDocumentFragment();

    if (!allFiles.length) {
      const empty = document.createElement('div');
      empty.className = 'mf-empty';
      empty.textContent = 'Nenhum arquivo encontrado.';
      frag.appendChild(empty);
    } else {
      allFiles.forEach((file) => {
        const row = document.createElement('div');
        row.className = 'mf-row';

        const cb = document.createElement('input');
        cb.type = 'checkbox';
        cb.checked = true;
        cb.addEventListener('change', updateButtons);

        const name = document.createElement('span');
        name.className = 'mf-name';
        name.textContent = file.name;
        name.title = file.name;

        row.appendChild(cb);
        row.appendChild(name);

        if (file.size) {
          const size = document.createElement('span');
          size.className = 'mf-size';
          size.textContent = formatSize(file.size);
          row.appendChild(size);
        }

        row.addEventListener('click', (e) => {
          if (e.target !== cb) { cb.checked = !cb.checked; updateButtons(); }
        });

        frag.appendChild(row);
        rowEntries.push({ file, row, checkbox: cb });
      });
    }

    list.appendChild(frag);
    applyFilter();
    updateButtons();
  }

  function applyFilter() {
    if (!panel) return;
    const q = panel.querySelector('.mf-search').value.trim().toLowerCase();
    rowEntries.forEach((e) => {
      e.row.style.display = !q || e.file.name.toLowerCase().includes(q) ? '' : 'none';
    });
  }

  function setAllChecked(value) {
    rowEntries.forEach((e) => { e.checkbox.checked = value; });
    updateButtons();
  }

  function createPanel() {
    panel = document.createElement('div');
    panel.id = 'mf-batch-panel';
    panel.innerHTML = `
      <div class="mf-head">
        <span class="mf-title">📦 MediaFire — Download em lote</span>
        <button class="mf-collapse" title="Recolher/expandir">–</button>
        <button class="mf-close" title="Fechar">×</button>
      </div>
      <div class="mf-body">
        <div class="mf-note">
          Se o navegador bloquear downloads múltiplos, permita em:
          <b>Configurações → Privacidade e segurança → Configurações de sites → Downloads automáticos → Permitir</b>
          (e permita pop-ups para o MediaFire).
        </div>
        <div class="mf-toolbar">
          <input class="mf-search" type="search" placeholder="Filtrar arquivos...">
          <button class="mf-btn mf-all">Todos</button>
          <button class="mf-btn mf-none">Nenhum</button>
          <button class="mf-btn mf-invert">Inverter</button>
        </div>
        <div class="mf-toolbar">
          <label><input class="mf-subfolders" type="checkbox"> Incluir subpastas</label>
          <button class="mf-btn mf-reload">Recarregar</button>
          <span style="flex:1"></span>
          <label title="Intervalo entre downloads (ms)">Atraso
            <input class="mf-delay" type="number" min="500" max="30000" step="500"> ms
          </label>
        </div>
        <div class="mf-list"></div>
      </div>
      <div class="mf-footer">
        <div class="mf-status"></div>
        <div class="mf-actions">
          <button class="mf-btn mf-primary">⬇ Baixar selecionados (0)</button>
          <button class="mf-btn mf-danger" style="display:none">Parar</button>
        </div>
        <div class="mf-log"></div>
      </div>
    `;

    document.body.appendChild(panel);

    panel.querySelector('.mf-collapse').addEventListener('click', () => {
      panel.classList.toggle('mf-collapsed');
      panel.querySelector('.mf-collapse').textContent = panel.classList.contains('mf-collapsed') ? '+' : '–';
    });
    panel.querySelector('.mf-close').addEventListener('click', () => {
      abortRequested = true;
      panel.remove();
      panel = null;
    });
    panel.querySelector('.mf-search').addEventListener('input', applyFilter);
    panel.querySelector('.mf-all').addEventListener('click', () => setAllChecked(true));
    panel.querySelector('.mf-none').addEventListener('click', () => setAllChecked(false));
    panel.querySelector('.mf-invert').addEventListener('click', () => {
      rowEntries.forEach((e) => { e.checkbox.checked = !e.checkbox.checked; });
      updateButtons();
    });

    const delayInput = panel.querySelector('.mf-delay');
    delayInput.value = String(delayMs());
    delayInput.addEventListener('change', () => {
      const v = Math.max(500, Math.min(30000, Number(delayInput.value) || CFG.defaultDelayMs));
      delayInput.value = String(v);
      GM_setValue('mf_batch_delay', v);
    });

    const subCb = panel.querySelector('.mf-subfolders');
    panel.querySelector('.mf-reload').addEventListener('click', () => loadAll(subCb.checked));
    subCb.addEventListener('change', () => loadAll(subCb.checked));

    panel.querySelector('.mf-primary').addEventListener('click', startDownloads);
    panel.querySelector('.mf-danger').addEventListener('click', () => {
      abortRequested = true;
      setStatus('Interrompendo após o arquivo atual...');
    });
  }

  // ---------------------------------------------------------------------------
  // Início
  // ---------------------------------------------------------------------------
  if (location.pathname.includes('/folder/')) {
    if (!document.getElementById('mf-batch-panel')) {
      createPanel();
      loadAll(false);
    }
  } else {
    handleAutoFilePage();
  }
})();
