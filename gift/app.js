(function () {
  'use strict';
  var WHATS = '5541920000196';
  var CATS = window.GIFT_CATEGORIAS, PRODS = window.GIFT_PRODUTOS, CORES = window.GIFT_CORES;
  var $ = function (s) { return document.querySelector(s); };
  var el = function (tag, cls, html) { var e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
  var esc = function (s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  var nomeCat = function (id) { var c = CATS.find(function (x) { return x.id === id; }); return c ? c.nome : ''; };
  var linkWa = function (msg) { return 'https://wa.me/' + WHATS + '?text=' + encodeURIComponent(msg); };
  var abrirWa = function (msg) { window.open(linkWa(msg), '_blank', 'noopener'); };

  $('#ano').textContent = new Date().getFullYear();

  // Links de WhatsApp com mensagem pronta
  document.querySelectorAll('.js-wa').forEach(function (a) {
    a.href = linkWa(a.dataset.msg || 'Oi! Vim pelo site da Gift Momentos.');
    a.target = '_blank'; a.rel = 'noopener';
  });

  // Menu no celular
  var menu = $('#menu'), btnMenu = $('#btnMenu');
  btnMenu.addEventListener('click', function () {
    var ab = menu.classList.toggle('aberto'); btnMenu.setAttribute('aria-expanded', ab);
  });
  menu.addEventListener('click', function (e) { if (e.target.tagName === 'A') { menu.classList.remove('aberto'); btnMenu.setAttribute('aria-expanded', 'false'); } });

  // Filtros e grade
  var filtros = $('#filtros'), grade = $('#grade'), catDesc = $('#catDesc'), atual = 'todos';
  [{ id: 'todos', nome: 'Todos' }].concat(CATS).forEach(function (c) {
    var b = el('button', null, esc(c.nome)); b.type = 'button'; b.setAttribute('role', 'tab'); b.dataset.cat = c.id;
    b.addEventListener('click', function () { atual = c.id; desenharGrade(); history.replaceState(null, '', '#colecao'); });
    filtros.appendChild(b);
  });

  function bolinhas(p) {
    var max = 6, h = '';
    p.cores.slice(0, max).forEach(function (c) { h += '<i style="background:' + (CORES[c] || '#ccc') + '" title="' + esc(c) + '"></i>'; });
    var n = p.cores.length;
    return h + '<small>' + n + (n === 1 ? ' cor' : ' cores') + '</small>';
  }

  function desenharGrade() {
    filtros.querySelectorAll('button').forEach(function (b) { b.setAttribute('aria-selected', b.dataset.cat === atual); });
    var c = CATS.find(function (x) { return x.id === atual; });
    catDesc.textContent = c ? c.desc : 'Todos os modelos, do P ao G3 e do 2 ao 14.';
    grade.innerHTML = '';
    PRODS.filter(function (p) { return atual === 'todos' || p.cat === atual; }).forEach(function (p) {
      var card = el('button', 'card'); card.type = 'button';
      card.innerHTML =
        '<div class="card-foto">' + (p.destaque ? '<span class="etq">' + esc(p.destaque) + '</span>' : '') +
        '<img src="img/' + p.id + '.jpg" alt="' + esc(p.nome) + '" loading="lazy"></div>' +
        '<div class="card-txt"><h3>' + esc(p.nome) + '</h3><p>' + esc(p.tecido) + ' · ' + esc(p.tamanhos[0] + ' ao ' + p.tamanhos[p.tamanhos.length - 1]) + '</p>' +
        '<div class="bolinhas">' + bolinhas(p) + '</div><span class="ver">Ver detalhes →</span></div>';
      card.addEventListener('click', function () { abrirProduto(p.id); });
      grade.appendChild(card);
    });
  }
  desenharGrade();

  // Detalhe do produto
  var modal = $('#modal'), prod = null, corSel = null;
  function abrirProduto(id) {
    prod = PRODS.find(function (p) { return p.id === id; }); if (!prod) return;
    corSel = prod.cores.length === 1 ? prod.cores[0] : null;
    $('#mFoto').src = 'img/' + prod.id + '.jpg'; $('#mFoto').alt = prod.nome;
    $('#mCat').textContent = nomeCat(prod.cat);
    $('#mNome').textContent = prod.nome;
    $('#mTecido').textContent = prod.tecido;
    $('#mSpecs').innerHTML = prod.specs.map(function (s) { return '<div><b>' + esc(s[0]) + '</b><small>' + esc(s[1]) + '</small></div>'; }).join('');
    $('#mSelos').innerHTML = prod.selos.map(function (s) { return '<span>' + esc(s) + '</span>'; }).join('');
    $('#mObs').textContent = prod.obs || '';
    var cores = $('#mCores'); cores.innerHTML = '';
    prod.cores.forEach(function (c) {
      var b = el('button'); b.type = 'button'; b.style.background = CORES[c] || '#ccc'; b.title = c;
      b.setAttribute('aria-label', c); b.setAttribute('aria-pressed', c === corSel);
      b.addEventListener('click', function () { corSel = c; marcarCor(); });
      cores.appendChild(b);
    });
    marcarCor();
    $('#mQtds').innerHTML = prod.tamanhos.map(function (t) {
      return '<label>' + esc(t) + '<input type="number" min="0" step="1" inputmode="numeric" placeholder="0" data-tam="' + esc(t) + '"></label>';
    }).join('');
    var med = $('#mMedidas'), tab = $('#mTabela');
    if (prod.medidas) {
      var cols = prod.medidas[0].length - 1, letras = 'ABC'.slice(0, cols).split('');
      tab.innerHTML = '<table><thead><tr><th></th>' + letras.map(function (l) { return '<th>' + l + '</th>'; }).join('') + '</tr></thead><tbody>' +
        prod.medidas.map(function (r) { return '<tr>' + r.map(function (v) { return '<td>' + esc(v) + '</td>'; }).join('') + '</tr>'; }).join('') +
        '</tbody></table><p class="mini">' + esc(prod.legenda) + ' · As medições podem ter variações mínimas.</p>';
    } else {
      tab.innerHTML = '<p class="mini">Medidas sob consulta. Pergunte no WhatsApp.</p>';
    }
    med.open = false;
    $('#mAviso').textContent = '';
    if (typeof modal.showModal === 'function') modal.showModal(); else modal.setAttribute('open', '');
    if (location.hash !== '#p-' + prod.id) history.pushState(null, '', '#p-' + prod.id);
  }
  function marcarCor() {
    $('#mCores').querySelectorAll('button').forEach(function (b) { b.setAttribute('aria-pressed', b.title === corSel); });
    $('#mCorNome').textContent = corSel ? '· ' + corSel : '· escolha uma';
  }
  function lerQtds() {
    var q = {}, total = 0;
    $('#mQtds').querySelectorAll('input').forEach(function (i) { var n = parseInt(i.value, 10); if (n > 0) { q[i.dataset.tam] = n; total += n; } });
    return { q: q, total: total };
  }
  function validar() {
    var r = lerQtds();
    if (!corSel) { $('#mAviso').textContent = 'Escolha uma cor.'; return null; }
    if (!r.total) { $('#mAviso').textContent = 'Coloque a quantidade em pelo menos um tamanho.'; return null; }
    return r;
  }
  function fecharModal() { if (modal.open) modal.close(); }
  modal.addEventListener('close', function () { if (/^#p-/.test(location.hash)) history.replaceState(null, '', '#colecao'); });
  modal.querySelector('[data-fechar]').addEventListener('click', fecharModal);
  modal.addEventListener('click', function (e) { if (e.target === modal) fecharModal(); });

  $('#mAdd').addEventListener('click', function () {
    var r = validar(); if (!r) return;
    lista.push({ id: prod.id, cor: corSel, q: r.q }); salvar(); desenharLista();
    var b = $('#abrirLista'); b.classList.remove('pulo'); void b.offsetWidth; b.classList.add('pulo');
    fecharModal(); abrirLista();
  });
  $('#mWa').addEventListener('click', function () {
    var r = lerQtds();
    var msg = 'Oi, Pâmela! Quero um orçamento da *' + prod.nome + '*' + (corSel ? ', cor ' + corSel : '') + '.';
    if (r.total) msg += '\nTamanhos: ' + fmtQ(r.q) + ' (total ' + r.total + ')';
    msg += '\n\nA minha ideia de estampa é: ';
    abrirWa(msg);
  });

  // Lista de orçamento
  var lista = [];
  try { lista = JSON.parse(localStorage.getItem('gift-lista') || '[]'); } catch (e) { lista = []; }
  lista = lista.filter(function (i) { return PRODS.some(function (p) { return p.id === i.id; }); });
  function salvar() { try { localStorage.setItem('gift-lista', JSON.stringify(lista)); } catch (e) {} }
  function fmtQ(q) { return Object.keys(q).map(function (t) { return q[t] + ' ' + t; }).join(', '); }
  function soma(q) { return Object.keys(q).reduce(function (s, t) { return s + q[t]; }, 0); }

  var gaveta = $('#gaveta'), veu = $('#veu');
  function desenharLista() {
    var tot = lista.reduce(function (s, i) { return s + soma(i.q); }, 0);
    $('#contador').textContent = tot;
    var box = $('#gItens');
    if (!lista.length) { box.innerHTML = '<p class="vazio">Sua lista está vazia.<br>Escolha uma peça na coleção e adicione aqui.</p>'; return; }
    box.innerHTML = '';
    lista.forEach(function (it, idx) {
      var p = PRODS.find(function (x) { return x.id === it.id; });
      var d = el('div', 'item', '<img src="img/' + p.id + '.jpg" alt=""><div><b>' + esc(p.nome) + '</b><small>' + esc(it.cor) + ' · ' + esc(fmtQ(it.q)) + '</small><br><small>' + soma(it.q) + ' peças</small></div>');
      var rm = el('button', null, 'Remover'); rm.type = 'button';
      rm.addEventListener('click', function () { lista.splice(idx, 1); salvar(); desenharLista(); });
      d.appendChild(rm); box.appendChild(d);
    });
  }
  function abrirLista() { gaveta.classList.add('aberta'); gaveta.setAttribute('aria-hidden', 'false'); veu.classList.add('ativo'); }
  function fecharLista() { gaveta.classList.remove('aberta'); gaveta.setAttribute('aria-hidden', 'true'); veu.classList.remove('ativo'); }
  $('#abrirLista').addEventListener('click', abrirLista);
  $('#fecharLista').addEventListener('click', fecharLista);
  veu.addEventListener('click', fecharLista);
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') fecharLista(); });

  $('#gEnviar').addEventListener('click', function () {
    var nome = $('#gNome').value.trim(), ideia = $('#gIdeia').value.trim();
    var msg = 'Oi, Pâmela!' + (nome ? ' Aqui é ' + nome + '.' : '') + ' Montei esta lista no site da Gift Momentos:\n';
    if (lista.length) {
      var tot = 0;
      lista.forEach(function (it) {
        var p = PRODS.find(function (x) { return x.id === it.id; }); var n = soma(it.q); tot += n;
        msg += '\n• *' + p.nome + '* (' + it.cor + '): ' + fmtQ(it.q);
      });
      msg += '\n\nTotal: ' + tot + ' peças';
    } else {
      msg += '\n(ainda não escolhi as peças)';
    }
    msg += '\n\nIdeia/estampa: ' + (ideia || 'quero ajuda para criar');
    abrirWa(msg);
  });
  desenharLista();

  // Abrir produto direto pelo link (#p-comfort)
  function lerHash() {
    var m = location.hash.match(/^#p-(.+)$/);
    if (m) abrirProduto(m[1]); else fecharModal();
  }
  window.addEventListener('popstate', lerHash);
  lerHash();
})();
