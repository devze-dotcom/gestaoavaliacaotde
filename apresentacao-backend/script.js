(function () {
  'use strict';

  const DATA = window.BACKEND_DOCS_DATA;
  if (!DATA) {
    document.getElementById('mainStage').innerHTML =
      '<div class="panel"><div class="panel-body">Erro: data.js não encontrado.</div></div>';
    return;
  }

  // Índices rápidos em memória
  const layerMap = Object.fromEntries(DATA.layers.map((l) => [l.id, l]));
  const classMap = Object.fromEntries(DATA.classes.map((c) => [c.name, c]));
  const methodMap = {};
  for (const cls of DATA.classes) {
    for (const m of cls.methods) {
      methodMap[m.id] = { method: m, cls };
    }
  }

  // Estado da aplicação
  const state = {
    view: 'home', // 'home' | 'architecture' | 'endpoints' | 'layer' | 'class' | 'method'
    layerId: null,
    className: null,
    methodId: null,
    classTab: 'business', // 'business' | 'private' | 'constructors' | 'source'
    endpointFilterVerb: 'ALL',
    endpointFilterText: '',
    expandedLayers: new Set(['controller', 'service']),
    searchFilter: 'ALL',
    activeTrail: null, // { trail, stepIndex }
    history: [],
    fontScaleIndex: 1 // 0: 14px, 1: 15px, 2: 16.5px, 3: 18px
  };

  const FONT_SIZES = ['14px', '15px', '16.5px', '18px'];

  // Elementos DOM principais
  const appShell = document.getElementById('appShell');
  const mainStage = document.getElementById('mainStage');
  const sidebarTree = document.getElementById('sidebarLayersTree');
  const breadcrumbEl = document.getElementById('breadcrumb');
  const backBtn = document.getElementById('backBtn');
  const searchInput = document.getElementById('globalSearchInput');
  const searchDropdown = document.getElementById('searchDropdown');
  const trailBanner = document.getElementById('trailBanner');
  const endpointsNavCount = document.getElementById('endpointsNavCount');

  endpointsNavCount.textContent = String(DATA.endpoints.length);

  // -------------------------------------------------------------------------
  // Utilitários de Escape HTML & Syntax Highlighting Java Puro
  // -------------------------------------------------------------------------
  function esc(str) {
    if (str === null || str === undefined) return '';
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  const JAVA_KEYWORDS = new Set([
    'package', 'import', 'public', 'private', 'protected', 'class', 'interface',
    'enum', 'record', 'extends', 'implements', 'static', 'final', 'void', 'return',
    'new', 'if', 'else', 'for', 'while', 'do', 'switch', 'case', 'default', 'break',
    'continue', 'try', 'catch', 'finally', 'throw', 'throws', 'boolean', 'int', 'long',
    'double', 'float', 'char', 'byte', 'this', 'super', 'null', 'true', 'false', 'instanceof'
  ]);

  function highlightJavaLine(rawLine) {
    let i = 0;
    let out = '';
    const n = rawLine.length;

    while (i < n) {
      const ch = rawLine[i];
      const nx = rawLine[i + 1];

      // Comentário de linha //
      if (ch === '/' && nx === '/') {
        out += `<span class="tok-com">${esc(rawLine.slice(i))}</span>`;
        break;
      }

      // String "..."
      if (ch === '"') {
        let j = i + 1;
        while (j < n) {
          if (rawLine[j] === '\\') { j += 2; continue; }
          if (rawLine[j] === '"') { j++; break; }
          j++;
        }
        out += `<span class="tok-str">${esc(rawLine.slice(i, j))}</span>`;
        i = j;
        continue;
      }

      // Char '...'
      if (ch === "'") {
        let j = i + 1;
        while (j < n) {
          if (rawLine[j] === '\\') { j += 2; continue; }
          if (rawLine[j] === "'") { j++; break; }
          j++;
        }
        out += `<span class="tok-str">${esc(rawLine.slice(i, j))}</span>`;
        i = j;
        continue;
      }

      // Anotação @Nome
      if (ch === '@' && /[A-Za-z_]/.test(nx || '')) {
        let j = i + 1;
        while (j < n && /[\w.]/.test(rawLine[j])) j++;
        out += `<span class="tok-ann">${esc(rawLine.slice(i, j))}</span>`;
        i = j;
        continue;
      }

      // Identificador / Keyword / Tipo
      if (/[A-Za-z_]/.test(ch)) {
        let j = i + 1;
        while (j < n && /\w/.test(rawLine[j])) j++;
        const word = rawLine.slice(i, j);
        if (JAVA_KEYWORDS.has(word)) {
          out += `<span class="tok-kw">${word}</span>`;
        } else if (/^[A-Z]/.test(word)) {
          out += `<span class="tok-type">${word}</span>`;
        } else if (rawLine[j] === '(') {
          out += `<span class="tok-fn">${word}</span>`;
        } else {
          out += word;
        }
        i = j;
        continue;
      }

      // Número
      if (/\d/.test(ch)) {
        let j = i + 1;
        while (j < n && /[\d._Lfd]/.test(rawLine[j])) j++;
        out += `<span class="tok-num">${rawLine.slice(i, j)}</span>`;
        i = j;
        continue;
      }

      out += esc(ch);
      i++;
    }
    return out;
  }

  function renderCodeBlock(code, startLine, label) {
    const lines = (code || '').split('\n');
    const baseLine = startLine || 1;
    const htmlLines = lines
      .map((line, idx) => {
        const num = baseLine + idx;
        return `<div class="code-line"><span class="line-num">${num}</span><span class="line-content">${highlightJavaLine(line)}</span></div>`;
      })
      .join('');

    const encoded = encodeURIComponent(code || '');
    return `
      <div class="code-box">
        <div class="code-toolbar">
          <span>${esc(label || 'Java 21 Source')} • Linhas ${baseLine}–${baseLine + lines.length - 1}</span>
          <button type="button" class="copy-btn" data-copy="${encoded}">Copiar Código</button>
        </div>
        <pre class="code-pre"><code>${htmlLines}</code></pre>
      </div>
    `;
  }

  function extractKnownClassesFromType(typeStr) {
    if (!typeStr) return [];
    const tokens = String(typeStr).match(/[A-Z]\w+/g) || [];
    return [...new Set(tokens.filter((t) => !!classMap[t]))];
  }

  function renderTypeWithLinks(typeStr) {
    if (!typeStr) return '<span class="mono">void</span>';
    const parts = String(typeStr).split(/([A-Za-z_]\w*)/g);
    return parts
      .map((part) => {
        if (classMap[part]) {
          return `<button type="button" class="chip chip-clickable mono" data-goto-class="${esc(part)}" style="padding:1px 7px">${esc(part)}</button>`;
        }
        return `<span class="mono">${esc(part)}</span>`;
      })
      .join('');
  }

  // -------------------------------------------------------------------------
  // Navegação e Histórico
  // -------------------------------------------------------------------------
  function pushHistorySnapshot() {
    state.history.push({
      view: state.view,
      layerId: state.layerId,
      className: state.className,
      methodId: state.methodId,
      classTab: state.classTab
    });
    if (state.history.length > 60) state.history.shift();
  }

  function navigateTo(target, recordHistory = true) {
    if (recordHistory && (target.view !== state.view || target.layerId !== state.layerId || target.className !== state.className || target.methodId !== state.methodId)) {
      pushHistorySnapshot();
    }

    state.view = target.view;
    state.layerId = target.layerId || null;
    state.className = target.className || null;
    state.methodId = target.methodId || null;
    if (target.classTab) state.classTab = target.classTab;

    if (state.view === 'class' && state.className && classMap[state.className]) {
      state.layerId = classMap[state.className].layer;
      state.expandedLayers.add(state.layerId);
    } else if (state.view === 'method' && state.methodId && methodMap[state.methodId]) {
      const entry = methodMap[state.methodId];
      state.className = entry.cls.name;
      state.layerId = entry.cls.layer;
      state.expandedLayers.add(state.layerId);
    } else if (state.view === 'layer' && state.layerId) {
      state.expandedLayers.add(state.layerId);
    }

    appShell.classList.remove('sidebar-open');
    syncUrlHash();
    renderAll();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function goBack() {
    if (state.history.length === 0) return;
    const prev = state.history.pop();
    navigateTo(prev, false);
  }

  function syncUrlHash() {
    let hash = '#home';
    if (state.view === 'architecture') hash = '#architecture';
    else if (state.view === 'endpoints') hash = '#endpoints';
    else if (state.view === 'layer' && state.layerId) hash = `#layer/${state.layerId}`;
    else if (state.view === 'class' && state.className) hash = `#class/${state.className}`;
    else if (state.view === 'method' && state.methodId) hash = `#method/${encodeURIComponent(state.methodId)}`;
    if (window.location.hash !== hash) {
      history.replaceState(null, '', hash);
    }
  }

  function loadFromInitialHash() {
    const raw = window.location.hash.replace(/^#/, '');
    if (!raw || raw === 'home') return;
    if (raw === 'architecture') { navigateTo({ view: 'architecture' }, false); return; }
    if (raw === 'endpoints') { navigateTo({ view: 'endpoints' }, false); return; }
    if (raw.startsWith('layer/')) {
      const lid = raw.slice(6);
      if (layerMap[lid]) navigateTo({ view: 'layer', layerId: lid }, false);
      return;
    }
    if (raw.startsWith('class/')) {
      const cname = raw.slice(6);
      if (classMap[cname]) navigateTo({ view: 'class', className: cname, classTab: 'business' }, false);
      return;
    }
    if (raw.startsWith('method/')) {
      const mid = decodeURIComponent(raw.slice(7));
      if (methodMap[mid]) navigateTo({ view: 'method', methodId: mid }, false);
    }
  }

  // -------------------------------------------------------------------------
  // Renderização da Sidebar, Breadcrumb e Trilha Guiada
  // -------------------------------------------------------------------------
  function renderSidebar() {
    document.querySelectorAll('[data-nav]').forEach((btn) => {
      btn.classList.toggle('active', btn.getAttribute('data-nav') === state.view);
    });

    sidebarTree.innerHTML = DATA.layers
      .map((layer) => {
        const classes = DATA.classes.filter((c) => c.layer === layer.id);
        const isExpanded = state.expandedLayers.has(layer.id);
        const isLayerActive = state.layerId === layer.id && ['layer', 'class', 'method'].includes(state.view);

        const childrenHtml = isExpanded
          ? `<div class="layer-children">
              ${classes
                .map(
                  (c) => `
                  <button
                    type="button"
                    class="tree-class-btn ${state.className === c.name && ['class', 'method'].includes(state.view) ? 'active' : ''}"
                    data-goto-class="${esc(c.name)}"
                    title="${esc(c.name)} (${esc(c.kind)})"
                  >
                    ${esc(c.name)}
                  </button>`
                )
                .join('')}
            </div>`
          : '';

        return `
          <div class="layer-node">
            <div class="layer-row ${isLayerActive ? 'active' : ''}">
              <button type="button" class="layer-expand-btn" data-toggle-layer="${esc(layer.id)}" title="Expandir/Recolher classes">
                ${isExpanded ? '▾' : '▸'}
              </button>
              <button type="button" class="layer-select-btn" data-goto-layer="${esc(layer.id)}">
                <span class="layer-dot" style="background:${layer.color}"></span>
                <span>${esc(layer.shortName)}</span>
                <span class="nav-count">${classes.length}</span>
              </button>
            </div>
            ${childrenHtml}
          </div>
        `;
      })
      .join('');
  }

  function renderBreadcrumb() {
    backBtn.disabled = state.history.length === 0;
    const crumbs = [];
    crumbs.push({ label: 'Sistema', action: () => navigateTo({ view: 'home' }) });

    if (state.view === 'architecture') {
      crumbs.push({ label: 'Arquitetura do Sistema', current: true });
    } else if (state.view === 'endpoints') {
      crumbs.push({ label: `Endpoints REST (${DATA.endpoints.length})`, current: true });
    } else if (state.view === 'layer' && state.layerId) {
      const l = layerMap[state.layerId];
      crumbs.push({ label: `Camada: ${l.shortName}`, current: true, color: l.color });
    } else if (state.view === 'class' && state.className) {
      const cls = classMap[state.className];
      const l = layerMap[cls.layer];
      crumbs.push({ label: l.shortName, action: () => navigateTo({ view: 'layer', layerId: l.id }), color: l.color });
      crumbs.push({ label: cls.name, current: true });
    } else if (state.view === 'method' && state.methodId) {
      const { method, cls } = methodMap[state.methodId];
      const l = layerMap[cls.layer];
      crumbs.push({ label: l.shortName, action: () => navigateTo({ view: 'layer', layerId: l.id }), color: l.color });
      crumbs.push({ label: cls.name, action: () => navigateTo({ view: 'class', className: cls.name, classTab: 'business' }) });
      crumbs.push({ label: `${method.name}()`, current: true });
    } else {
      crumbs[0].current = true;
    }

    breadcrumbEl.innerHTML = crumbs
      .map((c, idx) => {
        const dot = c.color ? `<span class="layer-dot" style="background:${c.color};display:inline-block;margin-right:5px"></span>` : '';
        if (c.current) {
          return `<span class="crumb-current">${dot}${esc(c.label)}</span>`;
        }
        return `<button type="button" class="crumb-btn" data-crumb-idx="${idx}">${dot}${esc(c.label)}</button><span class="crumb-sep">/</span>`;
      })
      .join('');

    breadcrumbEl.querySelectorAll('[data-crumb-idx]').forEach((btn) => {
      const idx = Number(btn.getAttribute('data-crumb-idx'));
      btn.addEventListener('click', () => crumbs[idx].action && crumbs[idx].action());
    });
  }

  function renderTrailBanner() {
    if (!state.activeTrail) {
      trailBanner.classList.add('hidden');
      trailBanner.innerHTML = '';
      return;
    }
    const { trail, stepIndex } = state.activeTrail;
    trailBanner.classList.remove('hidden');

    const chips = trail.steps
      .map((mId, idx) => {
        const label = mId.split('#')[0] + '()';
        return `<button type="button" class="trail-step-chip ${idx === stepIndex ? 'current' : ''}" data-trail-step="${idx}">
          ${idx + 1}. ${esc(label)}
        </button>`;
      })
      .join('');

    trailBanner.innerHTML = `
      <div>
        <strong style="font-size:0.86rem">▶ Trilha Guiada: ${esc(trail.title)}</strong>
        <div class="trail-steps-dots" style="margin-top:6px">${chips}</div>
      </div>
      <div style="display:flex;gap:8px;align-items:center">
        <button type="button" class="ctrl-btn" id="trailPrevBtn" ${stepIndex === 0 ? 'disabled' : ''}>← Passo Anterior</button>
        <button type="button" class="ctrl-btn" id="trailNextBtn" ${stepIndex >= trail.steps.length - 1 ? 'disabled' : ''}>Próximo Passo →</button>
        <button type="button" class="ctrl-btn" id="trailCloseBtn" title="Encerrar trilha">✕ Sair da Trilha</button>
      </div>
    `;

    trailBanner.querySelectorAll('[data-trail-step]').forEach((btn) => {
      btn.addEventListener('click', () => goToTrailStep(Number(btn.getAttribute('data-trail-step'))));
    });
    document.getElementById('trailPrevBtn')?.addEventListener('click', () => goToTrailStep(stepIndex - 1));
    document.getElementById('trailNextBtn')?.addEventListener('click', () => goToTrailStep(stepIndex + 1));
    document.getElementById('trailCloseBtn')?.addEventListener('click', () => {
      state.activeTrail = null;
      renderTrailBanner();
    });
  }

  function startTrail(trailId) {
    const trail = DATA.trails.find((t) => t.id === trailId);
    if (!trail) return;
    state.activeTrail = { trail, stepIndex: 0 };
    navigateTo({ view: 'method', methodId: trail.steps[0] });
  }

  function goToTrailStep(idx) {
    if (!state.activeTrail) return;
    const { trail } = state.activeTrail;
    if (idx < 0 || idx >= trail.steps.length) return;
    state.activeTrail.stepIndex = idx;
    navigateTo({ view: 'method', methodId: trail.steps[idx] });
  }

  // -------------------------------------------------------------------------
  // View 1: Página Inicial (Visão Geral & Indicadores Calculados)
  // -------------------------------------------------------------------------
  function renderHomeView() {
    const s = DATA.stats;
    const p = DATA.project;

    const stackChips = p.stack.map((item) => `<span class="chip">${esc(item)}</span>`).join('');

    const kpis = [
      { value: s.totalFiles, label: 'Classes & Tipos Java', sub: `${s.layersCount} camadas reais`, action: 'architecture', color: '#38bdf8' },
      { value: s.totalMethods, label: 'Métodos & Construtores', sub: `${s.totalBusinessMethods} métodos de negócio`, action: 'layer:service', color: '#34d399' },
      { value: s.totalEndpoints, label: 'Endpoints REST', sub: 'JSON + Download PDF', action: 'endpoints', color: '#60a5fa' },
      { value: s.controllers, label: 'Controllers', sub: 'Camada HTTP / REST', action: 'layer:controller', color: '#60a5fa' },
      { value: s.services, label: 'Services', sub: 'Regras de Negócio & PDF', action: 'layer:service', color: '#34d399' },
      { value: s.repositories, label: 'Repositories', sub: 'Spring Data JPA (SQL)', action: 'layer:repository', color: '#fbbf24' },
      { value: `${s.entities} + ${s.enums}`, label: 'Entities + Enums', sub: '10 tabelas relacionais H2', action: 'layer:model', color: '#f472b6' },
      { value: s.dtos, label: 'DTOs (Records/Classes)', sub: 'Contratos @Valid & Page', action: 'layer:dto', color: '#a78bfa' },
      { value: s.security, label: 'Classes Security', sub: 'Filtro Stateless JWT & CORS', action: 'layer:security', color: '#fb923c' },
      { value: s.exceptions, label: 'Classes Exception', sub: '@RestControllerAdvice JSON', action: 'layer:exception', color: '#f87171' }
    ];

    const kpiHtml = kpis
      .map(
        (k) => `
        <button type="button" class="stat-card clickable" data-kpi-action="${esc(k.action)}">
          <span class="stat-value" style="color:${k.color}">${esc(k.value)}</span>
          <span class="stat-label">${esc(k.label)}</span>
          <span class="stat-sub">${esc(k.sub)} →</span>
        </button>`
      )
      .join('');

    const trailsHtml = DATA.trails
      .map(
        (t) => `
        <button type="button" class="trail-card" data-start-trail="${esc(t.id)}">
          <div>
            <h3>${esc(t.title)}</h3>
            <p>${esc(t.subtitle)}</p>
          </div>
          <div class="trail-card-foot">
            <span>${t.steps.length} etapas interativas</span>
            <span>Iniciar Apresentação →</span>
          </div>
        </button>`
      )
      .join('');

    const layersHtml = DATA.layers
      .map((layer) => {
        const layerClasses = DATA.classes.filter((c) => c.layer === layer.id);
        const mCount = layerClasses.reduce((acc, c) => acc + c.methods.filter((m) => !m.isRecordCanonical).length, 0);
        return `
          <button type="button" class="entity-card" data-goto-layer="${esc(layer.id)}">
            <div class="card-top-line" style="background:${layer.color}"></div>
            <div class="card-head">
              <div>
                <h3 class="card-title">${esc(layer.name)}</h3>
                <div class="card-pkg">${esc(layer.packageName)}</div>
              </div>
              <span class="badge badge-kind">${layerClasses.length} tipo(s)</span>
            </div>
            <p class="card-desc">${esc(layer.summary)}</p>
            <div class="card-meta-footer">
              <span>${mCount} métodos/construtores</span>
              <span style="color:${layer.color};font-weight:700">Explorar Camada →</span>
            </div>
          </button>
        `;
      })
      .join('');

    mainStage.innerHTML = `
      <section class="hero-card">
        <div class="eyebrow">Documentação Técnica Interativa • Código Real</div>
        <h1>${esc(p.name)}</h1>
        <p>${esc(p.description)}</p>
        <div class="stack-row">${stackChips}</div>
        <div style="display:flex;gap:10px;flex-wrap:wrap;margin-top:20px">
          <button type="button" class="btn-explore" data-goto-arch="1" style="padding:10px 16px;font-size:0.86rem">
            ❖ Ver Mapa Visual da Arquitetura
          </button>
          <button type="button" class="btn-explore" data-goto-layer="service" style="padding:10px 16px;font-size:0.86rem">
            Explorar Camada Service →
          </button>
        </div>
      </section>

      <div class="section-heading">
        <h2>Indicadores Reais do Código Analisado</h2>
        <span>Métricas extraídas diretamente dos ${s.totalFiles} arquivos .java em src/main/java</span>
      </div>
      <div class="stats-grid">${kpiHtml}</div>

      <div class="section-heading">
        <h2>Roteiros Guiados para Apresentação em Sala / Projetor</h2>
        <span>Clique em um fluxo para percorrer passo a passo Controller → Service → Repository / PDF</span>
      </div>
      <div class="trails-grid">${trailsHtml}</div>

      <div class="section-heading">
        <h2>Organização por Camadas Reais do Projeto (${DATA.layers.length})</h2>
        <span>Selecione qualquer camada para inspecionar sua árvore de classes e métodos</span>
      </div>
      <div class="cards-grid">${layersHtml}</div>
    `;
  }

  // -------------------------------------------------------------------------
  // View 2: Arquitetura do Sistema & Relações do Banco de Dados
  // -------------------------------------------------------------------------
  function renderArchitectureView() {
    mainStage.innerHTML = `
      <div class="hero-card">
        <div class="eyebrow">Mapa Visual da Arquitetura</div>
        <h1>Arquitetura em Camadas do Backend</h1>
        <p>
          Fluxo real de uma requisição HTTP desde o cliente (Frontend Angular / Swagger / cURL) até a persistência SQL paginada no banco H2 em memória e o motor de renderização de PDF.
          <strong>Clique em qualquer bloco do diagrama</strong> para inspecionar a camada correspondente.
        </p>
      </div>

      <div class="arch-canvas">
        <div class="arch-tier">
          <div class="arch-box" style="max-width:460px;border-color:#94a3b8">
            <div class="arch-box-title">CLIENTE HTTP / FRONTEND ANGULAR</div>
            <div class="arch-box-sub">Envia JSON + Header <code>Authorization: Bearer &lt;JWT&gt;</code> • Recebe JSON ou <code>application/pdf</code></div>
          </div>
        </div>

        <div class="arch-connector">▼ Requisição HTTP Interceptada ▼</div>

        <div class="arch-tier">
          <div class="arch-box clickable" data-goto-layer="security" style="border-color:#fb923c">
            <div class="arch-box-title" style="color:#fb923c">CAMADA SECURITY (7 classes)</div>
            <div class="arch-box-sub"><code>SecurityConfig</code> • <code>JwtAuthenticationFilter</code> • <code>JwtService</code> • <code>CustomUserDetailsService</code> • Handlers 401/403</div>
          </div>
        </div>

        <div class="arch-connector">▼ Contexto Autenticado (SecurityContextHolder) ▼</div>

        <div class="arch-tier">
          <div class="arch-box clickable" data-goto-layer="controller" style="border-color:#60a5fa">
            <div class="arch-box-title" style="color:#60a5fa">CAMADA CONTROLLER (7 classes • ${DATA.stats.totalEndpoints} endpoints)</div>
            <div class="arch-box-sub"><code>AuthController</code>, <code>UserController</code>, <code>CursoController</code>, <code>DisciplinaController</code>, <code>QuestaoController</code>, <code>AvaliacaoController</code>, <code>TemplateController</code></div>
          </div>
          <div class="arch-box clickable" data-goto-layer="exception" style="border-color:#f87171;max-width:330px">
            <div class="arch-box-title" style="color:#f87171">EXCEPTION (@RestControllerAdvice)</div>
            <div class="arch-box-sub"><code>GlobalExceptionHandler</code> captura falhas 400 / 401 / 403 / 404 / 500 e devolve <code>StandardError</code> JSON</div>
          </div>
        </div>

        <div class="arch-connector">▼ Contratos Validados (@Valid DTOs) ▼</div>

        <div class="arch-tier">
          <div class="arch-box clickable" data-goto-layer="dto" style="border-color:#a78bfa;max-width:680px">
            <div class="arch-box-title" style="color:#a78bfa">CAMADA DTO (21 tipos: 19 Records + PageResponseDTO + MessageResponseDTO)</div>
            <div class="arch-box-sub">Entrada validada com Bean Validation e saída mapeada via métodos estáticos <code>fromEntity()</code> / <code>fromPage()</code></div>
          </div>
        </div>

        <div class="arch-connector">▼ Transações & Regras de Domínio (@Transactional) ▼</div>

        <div class="arch-tier">
          <div class="arch-box clickable" data-goto-layer="service" style="border-color:#34d399">
            <div class="arch-box-title" style="color:#34d399">CAMADA SERVICE (8 classes)</div>
            <div class="arch-box-sub">Regras de ADMIN vs AUTOR (<code>SecurityUtils</code>), integridade referencial, soma exata de notas na prova</div>
          </div>
          <div class="arch-box clickable" data-goto-class="PdfGeneratorService" style="border-color:#2dd4bf;max-width:340px">
            <div class="arch-box-title" style="color:#2dd4bf">MOTOR DE PDF (PdfGeneratorService)</div>
            <div class="arch-box-sub"><code>Thymeleaf</code> (HTML dinâmico) → <code>Jsoup</code> (XHTML) → <code>Flying Saucer / OpenPDF</code> (<code>byte[]</code>)</div>
          </div>
        </div>

        <div class="arch-connector">▼ Consultas Paginadas (Pageable SQL LIMIT/OFFSET) ▼</div>

        <div class="arch-tier">
          <div class="arch-box clickable" data-goto-layer="repository" style="border-color:#fbbf24">
            <div class="arch-box-title" style="color:#fbbf24">CAMADA REPOSITORY (7 interfaces JpaRepository)</div>
            <div class="arch-box-sub"><code>UserRepository</code>, <code>CursoRepository</code>, <code>DisciplinaRepository</code>, <code>QuestaoRepository</code>, <code>AvaliacaoRepository</code>, <code>AvaliacaoQuestaoRepository</code>, <code>TemplateRepository</code></div>
          </div>
          <div class="arch-box clickable" data-goto-layer="model" style="border-color:#f472b6">
            <div class="arch-box-title" style="color:#f472b6">CAMADA MODEL (7 @Entity + 6 Enums)</div>
            <div class="arch-box-sub"><code>User</code>, <code>Curso</code>, <code>Disciplina</code>, <code>Questao</code>, <code>Avaliacao</code>, <code>AvaliacaoQuestao</code>, <code>Template</code></div>
          </div>
        </div>

        <div class="arch-connector">▼ Hibernate ORM / JDBC ▼</div>

        <div class="arch-tier">
          <div class="arch-box clickable" data-goto-layer="config" style="border-color:#2dd4bf;max-width:740px">
            <div class="arch-box-title" style="color:#2dd4bf">BANCO RELACIONAL H2 EM MEMÓRIA (10 Tabelas) + CONFIG (DataInitializer & OpenApiConfig)</div>
            <div class="arch-box-sub"><code>jdbc:h2:mem:gestaoavaliacao</code> parametrizado via <code>.env</code> e populado automaticamente no boot</div>
          </div>
        </div>
      </div>

      <div class="section-heading">
        <h2>Modelo Relacional do Banco de Dados (10 Tabelas no H2)</h2>
        <span>Clique na entidade correspondente para inspecionar os mapeamentos JPA (@OneToMany, @ManyToOne, @ManyToMany, @ElementCollection)</span>
      </div>

      <div class="cards-grid">
        <div class="entity-card" data-goto-class="User" style="cursor:pointer">
          <div class="card-top-line" style="background:#f472b6"></div>
          <h3 class="card-title mono">users + usuario_cursos + usuario_disciplinas</h3>
          <p class="card-desc">Entidade <code>User</code>: relaciona-se N:N com <code>Curso</code> e <code>Disciplina</code> por tabelas de junção, e 1:N como autor de <code>Questao</code> e <code>Avaliacao</code>.</p>
          <div class="card-meta-footer"><span>PK: id • UK: email</span><span style="color:var(--accent)">Abrir User.java →</span></div>
        </div>

        <div class="entity-card" data-goto-class="Curso" style="cursor:pointer">
          <div class="card-top-line" style="background:#f472b6"></div>
          <h3 class="card-title mono">cursos</h3>
          <p class="card-desc">Entidade <code>Curso</code>: possui relação 1:N com <code>Disciplina</code>, 1:N com <code>Avaliacao</code> e N:N inversa com <code>User</code>.</p>
          <div class="card-meta-footer"><span>PK: id • UK: nome</span><span style="color:var(--accent)">Abrir Curso.java →</span></div>
        </div>

        <div class="entity-card" data-goto-class="Disciplina" style="cursor:pointer">
          <div class="card-top-line" style="background:#f472b6"></div>
          <h3 class="card-title mono">disciplinas</h3>
          <p class="card-desc">Entidade <code>Disciplina</code>: pertence obrigatoriamente a um <code>Curso</code> (<code>id_curso</code>) e agrupa questões e avaliações.</p>
          <div class="card-meta-footer"><span>FK: id_curso</span><span style="color:var(--accent)">Abrir Disciplina.java →</span></div>
        </div>

        <div class="entity-card" data-goto-class="Questao" style="cursor:pointer">
          <div class="card-top-line" style="background:#f472b6"></div>
          <h3 class="card-title mono">questoes + questao_opcoes</h3>
          <p class="card-desc">Entidade <code>Questao</code>: vinculada a <code>Disciplina</code> e <code>User</code> (autor); alternativas salvas em <code>questao_opcoes</code> via <code>@ElementCollection</code> ordenado.</p>
          <div class="card-meta-footer"><span>FK: id_disciplina, id_autor</span><span style="color:var(--accent)">Abrir Questao.java →</span></div>
        </div>

        <div class="entity-card" data-goto-class="Avaliacao" style="cursor:pointer">
          <div class="card-top-line" style="background:#f472b6"></div>
          <h3 class="card-title mono">avaliacoes</h3>
          <p class="card-desc">Entidade <code>Avaliacao</code>: referencia Curso, Disciplina e Autor, mantendo composição <code>CascadeType.ALL + orphanRemoval</code> sobre <code>AvaliacaoQuestao</code>.</p>
          <div class="card-meta-footer"><span>FK: id_curso, id_disciplina, id_autor</span><span style="color:var(--accent)">Abrir Avaliacao.java →</span></div>
        </div>

        <div class="entity-card" data-goto-class="AvaliacaoQuestao" style="cursor:pointer">
          <div class="card-top-line" style="background:#f472b6"></div>
          <h3 class="card-title mono">avaliacao_questoes</h3>
          <p class="card-desc">Entidade associativa N:N enriquecida entre <code>Avaliacao</code> e <code>Questao</code>, guardando <code>valor_questao</code> e <code>ordem</code> com constraint <code>UNIQUE(id_avaliacao, id_questao)</code>.</p>
          <div class="card-meta-footer"><span>FK: id_avaliacao, id_questao</span><span style="color:var(--accent)">Abrir AvaliacaoQuestao.java →</span></div>
        </div>

        <div class="entity-card" data-goto-class="Template" style="cursor:pointer">
          <div class="card-top-line" style="background:#f472b6"></div>
          <h3 class="card-title mono">templates</h3>
          <p class="card-desc">Entidade independente <code>Template</code>: armazena nome e <code>nome_arquivo</code> HTML escolhido dinamicamente no momento de gerar o PDF.</p>
          <div class="card-meta-footer"><span>PK: id • UK: nome</span><span style="color:var(--accent)">Abrir Template.java →</span></div>
        </div>
      </div>
    `;
  }

  // -------------------------------------------------------------------------
  // View 3: Catálogo Interativo de Todos os Endpoints REST
  // -------------------------------------------------------------------------
  function renderEndpointsView() {
    const verbs = ['ALL', 'GET', 'POST', 'PUT', 'PATCH', 'DELETE'];
    const filtered = DATA.endpoints.filter((ep) => {
      if (state.endpointFilterVerb !== 'ALL' && ep.httpMethod !== state.endpointFilterVerb) return false;
      if (state.endpointFilterText) {
        const q = state.endpointFilterText.toLowerCase();
        const hay = `${ep.httpMethod} ${ep.paths.join(' ')} ${ep.summary} ${ep.methodId} ${ep.permission}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    const verbPills = verbs
      .map(
        (v) =>
          `<button type="button" class="tab-pill ${state.endpointFilterVerb === v ? 'active' : ''}" data-ep-verb="${v}">${v === 'ALL' ? 'Todos (' + DATA.endpoints.length + ')' : v}</button>`
      )
      .join('');

    const rows = filtered
      .map(
        (ep) => `
        <tr class="clickable-row" data-goto-method="${esc(ep.methodId)}">
          <td><span class="http-verb verb-${ep.httpMethod}">${ep.httpMethod}</span></td>
          <td class="mono" style="font-weight:600">${ep.paths.map(esc).join('<br/>')}</td>
          <td><span class="chip">${esc(ep.permission)}</span></td>
          <td style="color:var(--text-secondary)">${esc(ep.summary)}</td>
          <td class="mono" style="color:var(--accent)">${esc(ep.methodId)}() →</td>
        </tr>`
      )
      .join('');

    mainStage.innerHTML = `
      <div class="hero-card">
        <div class="eyebrow">Mapeamento HTTP Completo</div>
        <h1>Catálogo de Endpoints REST (${DATA.endpoints.length})</h1>
        <p>Todos os endpoints expostos pelos 7 Controllers do sistema. Clique em qualquer rota para abrir diretamente o método do Controller, seu código real e o fluxo de execução completo.</p>
      </div>

      <div style="display:flex;justify-content:space-between;gap:12px;flex-wrap:wrap;margin-bottom:14px">
        <div class="tab-strip" style="margin-bottom:0">${verbPills}</div>
        <input
          type="search"
          id="epFilterInput"
          class="search-input"
          style="width:280px"
          placeholder="Filtrar rota ou descrição..."
          value="${esc(state.endpointFilterText)}"
        />
      </div>

      <div class="panel">
        <div class="data-table-wrap">
          <table class="clean-table">
            <thead>
              <tr>
                <th>Método</th>
                <th>Rota HTTP</th>
                <th>Permissão</th>
                <th>Responsabilidade</th>
                <th>Handler Java</th>
              </tr>
            </thead>
            <tbody>${rows || '<tr><td colspan="5">Nenhum endpoint encontrado para o filtro.</td></tr>'}</tbody>
          </table>
        </div>
      </div>
    `;

    document.querySelectorAll('[data-ep-verb]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.endpointFilterVerb = btn.getAttribute('data-ep-verb');
        renderEndpointsView();
      });
    });
    const epInput = document.getElementById('epFilterInput');
    epInput?.addEventListener('input', () => {
      state.endpointFilterText = epInput.value;
      const pos = epInput.selectionStart;
      renderEndpointsView();
      const nextInput = document.getElementById('epFilterInput');
      if (nextInput) {
        nextInput.focus();
        nextInput.setSelectionRange(pos, pos);
      }
    });
  }

  // -------------------------------------------------------------------------
  // View 4: Visão de Camada (Árvore Visual + Cards das Classes)
  // -------------------------------------------------------------------------
  function renderLayerView(layerId) {
    const layer = layerMap[layerId];
    if (!layer) return;
    const classes = DATA.classes.filter((c) => c.layer === layerId);

    // Árvore hierárquica interativa (Ex: SERVICE ├── AvaliacaoService ├── create())
    const treeLines = classes
      .map((cls, cIdx) => {
        const isLastCls = cIdx === classes.length - 1;
        const cBranch = isLastCls ? '└── ' : '├── ';
        const childIndent = isLastCls ? '    ' : '│   ';

        const displayMethods = cls.methods.filter((m) => m.category === 'business');
        const mLines = displayMethods
          .map((m, mIdx) => {
            const mBranch = mIdx === displayMethods.length - 1 ? '└── ' : '├── ';
            const epTag = m.endpoint ? ` [${m.endpoint.httpMethod} ${m.endpoint.path}]` : '';
            return `<div class="vt-method-line">${childIndent}${mBranch}<button type="button" data-goto-method="${esc(m.id)}">${esc(m.name)}()${esc(epTag)}</button></div>`;
          })
          .join('');

        return `<div class="vt-class-line">${cBranch}<button type="button" data-goto-class="${esc(cls.name)}">${esc(cls.name)}</button> <span style="color:#64748b">(${esc(cls.kind)})</span></div>${mLines}`;
      })
      .join('');

    const cardsHtml = classes
      .map((cls) => {
        const pubMethods = cls.methods.filter((m) => m.visibility === 'public' && !m.isConstructor);
        const privMethods = cls.methods.filter((m) => m.visibility === 'private');
        const depsHtml =
          cls.injectedDependencies.length > 0
            ? `<div class="chip-wrap">${cls.injectedDependencies
                .slice(0, 4)
                .map((d) => `<span class="chip mono" style="font-size:0.7rem">${esc(d)}</span>`)
                .join('')}${cls.injectedDependencies.length > 4 ? `<span class="chip">+${cls.injectedDependencies.length - 4}</span>` : ''}</div>`
            : '';

        return `
          <button type="button" class="entity-card" data-goto-class="${esc(cls.name)}">
            <div class="card-top-line" style="background:${layer.color}"></div>
            <div class="card-head">
              <div>
                <h3 class="card-title mono">${esc(cls.name)}</h3>
                <div class="card-pkg">${esc(cls.packageName)}</div>
              </div>
              <span class="badge badge-kind">${esc(cls.kind)}</span>
            </div>
            <p class="card-desc">${esc(cls.responsibility)}</p>
            ${depsHtml}
            <div class="card-meta-footer">
              <span>${pubMethods.length} público(s)${privMethods.length ? ` • ${privMethods.length} privado(s)` : ''}</span>
              <span style="color:${layer.color};font-weight:700">Ver Classe & Métodos →</span>
            </div>
          </button>
        `;
      })
      .join('');

    mainStage.innerHTML = `
      <div class="hero-card" style="border-left: 5px solid ${layer.color}">
        <div class="eyebrow" style="color:${layer.color}">${esc(layer.packageName)}</div>
        <h1>${esc(layer.name)}</h1>
        <p>${esc(layer.summary)}</p>
        <p style="margin-top:8px;font-size:0.86rem;color:var(--text-muted)">
          <strong>Papel arquitetural:</strong> ${esc(layer.roleInArchitecture)}
        </p>
      </div>

      <div class="section-heading">
        <h2>Árvore Estrutural da Camada (${classes.length} tipos)</h2>
        <span>Clique em qualquer classe ou método na árvore para abrir diretamente seus detalhes</span>
      </div>
      <div class="visual-tree-panel">
        <div class="vt-root" style="color:${layer.color}">${esc(layer.shortName.toUpperCase())} (${esc(layer.packageName)})</div>
        ${treeLines}
      </div>

      <div class="section-heading">
        <h2>Classes Pertencentes a ${esc(layer.shortName)}</h2>
        <span>Cards detalhados com responsabilidades e dependências</span>
      </div>
      <div class="cards-grid">${cardsHtml}</div>
    `;
  }

  // -------------------------------------------------------------------------
  // View 5: Visão de Classe (Metadados Completos + Lista Interativa de Métodos)
  // -------------------------------------------------------------------------
  function renderClassView(className) {
    const cls = classMap[className];
    if (!cls) return;
    const layer = layerMap[cls.layer];

    const businessPublic = cls.methods.filter((m) => m.category === 'business' && m.visibility !== 'private');
    const privateHelpers = cls.methods.filter((m) => m.visibility === 'private');
    const ctorsAndAccessors = cls.methods.filter((m) => m.category === 'constructor' || (m.category === 'accessor' && m.visibility !== 'private'));

    // Auto-ajuste se a aba atual estiver vazia
    if (state.classTab === 'business' && businessPublic.length === 0 && ctorsAndAccessors.length > 0) {
      state.classTab = 'constructors';
    } else if (state.classTab === 'private' && privateHelpers.length === 0) {
      state.classTab = 'business';
    }

    const annotationsHtml = cls.annotations.length
      ? cls.annotations.map((a) => `<span class="badge mono" style="background:var(--amber-soft);color:var(--amber)">${esc(a)}</span>`).join(' ')
      : '<span class="empty-rel-note">Nenhuma anotação de nível de classe</span>';

    const depsHtml = cls.injectedDependencies.length
      ? cls.injectedDependencies
          .map((d) => `<button type="button" class="chip chip-clickable mono" data-goto-class="${esc(d)}">${esc(d)} →</button>`)
          .join('')
      : '<span class="empty-rel-note">Nenhuma dependência de outra classe do projeto injetada</span>';

    const exceptionsHtml = cls.relatedExceptions.length
      ? cls.relatedExceptions
          .map((ex) =>
            classMap[ex]
              ? `<button type="button" class="badge badge-ex chip-clickable" data-goto-class="${esc(ex)}">${esc(ex)} →</button>`
              : `<span class="badge badge-ex">${esc(ex)}</span>`
          )
          .join(' ')
      : '<span class="empty-rel-note">Nenhuma exceção de domínio associada diretamente</span>';

    const attributesRows = cls.attributes.length
      ? cls.attributes
          .map(
            (a) => `
            <tr>
              <td class="mono" style="font-weight:600">${esc(a.name)}</td>
              <td>${renderTypeWithLinks(a.type)}</td>
              <td class="mono" style="font-size:0.74rem;color:var(--amber)">${a.annotations.map(esc).join(' ') || '—'}</td>
            </tr>`
          )
          .join('')
      : '';

    const enumBlock = cls.enumConstants.length
      ? `
        <div class="panel">
          <div class="panel-header"><h3>Valores Constantes do Enum (${cls.enumConstants.length})</h3></div>
          <div class="panel-body"><div class="chip-wrap">${cls.enumConstants
            .map((c) => `<span class="chip mono">${esc(c)}</span>`)
            .join('')}</div></div>
        </div>`
      : '';

    const endpointsBlock = cls.endpoints.length
      ? `
        <div class="panel">
          <div class="panel-header"><h3>Endpoints Expostos por ${esc(cls.name)} (${cls.endpoints.length})</h3></div>
          <div class="data-table-wrap">
            <table class="clean-table">
              <thead><tr><th>Verbo</th><th>Rota</th><th>Permissão</th><th>Método Handler</th></tr></thead>
              <tbody>
                ${cls.endpoints
                  .map(
                    (ep) => `
                  <tr class="clickable-row" data-goto-method="${esc(ep.methodId)}">
                    <td><span class="http-verb verb-${ep.httpMethod}">${ep.httpMethod}</span></td>
                    <td class="mono">${ep.paths.map(esc).join(', ')}</td>
                    <td><span class="chip">${esc(ep.permission)}</span></td>
                    <td class="mono" style="color:var(--accent)">${esc(ep.methodName)}() →</td>
                  </tr>`
                  )
                  .join('')}
              </tbody>
            </table>
          </div>
        </div>`
      : '';

    function renderMethodList(list) {
      if (list.length === 0) {
        return '<div class="panel-body"><span class="empty-rel-note">Nenhum método nesta categoria.</span></div>';
      }
      return list
        .map((m) => {
          const visBadge =
            m.visibility === 'private'
              ? '<span class="badge badge-priv">private</span>'
              : `<span class="badge badge-pub">${esc(m.visibility)}</span>`;
          const epBadge = m.endpoint
            ? `<span class="http-verb verb-${m.endpoint.httpMethod}">${m.endpoint.httpMethod} ${esc(m.endpoint.path)}</span>`
            : '';
          const retBadge = !m.isConstructor
            ? `<span class="mono" style="font-size:0.78rem;color:var(--text-muted)">→ ${esc(m.returnType)}</span>`
            : '<span class="badge badge-kind">construtor</span>';

          return `
            <div class="method-row" data-goto-method="${esc(m.id)}">
              <div class="m-row-main">
                <div class="m-sig-line">
                  ${visBadge}
                  ${epBadge}
                  <span class="m-name-strong">${esc(m.name)}(${esc(m.parameters.map((p) => p.type + ' ' + p.name).join(', '))})</span>
                  ${retBadge}
                </div>
                <p class="m-desc-text">${esc(m.description)}</p>
              </div>
              <button type="button" class="btn-explore" data-goto-method="${esc(m.id)}">
                Inspecionar Método →
              </button>
            </div>
          `;
        })
        .join('');
    }

    let activeTabBody = '';
    if (state.classTab === 'business') {
      activeTabBody = `<div class="panel">${renderMethodList(businessPublic)}</div>`;
    } else if (state.classTab === 'private') {
      activeTabBody = `<div class="panel">${renderMethodList(privateHelpers)}</div>`;
    } else if (state.classTab === 'constructors') {
      activeTabBody = `<div class="panel">${renderMethodList(ctorsAndAccessors)}</div>`;
    } else if (state.classTab === 'source') {
      activeTabBody = renderCodeBlock(cls.fullSource, 1, cls.filePath);
    }

    mainStage.innerHTML = `
      <div class="hero-card" style="border-left: 5px solid ${layer.color}">
        <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:10px">
          <button type="button" class="chip chip-clickable" data-goto-layer="${esc(layer.id)}" style="border-color:${layer.color};color:${layer.color}">
            Camada: ${esc(layer.shortName)}
          </button>
          <span class="badge badge-kind">${esc(cls.kind)}</span>
          <span class="mono" style="font-size:0.78rem;color:var(--text-muted)">${esc(cls.filePath)}</span>
        </div>

        <h1 class="mono">${esc(cls.name)}</h1>
        <p>${esc(cls.responsibility)}</p>

        <div style="margin-top:14px;display:flex;flex-direction:column;gap:8px;font-size:0.83rem">
          <div><strong>Pacote:</strong> <code class="mono">${esc(cls.packageName)}</code></div>
          ${cls.extendsClass ? `<div><strong>Herança (extends):</strong> ${renderTypeWithLinks(cls.extendsClass)}</div>` : ''}
          ${cls.implementsInterfaces.length ? `<div><strong>Interfaces (implements):</strong> ${cls.implementsInterfaces.map(renderTypeWithLinks).join(', ')}</div>` : ''}
          <div><strong>Anotações:</strong> ${annotationsHtml}</div>
        </div>
      </div>

      <div class="meta-columns">
        <div class="panel" style="margin-bottom:0">
          <div class="panel-header"><h3>Dependências Injetadas / Colaboradores</h3></div>
          <div class="panel-body"><div class="chip-wrap">${depsHtml}</div></div>
        </div>

        <div class="panel" style="margin-bottom:0">
          <div class="panel-header"><h3>Exceções Relacionadas</h3></div>
          <div class="panel-body"><div class="chip-wrap">${exceptionsHtml}</div></div>
        </div>
      </div>

      ${enumBlock}
      ${endpointsBlock}

      ${
        attributesRows
          ? `<div class="panel">
              <div class="panel-header"><h3>${cls.kind === 'record' ? 'Componentes do Record' : 'Atributos da Classe'} (${cls.attributes.length})</h3></div>
              <div class="data-table-wrap">
                <table class="clean-table">
                  <thead><tr><th>Atributo</th><th>Tipo</th><th>Anotações JPA / Validação</th></tr></thead>
                  <tbody>${attributesRows}</tbody>
                </table>
              </div>
            </div>`
          : ''
      }

      <div class="section-heading">
        <h2>Métodos & Código de ${esc(cls.name)}</h2>
        <span>Clique em qualquer método para abrir sua assinatura, código real, relacionamentos e fluxo de execução</span>
      </div>

      <div class="tab-strip">
        <button type="button" class="tab-pill ${state.classTab === 'business' ? 'active' : ''}" data-class-tab="business">
          Métodos Públicos / Principais (${businessPublic.length})
        </button>
        ${
          privateHelpers.length > 0
            ? `<button type="button" class="tab-pill ${state.classTab === 'private' ? 'active' : ''}" data-class-tab="private">
                Métodos Privados (${privateHelpers.length})
              </button>`
            : ''
        }
        ${
          ctorsAndAccessors.length > 0
            ? `<button type="button" class="tab-pill ${state.classTab === 'constructors' ? 'active' : ''}" data-class-tab="constructors">
                Construtores & Getters/Setters (${ctorsAndAccessors.length})
              </button>`
            : ''
        }
        <button type="button" class="tab-pill ${state.classTab === 'source' ? 'active' : ''}" data-class-tab="source">
          Arquivo Completo (.java)
        </button>
      </div>

      ${activeTabBody}
    `;

    document.querySelectorAll('[data-class-tab]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.classTab = btn.getAttribute('data-class-tab');
        renderClassView(className);
      });
    });
  }

  // -------------------------------------------------------------------------
  // View 6: Área Interativa de Detalhes do Método (Código + Relações + Fluxo)
  // -------------------------------------------------------------------------
  function renderMethodView(methodId) {
    const entry = methodMap[methodId];
    if (!entry) return;
    const { method: m, cls } = entry;
    const layer = layerMap[cls.layer];

    const annBadges = m.annotations.length
      ? m.annotations.map((a) => `<span class="badge mono" style="background:var(--amber-soft);color:var(--amber)">${esc(a)}</span>`).join(' ')
      : '<span class="empty-rel-note">Nenhuma anotação direta no método</span>';

    const paramsHtml = m.parameters.length
      ? `
        <div class="data-table-wrap" style="margin-top:12px">
          <table class="clean-table">
            <thead><tr><th>Parâmetro Recebido</th><th>Tipo</th><th>Anotações</th></tr></thead>
            <tbody>
              ${m.parameters
                .map(
                  (p) => `
                <tr>
                  <td class="mono" style="font-weight:600">${esc(p.name || '—')}</td>
                  <td>${renderTypeWithLinks(p.type)}</td>
                  <td class="mono" style="font-size:0.74rem;color:var(--amber)">${p.annotations.map(esc).join(' ') || '—'}</td>
                </tr>`
                )
                .join('')}
            </tbody>
          </table>
        </div>`
      : '<p class="empty-rel-note" style="margin-top:10px">Este método não recebe parâmetros de entrada.</p>';

    // Diagrama Visual de Relacionamentos (Esquerda: Quem chama -> Centro: Método -> Direita: O que ele chama / Banco / Retorno)
    const leftNodes =
      m.callers.length > 0
        ? m.callers
            .map(
              (cId) =>
                `<button type="button" class="rel-node chip-clickable mono" data-goto-method="${esc(cId)}">↖ ${esc(cId.split('#')[0])}()</button>`
            )
            .join('')
        : `<div class="rel-node" style="color:var(--text-secondary)">${esc(m.callerNote)}</div>`;

    const rightItems = [
      ...m.callees.map(
        (cId) =>
          `<button type="button" class="rel-node chip-clickable mono" data-goto-method="${esc(cId)}">↘ ${esc(cId.split('#')[0])}()</button>`
      ),
      ...m.jpaInheritedCalls.map(
        (jc) => `<div class="rel-node mono" style="border-color:var(--amber)">🗄 ${esc(jc)}</div>`
      ),
      ...m.externalComponents.slice(0, 2).map(
        (ext) => `<div class="rel-node" style="border-color:var(--purple)">⚙ ${esc(ext)}</div>`
      )
    ];

    const rightNodes =
      rightItems.length > 0
        ? rightItems.slice(0, 6).join('')
        : `<div class="rel-node" style="color:var(--text-secondary)">Retorna diretamente <code>${esc(m.returnType)}</code> sem invocar outros métodos do projeto.</div>`;

    function renderClassLinkChips(names, emptyMsg) {
      if (!names || names.length === 0) {
        return `<span class="empty-rel-note">${esc(emptyMsg)}</span>`;
      }
      return `<div class="chip-wrap">${names
        .map((n) =>
          classMap[n]
            ? `<button type="button" class="chip chip-clickable mono" data-goto-class="${esc(n)}">${esc(n)} →</button>`
            : `<span class="chip mono">${esc(n)}</span>`
        )
        .join('')}</div>`;
    }

    function renderMethodLinkChips(ids, emptyMsg) {
      if (!ids || ids.length === 0) {
        return `<span class="empty-rel-note">${esc(emptyMsg)}</span>`;
      }
      return `<div class="chip-wrap">${ids
        .map(
          (id) =>
            `<button type="button" class="chip chip-clickable mono" data-goto-method="${esc(id)}">${esc(id.split('#')[0])}() →</button>`
        )
        .join('')}</div>`;
    }

    // Fluxo de Execução Visual
    const flowHtml = m.executionFlow
      .map(
        (step, idx) => `
        <div class="flow-step">
          <div class="flow-rail">
            <div class="flow-bullet">${idx + 1}</div>
            <div class="flow-line"></div>
          </div>
          <div class="flow-card">
            <div class="flow-card-head">
              <span class="flow-actor">${esc(step.actor)}</span>
              <span class="flow-action">${esc(step.action)}</span>
            </div>
            <div class="flow-detail">${esc(step.detail)}</div>
          </div>
        </div>`
      )
      .join('');

    // Outros métodos irmãos na mesma classe para facilitar navegação rápida na apresentação
    const siblings = cls.methods
      .filter((sib) => sib.category === 'business' && sib.id !== m.id)
      .slice(0, 10);

    mainStage.innerHTML = `
      <div class="hero-card" style="border-left: 5px solid ${layer.color}">
        <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:10px">
          <button type="button" class="chip chip-clickable" data-goto-layer="${esc(layer.id)}" style="border-color:${layer.color};color:${layer.color}">
            ${esc(layer.shortName)}
          </button>
          <button type="button" class="chip chip-clickable mono" data-goto-class="${esc(cls.name)}">
            Classe: ${esc(cls.name)}
          </button>
          <span class="badge ${m.visibility === 'private' ? 'badge-priv' : 'badge-pub'}">${esc(m.modifiers.join(' ') || m.visibility)}</span>
          ${m.endpoint ? `<span class="http-verb verb-${m.endpoint.httpMethod}">${m.endpoint.httpMethod} ${esc(m.endpoint.path)}</span>` : ''}
        </div>

        <h1 class="mono">${esc(cls.name)}.${esc(m.name)}()</h1>
        <p>${esc(m.description)}</p>
      </div>

      <!-- Assinatura e Contrato -->
      <div class="panel">
        <div class="panel-header">
          <h3>Assinatura, Parâmetros e Anotações</h3>
          <span class="mono" style="font-size:0.78rem;color:var(--text-muted)">Retorno: ${esc(m.returnType)}</span>
        </div>
        <div class="panel-body">
          <div class="code-box" style="margin-bottom:14px">
            <pre class="code-pre" style="padding:12px 18px"><code>${highlightJavaLine(m.signature)}</code></pre>
          </div>
          <div style="margin-bottom:10px"><strong>Anotações do método:</strong> ${annBadges}</div>
          <div><strong>Objetos Recebidos (Parâmetros):</strong></div>
          ${paramsHtml}
        </div>
      </div>

      <!-- Código-Fonte Real -->
      <div class="section-heading">
        <h2>Código-Fonte Real do Método</h2>
        <span>Extraído literalmente de ${esc(cls.filePath)}</span>
      </div>
      ${renderCodeBlock(m.code, m.lineStart, `${cls.name}.java — ${m.name}()`)}

      <!-- Mapa Visual de Relacionamentos do Método -->
      <div class="section-heading">
        <h2>Relação com Outras Partes do Sistema</h2>
        <span>Clique em qualquer método, DTO, Entity, Service, Repository ou Exception para navegar</span>
      </div>

      <div class="rel-diagram">
        <div class="rel-col">
          <div class="rel-col-label">Quem Chama (Entrada)</div>
          ${leftNodes}
        </div>
        <div class="rel-arrow">➔</div>
        <div class="rel-col">
          <div class="rel-node center-focus">
            <div style="font-size:0.72rem;text-transform:uppercase;color:var(--accent);font-weight:800">${esc(layer.shortName)}</div>
            <div class="mono" style="font-size:1rem;font-weight:800;margin:4px 0">${esc(cls.name)}.${esc(m.name)}()</div>
            <div class="mono" style="font-size:0.76rem;color:var(--text-secondary)">Retorna: ${esc(m.returnType)}</div>
          </div>
        </div>
        <div class="rel-arrow">➔</div>
        <div class="rel-col">
          <div class="rel-col-label">Colaboradores & Destino</div>
          ${rightNodes}
        </div>
      </div>

      <!-- Matriz Detalhada das 10 Dimensões de Relacionamento -->
      <div class="rel-matrix">
        <div class="rel-box">
          <div class="rel-box-title">1. Quem chama esse método (Chamadores)</div>
          ${m.callers.length > 0 ? renderMethodLinkChips(m.callers, '') : `<span class="empty-rel-note">${esc(m.callerNote)}</span>`}
        </div>

        <div class="rel-box">
          <div class="rel-box-title">2. Quais métodos/construtores ele chama</div>
          ${
            m.callees.length > 0 || m.jpaInheritedCalls.length > 0
              ? `<div class="chip-wrap">
                  ${m.callees.map((id) => `<button type="button" class="chip chip-clickable mono" data-goto-method="${esc(id)}">${esc(id.split('#')[0])}() →</button>`).join('')}
                  ${m.jpaInheritedCalls.map((jc) => `<span class="chip mono">${esc(jc)}</span>`).join('')}
                </div>`
              : '<span class="empty-rel-note">Não invoca outros métodos de classes do projeto diretamente.</span>'
          }
        </div>

        <div class="rel-box">
          <div class="rel-box-title">3. Objetos Recebidos (Entrada)</div>
          ${
            m.parameters.length > 0
              ? `<div class="chip-wrap">${m.parameters.map((p) => renderTypeWithLinks(`${p.type} ${p.name}`)).join(' ')}</div>`
              : '<span class="empty-rel-note">Nenhum objeto recebido por parâmetro.</span>'
          }
        </div>

        <div class="rel-box">
          <div class="rel-box-title">4. Objeto Retornado (Saída)</div>
          <div>${renderTypeWithLinks(m.returnType)}</div>
        </div>

        <div class="rel-box">
          <div class="rel-box-title">5. Service(s) Utilizado(s)</div>
          ${renderClassLinkChips(m.servicesUsed, 'Nenhum outro Service utilizado diretamente.')}
        </div>

        <div class="rel-box">
          <div class="rel-box-title">6. Repository(ies) Utilizado(s)</div>
          ${renderClassLinkChips(m.repositoriesUsed, 'Nenhum Repository acionado diretamente neste método.')}
        </div>

        <div class="rel-box">
          <div class="rel-box-title">7. DTO(s) Utilizado(s)</div>
          ${renderClassLinkChips(m.dtosUsed, 'Nenhum DTO referenciado diretamente.')}
        </div>

        <div class="rel-box">
          <div class="rel-box-title">8. Entity / Enum(s) Utilizado(s)</div>
          ${renderClassLinkChips(m.entitiesUsed, 'Nenhuma Entity ou Enum referenciado diretamente.')}
        </div>

        <div class="rel-box">
          <div class="rel-box-title">9. Exceções que Podem Ser Lançadas</div>
          ${
            m.exceptionsThrown.length > 0
              ? `<div class="chip-wrap">${m.exceptionsThrown
                  .map((ex) =>
                    classMap[ex]
                      ? `<button type="button" class="badge badge-ex chip-clickable" data-goto-class="${esc(ex)}">${esc(ex)} →</button>`
                      : `<span class="badge badge-ex">${esc(ex)}</span>`
                  )
                  .join('')}</div>`
              : '<span class="empty-rel-note">Nenhuma exceção explícita identificada no código analisado.</span>'
          }
        </div>

        <div class="rel-box">
          <div class="rel-box-title">10. Componentes Externos / Frameworks Envolvidos</div>
          ${
            m.externalComponents.length > 0
              ? `<div class="chip-wrap">${m.externalComponents.map((c) => `<span class="chip">${esc(c)}</span>`).join('')}</div>`
              : '<span class="empty-rel-note">Apenas execução Java padrão em memória.</span>'
          }
        </div>
      </div>

      <!-- Fluxo de Execução Passo a Passo -->
      <div class="section-heading">
        <h2>Fluxo de Execução em Tempo de Execução</h2>
        <span>Sequência passo a passo desencadeada quando ${esc(m.name)}() é executado</span>
      </div>
      <div class="panel">
        <div class="panel-body">
          <div class="flow-timeline">${flowHtml}</div>
        </div>
      </div>

      ${
        siblings.length > 0
          ? `<div class="panel">
              <div class="panel-header"><h3>Outros Métodos em ${esc(cls.name)}</h3></div>
              <div class="panel-body">
                <div class="chip-wrap">
                  ${siblings.map((s) => `<button type="button" class="chip chip-clickable mono" data-goto-method="${esc(s.id)}">${esc(s.name)}()</button>`).join('')}
                </div>
              </div>
            </div>`
          : ''
      }
    `;
  }

  // -------------------------------------------------------------------------
  // Renderizador Principal
  // -------------------------------------------------------------------------
  function renderAll() {
    renderSidebar();
    renderBreadcrumb();
    renderTrailBanner();

    if (state.view === 'home') renderHomeView();
    else if (state.view === 'architecture') renderArchitectureView();
    else if (state.view === 'endpoints') renderEndpointsView();
    else if (state.view === 'layer') renderLayerView(state.layerId);
    else if (state.view === 'class') renderClassView(state.className);
    else if (state.view === 'method') renderMethodView(state.methodId);
  }

  // -------------------------------------------------------------------------
  // Busca Global Instantânea (Classe, Método, Endpoint, DTO, Entity, Repo, Service)
  // -------------------------------------------------------------------------
  function performSearch(query) {
    const q = query.trim().toLowerCase();
    if (!q && state.searchFilter === 'ALL') {
      searchDropdown.classList.add('hidden');
      return;
    }

    const filterOptions = [
      ['ALL', 'Tudo'],
      ['CLASS', 'Classes'],
      ['METHOD', 'Métodos'],
      ['ENDPOINT', 'Endpoints'],
      ['SERVICE', 'Service'],
      ['DTO', 'DTO'],
      ['ENTITY', 'Entity/Enum'],
      ['REPO', 'Repository']
    ];

    const results = [];

    // 1. Endpoints
    if (['ALL', 'ENDPOINT'].includes(state.searchFilter)) {
      for (const ep of DATA.endpoints) {
        const hay = `${ep.httpMethod} ${ep.paths.join(' ')} ${ep.summary}`.toLowerCase();
        if (!q || hay.includes(q)) {
          results.push({
            badge: `${ep.httpMethod}`,
            badgeClass: `http-verb verb-${ep.httpMethod}`,
            title: ep.paths[0],
            sub: `${ep.summary} (${ep.methodId})`,
            onSelect: () => navigateTo({ view: 'method', methodId: ep.methodId })
          });
        }
      }
    }

    // 2. Classes (filtradas por tipo se aplicável)
    for (const cls of DATA.classes) {
      const f = state.searchFilter;
      if (f === 'METHOD' || f === 'ENDPOINT') continue;
      if (f === 'SERVICE' && cls.layer !== 'service') continue;
      if (f === 'DTO' && cls.layer !== 'dto') continue;
      if (f === 'ENTITY' && cls.layer !== 'model') continue;
      if (f === 'REPO' && cls.layer !== 'repository') continue;

      const hay = `${cls.name} ${cls.packageName} ${cls.responsibility}`.toLowerCase();
      if (!q || hay.includes(q)) {
        results.push({
          badge: layerMap[cls.layer].shortName,
          badgeStyle: `color:${layerMap[cls.layer].color};border:1px solid ${layerMap[cls.layer].color}`,
          title: cls.name,
          sub: cls.responsibility,
          onSelect: () => navigateTo({ view: 'class', className: cls.name, classTab: 'business' })
        });
      }
    }

    // 3. Métodos
    if (['ALL', 'METHOD', 'SERVICE', 'REPO'].includes(state.searchFilter)) {
      for (const cls of DATA.classes) {
        if (state.searchFilter === 'SERVICE' && cls.layer !== 'service') continue;
        if (state.searchFilter === 'REPO' && cls.layer !== 'repository') continue;

        for (const m of cls.methods) {
          if (m.isRecordCanonical) continue;
          if (m.category === 'accessor' && q.length < 3) continue;
          const hay = `${cls.name}.${m.name} ${m.signature} ${m.description}`.toLowerCase();
          if (!q || hay.includes(q)) {
            results.push({
              badge: 'Método',
              badgeClass: 'badge badge-kind',
              title: `${cls.name}.${m.name}()`,
              sub: m.description,
              onSelect: () => navigateTo({ view: 'method', methodId: m.id })
            });
          }
        }
      }
    }

    const limited = results.slice(0, 28);
    const pillsHtml = filterOptions
      .map(
        ([code, label]) =>
          `<button type="button" class="s-pill ${state.searchFilter === code ? 'active' : ''}" data-s-filter="${code}">${label}</button>`
      )
      .join('');

    const itemsHtml =
      limited.length > 0
        ? limited
            .map(
              (r, idx) => `
              <button type="button" class="search-result-item" data-sr-idx="${idx}">
                <div class="sr-main">
                  <span class="sr-title">${esc(r.title)}</span>
                  <span class="sr-sub">${esc(r.sub)}</span>
                </div>
                <span class="${r.badgeClass || 'badge'}" style="${r.badgeStyle || ''}">${esc(r.badge)}</span>
              </button>`
            )
            .join('')
        : '<div style="padding:14px;color:var(--text-muted);font-size:0.83rem">Nenhum resultado encontrado.</div>';

    searchDropdown.innerHTML = `<div class="search-filter-bar">${pillsHtml}</div>${itemsHtml}`;
    searchDropdown.classList.remove('hidden');

    searchDropdown.querySelectorAll('[data-s-filter]').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        state.searchFilter = btn.getAttribute('data-s-filter');
        performSearch(searchInput.value);
        searchInput.focus();
      });
    });

    searchDropdown.querySelectorAll('[data-sr-idx]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const idx = Number(btn.getAttribute('data-sr-idx'));
        searchDropdown.classList.add('hidden');
        searchInput.value = '';
        limited[idx]?.onSelect();
      });
    });
  }

  // -------------------------------------------------------------------------
  // Event Delegation Global & Atalhos de Teclado
  // -------------------------------------------------------------------------
  document.addEventListener('click', (e) => {
    const target = e.target;
    if (!(target instanceof Element)) return;

    const copyBtn = target.closest('[data-copy]');
    if (copyBtn) {
      const raw = decodeURIComponent(copyBtn.getAttribute('data-copy') || '');
      navigator.clipboard?.writeText(raw);
      const prev = copyBtn.textContent;
      copyBtn.textContent = '✓ Copiado!';
      setTimeout(() => { copyBtn.textContent = prev; }, 1600);
      return;
    }

    const toggleLayerBtn = target.closest('[data-toggle-layer]');
    if (toggleLayerBtn) {
      const lid = toggleLayerBtn.getAttribute('data-toggle-layer');
      if (state.expandedLayers.has(lid)) state.expandedLayers.delete(lid);
      else state.expandedLayers.add(lid);
      renderSidebar();
      return;
    }

    const gotoMethodEl = target.closest('[data-goto-method]');
    if (gotoMethodEl) {
      const mid = gotoMethodEl.getAttribute('data-goto-method');
      if (methodMap[mid]) navigateTo({ view: 'method', methodId: mid });
      return;
    }

    const gotoClassEl = target.closest('[data-goto-class]');
    if (gotoClassEl) {
      const cname = gotoClassEl.getAttribute('data-goto-class');
      if (classMap[cname]) navigateTo({ view: 'class', className: cname, classTab: 'business' });
      return;
    }

    const gotoLayerEl = target.closest('[data-goto-layer]');
    if (gotoLayerEl) {
      const lid = gotoLayerEl.getAttribute('data-goto-layer');
      if (layerMap[lid]) navigateTo({ view: 'layer', layerId: lid });
      return;
    }

    const gotoArchEl = target.closest('[data-goto-arch]');
    if (gotoArchEl) {
      navigateTo({ view: 'architecture' });
      return;
    }

    const navBtn = target.closest('[data-nav]');
    if (navBtn) {
      navigateTo({ view: navBtn.getAttribute('data-nav') });
      return;
    }

    const kpiBtn = target.closest('[data-kpi-action]');
    if (kpiBtn) {
      const act = kpiBtn.getAttribute('data-kpi-action');
      if (act === 'architecture') navigateTo({ view: 'architecture' });
      else if (act === 'endpoints') navigateTo({ view: 'endpoints' });
      else if (act.startsWith('layer:')) navigateTo({ view: 'layer', layerId: act.slice(6) });
      return;
    }

    const trailBtn = target.closest('[data-start-trail]');
    if (trailBtn) {
      startTrail(trailBtn.getAttribute('data-start-trail'));
      return;
    }

    if (!target.closest('#searchWrapper')) {
      searchDropdown.classList.add('hidden');
    }
  });

  document.getElementById('brandHomeBtn').addEventListener('click', () => navigateTo({ view: 'home' }));
  backBtn.addEventListener('click', goBack);

  document.getElementById('mobileMenuBtn').addEventListener('click', () => {
    appShell.classList.toggle('sidebar-open');
  });
  document.getElementById('sidebarBackdrop').addEventListener('click', () => {
    appShell.classList.remove('sidebar-open');
  });

  // Busca
  searchInput.addEventListener('focus', () => {
    if (searchInput.value.trim() || state.searchFilter !== 'ALL') {
      performSearch(searchInput.value);
    }
  });
  searchInput.addEventListener('input', () => performSearch(searchInput.value));

  // Controles de Projetor (Fonte e Tema)
  document.getElementById('fontIncBtn').addEventListener('click', () => {
    if (state.fontScaleIndex < FONT_SIZES.length - 1) {
      state.fontScaleIndex++;
      document.documentElement.style.setProperty('--base-font-size', FONT_SIZES[state.fontScaleIndex]);
    }
  });
  document.getElementById('fontDecBtn').addEventListener('click', () => {
    if (state.fontScaleIndex > 0) {
      state.fontScaleIndex--;
      document.documentElement.style.setProperty('--base-font-size', FONT_SIZES[state.fontScaleIndex]);
    }
  });

  const themeToggleBtn = document.getElementById('themeToggleBtn');
  themeToggleBtn.addEventListener('click', () => {
    const html = document.documentElement;
    const next = html.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
    html.setAttribute('data-theme', next);
    themeToggleBtn.textContent = next === 'dark' ? '☀ Tema' : '🌙 Tema';
  });

  // Teclado: Ctrl+K ou '/' para busca, Esc para fechar busca, Setas para trilha ativa
  document.addEventListener('keydown', (e) => {
    const tag = document.activeElement?.tagName;
    const inInput = tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT';

    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
      e.preventDefault();
      searchInput.focus();
      performSearch(searchInput.value);
      return;
    }
    if (e.key === '/' && !inInput) {
      e.preventDefault();
      searchInput.focus();
      performSearch(searchInput.value);
      return;
    }
    if (e.key === 'Escape') {
      searchDropdown.classList.add('hidden');
      searchInput.blur();
      return;
    }
    if (!inInput && state.activeTrail) {
      if (e.key === 'ArrowRight') goToTrailStep(state.activeTrail.stepIndex + 1);
      else if (e.key === 'ArrowLeft') goToTrailStep(state.activeTrail.stepIndex - 1);
    }
  });

  // Inicialização
  loadFromInitialHash();
  renderAll();
})();
