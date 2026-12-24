(() => {
  const body = document.body;
  const menuButton = document.querySelector('[data-menu-toggle]');
  const backdrop = document.querySelector('[data-menu-backdrop]');
  const sidebar = document.querySelector('.menu');

  const setMenu = (open) => {
    body.classList.toggle('nav-open', open);
    menuButton?.setAttribute('aria-expanded', String(open));
  };

  menuButton?.addEventListener('click', () => setMenu(!body.classList.contains('nav-open')));
  backdrop?.addEventListener('click', () => setMenu(false));
  sidebar?.addEventListener('click', (event) => {
    if (event.target.closest('a') && window.innerWidth < 992) setMenu(false);
  });
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') setMenu(false);
  });

  const currentPath = window.location.pathname.replace(/\/$/, '') || '/';
  const matchingLinks = [...document.querySelectorAll('.menu .menu__item[href]')].filter((link) => {
    const path = new URL(link.href, window.location.origin).pathname.replace(/\/$/, '') || '/';
    return path === currentPath || (path !== '/' && currentPath.startsWith(`${path}/`));
  }).sort((first, second) => second.pathname.length - first.pathname.length);
  const activeLink = matchingLinks[0];
  if (activeLink) activeLink.setAttribute('aria-current', 'page');

  // Troca de tema Forno | Cantina (o <head> já aplicou o tema salvo antes dos CSS)
  const marcarTema = (tema) => {
    document.querySelectorAll('[data-tema-escolher]').forEach((botao) => {
      botao.setAttribute('aria-pressed', String(botao.dataset.temaEscolher === tema));
    });
  };
  marcarTema(document.documentElement.dataset.tema);
  document.addEventListener('click', (event) => {
    const botao = event.target.closest('[data-tema-escolher]');
    if (!botao) return;
    const tema = botao.dataset.temaEscolher; // "forno" | "cantina"
    document.documentElement.dataset.tema = tema;
    document.documentElement.dataset.bsTheme = tema === 'forno' ? 'dark' : 'light';
    try { localStorage.setItem('sige-tema', tema); } catch (erro) { /* navegação privada */ }
    marcarTema(tema);
  });

  // Avisos flutuantes: fecham no ×; os que não são erro somem sozinhos após 6 s
  // (esperam enquanto o mouse ou o foco estiver sobre eles).
  const fecharAviso = (aviso) => {
    const grupo = aviso.closest('.avisos');
    aviso.remove();
    if (grupo && !grupo.querySelector('[data-aviso]')) grupo.remove();
  };
  document.addEventListener('click', (event) => {
    const botao = event.target.closest('[data-aviso-fechar]');
    if (botao) fecharAviso(botao.closest('[data-aviso]'));
  });
  document.querySelectorAll('[data-aviso]:not([role="alert"])').forEach((aviso) => {
    const tentarFechar = () => {
      if (aviso.matches(':hover, :focus-within')) setTimeout(tentarFechar, 2000);
      else fecharAviso(aviso);
    };
    setTimeout(tentarFechar, 6000);
  });

  // Filtros com chips de rádio: escolher um chip já envia o formulário GET
  document.addEventListener('change', (event) => {
    const opcao = event.target.closest?.('[data-filtro-auto] input[type="radio"]');
    if (opcao) opcao.form.requestSubmit();
  });

  // Chips que filtram as linhas de uma tabela no navegador (data-situacao="baixo negativo"...)
  document.querySelectorAll('[data-filtro-tabela]').forEach((grupo) => {
    const tabela = document.getElementById(grupo.dataset.filtroTabela);
    if (!tabela) return;
    const linhas = [...tabela.querySelectorAll('tbody tr[data-situacao]')];
    const vazio = tabela.parentElement.querySelector('[data-filtro-vazio]');
    const chips = [...grupo.querySelectorAll('[data-filtro]')];
    const combina = (linha, filtro) => !filtro || linha.dataset.situacao.split(' ').includes(filtro);
    chips.forEach((chip) => {
      const qtd = chip.querySelector('[data-filtro-qtd]');
      if (qtd) qtd.textContent = linhas.filter((linha) => combina(linha, chip.dataset.filtro)).length;
    });
    grupo.hidden = false;
    grupo.addEventListener('click', (event) => {
      const chip = event.target.closest('[data-filtro]');
      if (!chip) return;
      chips.forEach((outro) => outro.setAttribute('aria-pressed', String(outro === chip)));
      let visiveis = 0;
      linhas.forEach((linha) => {
        linha.hidden = !combina(linha, chip.dataset.filtro);
        if (!linha.hidden) visiveis += 1;
      });
      if (vazio) vazio.hidden = visiveis > 0;
    });
  });

  // Passo-a-passo: − e + mudam o número (respeitando min e max) e enviam o formulário
  document.addEventListener('click', (event) => {
    const botao = event.target.closest('[data-passo]');
    if (!botao) return;
    const campo = botao.closest('[data-passo-a-passo]')?.querySelector('input[type="number"]');
    if (!campo) return;
    const minimo = campo.min === '' ? -Infinity : Number(campo.min);
    const maximo = campo.max === '' ? Infinity : Number(campo.max);
    const atual = Number(campo.value) || 0;
    campo.value = Math.min(maximo, Math.max(minimo, atual + Number(botao.dataset.passo)));
    campo.dispatchEvent(new Event('change', { bubbles: true }));
    if (botao.closest('form') && !('passoSemEnvio' in botao.closest('[data-passo-a-passo]').dataset)) botao.closest('form').requestSubmit();
  });

  // Envio de arquivo: mostra o nome escolhido; no envio, o botão indica que está carregando
  document.addEventListener('change', (event) => {
    const arquivo = event.target.closest?.('input[type="file"]');
    const nome = arquivo?.form?.querySelector('[data-arquivo-nome]');
    if (nome) nome.textContent = arquivo.files.length ? `Arquivo: ${arquivo.files[0].name}` : '';
  });
  document.addEventListener('submit', (event) => {
    const form = event.target;
    if (!form.matches('[data-carregando]')) return;
    const botao = form.querySelector('button[type="submit"]');
    if (!botao) return;
    botao.setAttribute('aria-busy', 'true');
    botao.textContent = form.dataset.carregando;
  });

  const dashboardTabs = document.querySelector('[data-dashboard-tabs]');
  if (dashboardTabs) {
    const tabs = [...dashboardTabs.querySelectorAll('[data-dashboard-tab]')];
    const panels = [...document.querySelectorAll('[data-dashboard-panel]')];
    const availableTabs = tabs.map((tab) => tab.dataset.dashboardTab);

    const showDashboardPanel = (name, moveFocus = false) => {
      if (!availableTabs.includes(name)) return;
      tabs.forEach((tab) => {
        const selected = tab.dataset.dashboardTab === name;
        tab.setAttribute('aria-selected', String(selected));
        tab.tabIndex = selected ? 0 : -1;
        if (selected && moveFocus) tab.focus();
      });
      panels.forEach((panel) => {
        panel.hidden = panel.dataset.dashboardPanel !== name;
      });
      window.history.replaceState(null, '', `#${name}`);
    };

    dashboardTabs.classList.add('dashboard-tabs-ready');
    const initialTab = availableTabs.includes(window.location.hash.slice(1)) ? window.location.hash.slice(1) : 'vendas';
    showDashboardPanel(initialTab);
    tabs.forEach((tab, index) => {
      tab.addEventListener('click', () => showDashboardPanel(tab.dataset.dashboardTab));
      tab.addEventListener('keydown', (event) => {
        if (!['ArrowLeft', 'ArrowRight'].includes(event.key)) return;
        event.preventDefault();
        const offset = event.key === 'ArrowRight' ? 1 : -1;
        const nextIndex = (index + offset + tabs.length) % tabs.length;
        showDashboardPanel(tabs[nextIndex].dataset.dashboardTab, true);
      });
    });
  }

  document.querySelectorAll('form input:not([type="checkbox"]):not([type="radio"]):not([type="hidden"]), form select, form textarea').forEach((control) => {
    if (control.tagName === 'SELECT') control.classList.add('form-select');
    else control.classList.add('form-control');
  });

  document.querySelectorAll('input[type="number"]').forEach((input) => {
    input.inputMode = input.step === '1' ? 'numeric' : 'decimal';
  });

  document.addEventListener('input', (event) => {
    const input = event.target.closest?.('input[type="number"]');
    if (input) input.dataset.numberEdited = 'true';
  });
  document.addEventListener('focusout', (event) => {
    const input = event.target.closest?.('input[type="number"]');
    if (!input || input.dataset.numberEdited !== 'true') return;
    if (!input.step || input.step === '1' || input.step === 'any' || input.value === '') return;
    const value = Number(input.value);
    if (!Number.isFinite(value)) return;
    input.value = value.toFixed(2).replace(/\.00$/, '').replace(/(\.\d)0$/, '$1');
    delete input.dataset.numberEdited;
  });
})();
