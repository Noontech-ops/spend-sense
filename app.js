(function () {
  'use strict';

  var state = { transactions: [], analysis: null, activeTab: 'overview' };

  function $(sel) { return document.querySelector(sel); }
  function $$(sel) { return document.querySelectorAll(sel); }

  function init() {
    setupDropZone();
    setupPaste();
    setupTabs();
    setupThemeToggle();
    setupDemoData();
  }

  function setupDropZone() {
    var zone = $('#drop-zone');
    var fileInput = $('#file-input');

    zone.addEventListener('dragover', function (e) {
      e.preventDefault();
      zone.classList.add('drag-over');
    });
    zone.addEventListener('dragleave', function () {
      zone.classList.remove('drag-over');
    });
    zone.addEventListener('drop', function (e) {
      e.preventDefault();
      zone.classList.remove('drag-over');
      var file = e.dataTransfer.files[0];
      if (file) readFile(file);
    });
    zone.addEventListener('click', function () { fileInput.click(); });
    fileInput.addEventListener('change', function () {
      if (fileInput.files[0]) readFile(fileInput.files[0]);
    });
  }

  function setupPaste() {
    var textarea = $('#paste-area');
    var btn = $('#analyze-paste');
    btn.addEventListener('click', function () {
      var text = textarea.value.trim();
      if (text) processData(text);
    });
    textarea.addEventListener('keydown', function (e) {
      if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') {
        var text = textarea.value.trim();
        if (text) processData(text);
      }
    });
  }

  function setupTabs() {
    $$('.tab-btn').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var tab = btn.dataset.tab;
        $$('.tab-btn').forEach(function (b) { b.classList.remove('active'); });
        btn.classList.add('active');
        $$('.tab-panel').forEach(function (p) { p.classList.remove('active'); });
        $('#panel-' + tab).classList.add('active');
        state.activeTab = tab;
        if (state.analysis) renderTab(tab);
      });
    });
  }

  function setupThemeToggle() {
    var btn = $('#theme-toggle');
    var root = document.documentElement;
    var stored = null;
    try { stored = localStorage.getItem('spend-sense-theme'); } catch (e) {}
    if (stored) root.setAttribute('data-theme', stored);

    btn.addEventListener('click', function () {
      var current = root.getAttribute('data-theme');
      var next = current === 'light' ? 'dark' : 'light';
      root.setAttribute('data-theme', next);
      try { localStorage.setItem('spend-sense-theme', next); } catch (e) {}
      btn.textContent = next === 'light' ? '◑' : '◐';
      if (state.analysis) renderTab(state.activeTab);
    });
  }

  function setupDemoData() {
    var btn = $('#demo-btn');
    btn.addEventListener('click', function () {
      processData(generateDemoCSV());
    });
  }

  function generateDemoCSV() {
    var lines = ['Transaction Date,Post Date,Description,Category,Type,Amount'];
    var merchants = [
      { name: 'WHOLE FOODS MARKET', amounts: [45, 62, 78, 55, 90, 42] },
      { name: 'TRADER JOES', amounts: [35, 48, 52, 40] },
      { name: 'STARBUCKS', amounts: [5.75, 6.20, 4.95, 5.50, 6.80, 7.10, 5.25] },
      { name: 'UBER TRIP', amounts: [12, 18, 24, 15, 32, 9] },
      { name: 'NETFLIX.COM', amounts: [15.99] },
      { name: 'SPOTIFY USA', amounts: [10.99] },
      { name: 'AMAZON.COM', amounts: [29.99, 15.49, 89.99, 42.50, 7.99] },
      { name: 'SHELL OIL', amounts: [45.20, 52.30, 48.75, 55.10] },
      { name: 'ATT BILL PAYMENT', amounts: [85.00] },
      { name: 'PG&E UTILITY', amounts: [120.50, 135.20, 110.80, 145.30] },
      { name: 'CHIPOTLE', amounts: [11.50, 12.75, 10.25, 13.00] },
      { name: 'TARGET', amounts: [25.99, 45.50, 18.75, 32.00] },
      { name: 'CVS PHARMACY', amounts: [12.49, 8.99, 22.50] },
      { name: 'DELTA AIR LINES', amounts: [289.00, 345.00] },
      { name: 'AIRBNB', amounts: [185.00, 220.00] },
      { name: 'GYM MEMBERSHIP', amounts: [49.99] },
      { name: 'DOORDASH', amounts: [22.50, 18.75, 35.20, 28.90, 15.60] },
      { name: 'APPLE.COM/BILL', amounts: [2.99] },
      { name: 'AMC THEATRES', amounts: [15.50, 16.00] },
      { name: 'PAYROLL DEPOSIT', amounts: [-3200.00] },
    ];

    var now = new Date();
    for (var month = 5; month >= 0; month--) {
      for (var m = 0; m < merchants.length; m++) {
        var merch = merchants[m];
        var amts = merch.amounts;
        var isSubscription = amts.length === 1 && merch.name !== 'PAYROLL DEPOSIT';
        var isPayroll = merch.name === 'PAYROLL DEPOSIT';

        if (isPayroll) {
          var d1 = new Date(now.getFullYear(), now.getMonth() - month, 1);
          var d2 = new Date(now.getFullYear(), now.getMonth() - month, 15);
          lines.push(formatDemoLine(d1, merch.name, amts[0]));
          lines.push(formatDemoLine(d2, merch.name, amts[0]));
        } else if (isSubscription) {
          var d = new Date(now.getFullYear(), now.getMonth() - month, 5 + Math.floor(Math.random() * 3));
          lines.push(formatDemoLine(d, merch.name, amts[0]));
        } else {
          var count = Math.floor(Math.random() * amts.length) + 1;
          for (var c = 0; c < count; c++) {
            var day = Math.floor(Math.random() * 28) + 1;
            var d3 = new Date(now.getFullYear(), now.getMonth() - month, day);
            var amt = amts[Math.floor(Math.random() * amts.length)];
            amt = amt * (0.85 + Math.random() * 0.3);
            lines.push(formatDemoLine(d3, merch.name, amt));
          }
        }
      }
    }
    return lines.join('\n');
  }

  function formatDemoLine(date, merchant, amount) {
    var mm = String(date.getMonth() + 1).padStart(2, '0');
    var dd = String(date.getDate()).padStart(2, '0');
    var yyyy = date.getFullYear();
    var dateStr = mm + '/' + dd + '/' + yyyy;
    var hours = Math.floor(Math.random() * 24);
    void hours;
    return dateStr + ',' + dateStr + ',' + merchant + ',,' + (amount < 0 ? 'Credit' : 'Debit') + ',' + amount.toFixed(2);
  }

  function readFile(file) {
    var isPdf = file.type === 'application/pdf' || (file.name && file.name.toLowerCase().endsWith('.pdf'));
    if (isPdf) {
      var reader = new FileReader();
      reader.onload = function (e) { extractPdfText(e.target.result).then(processData).catch(function () { showError('Could not read PDF. Try exporting as CSV from your bank.'); }); };
      reader.readAsArrayBuffer(file);
    } else {
      var reader2 = new FileReader();
      reader2.onload = function (e) { processData(e.target.result); };
      reader2.readAsText(file);
    }
  }

  function extractPdfText(arrayBuffer) {
    if (typeof pdfjsLib === 'undefined') {
      return Promise.reject(new Error('PDF.js not loaded'));
    }
    return pdfjsLib.getDocument({ data: arrayBuffer }).promise.then(function (pdf) {
      var pages = [];
      for (var i = 1; i <= pdf.numPages; i++) { pages.push(i); }
      var allLines = [];
      return pages.reduce(function (chain, pageNum) {
        return chain.then(function () {
          return pdf.getPage(pageNum).then(function (page) {
            return page.getTextContent().then(function (content) {
              var lastY = null;
              var line = '';
              for (var j = 0; j < content.items.length; j++) {
                var item = content.items[j];
                if (lastY !== null && Math.abs(item.transform[5] - lastY) > 2) {
                  if (line.trim()) allLines.push(line.trim());
                  line = '';
                }
                line += item.str + ' ';
                lastY = item.transform[5];
              }
              if (line.trim()) allLines.push(line.trim());
            });
          });
        });
      }, Promise.resolve()).then(function () {
        return allLines.join('\n');
      });
    });
  }

  function processData(text) {
    $('#input-section').classList.add('collapsed');
    $('#results-section').classList.remove('hidden');

    var parsed = window.SpendParser.parse(text);
    if (parsed.error || parsed.transactions.length === 0) {
      showError(parsed.error || 'No transactions found');
      return;
    }

    $('#bank-detect').textContent = parsed.bankName;
    $('#txn-count').textContent = parsed.transactions.length;

    var categorized = window.SpendCategorizer.categorizeAll(parsed.transactions);
    state.transactions = categorized;

    state.analysis = window.SpendAnalyzer.analyze(categorized);
    renderAll();
  }

  function showError(msg) {
    $('#results-section').innerHTML = '<div class="error-card"><h3>Could not parse data</h3><p>' + msg + '</p><button onclick="location.reload()">Try again</button></div>';
  }

  function renderAll() {
    renderOverview();
    renderTab(state.activeTab);
  }

  function renderOverview() {
    var a = state.analysis;
    var totalSpend = state.transactions.reduce(function (s, t) {
      return t.amount < 0 ? s + Math.abs(t.amount) : s;
    }, 0);
    var months = a.monthlyTrends.months.length || 1;

    $('#stat-total').textContent = '$' + Math.round(totalSpend).toLocaleString();
    $('#stat-monthly').textContent = '$' + Math.round(totalSpend / months).toLocaleString();
    $('#stat-txns').textContent = state.transactions.length;
    $('#stat-personality').textContent = a.personality.type;

    renderPersonality(a.personality);
    renderInsightCards(a);
  }

  function renderPersonality(p) {
    var el = $('#personality-detail');
    var html = '<div class="personality-badge">' + p.type + '</div>';
    html += '<p class="personality-desc">' + getPersonalityDescription(p.type) + '</p>';
    html += '<div class="signal-bars">';
    var signals = p.signals || {};
    var keys = Object.keys(signals);
    for (var i = 0; i < keys.length; i++) {
      var val = Math.round(signals[keys[i]] * 100);
      html += '<div class="signal-bar"><span class="signal-label">' + keys[i] + '</span>';
      html += '<div class="bar-track"><div class="bar-fill" style="width:' + val + '%"></div></div>';
      html += '<span class="signal-val">' + val + '%</span></div>';
    }
    html += '</div>';
    el.innerHTML = html;
  }

  function getPersonalityDescription(type) {
    var desc = {
      'Planner': 'Consistent, predictable spending patterns. Bills paid on time, budget-conscious choices.',
      'Sprinter': 'Spending spikes around payday followed by lean periods. Income-driven cash flow cycles.',
      'Comfort Spender': 'Higher dining, coffee, and entertainment spend. Prioritizes experience and convenience.',
      'Subscriber': 'Heavy recurring charges. Multiple subscriptions adding up quietly over time.',
      'Minimalist': 'Low overall spend, concentrated in essentials. Tight budget or intentionally frugal.',
      'Oscillator': 'Highly variable month-to-month spending. Irregular patterns with occasional big swings.'
    };
    return desc[type] || 'Unique spending pattern that defies simple classification.';
  }

  function renderInsightCards(a) {
    var container = $('#insight-cards');
    var html = '';

    if (a.impulse && a.impulse.score > 0.3) {
      html += '<div class="insight-card warn"><div class="insight-icon">⚡</div>';
      html += '<h4>Impulse Spending</h4>';
      html += '<p>Score: ' + Math.round(a.impulse.score * 100) + '/100. ';
      if (a.impulse.lateNight > 0.3) html += 'Notable late-night purchases. ';
      if (a.impulse.microSpend > 0.4) html += 'Frequent small transactions add up. ';
      html += '</p></div>';
    }

    if (a.paydaySpikes && a.paydaySpikes.hasCycle) {
      html += '<div class="insight-card info"><div class="insight-icon">📅</div>';
      html += '<h4>Payday Pattern</h4>';
      html += '<p>Spending jumps ' + a.paydaySpikes.spikeFactor.toFixed(1) + 'x in the first 2 days after income. ';
      html += 'Pay cycle: ~' + a.paydaySpikes.interval + ' days.</p></div>';
    }

    if (a.subscriptions && a.subscriptions.subscriptions.length > 0) {
      var totalAnnual = a.subscriptions.totalAnnual;
      html += '<div class="insight-card info"><div class="insight-icon">🔄</div>';
      html += '<h4>' + a.subscriptions.subscriptions.length + ' Subscriptions Detected</h4>';
      html += '<p>$' + Math.round(totalAnnual).toLocaleString() + '/year in recurring charges ';
      html += '($' + Math.round(totalAnnual / 12) + '/month).</p></div>';
    }

    if (a.lifestyleCreep && a.lifestyleCreep.detected) {
      html += '<div class="insight-card warn"><div class="insight-icon">📈</div>';
      html += '<h4>Lifestyle Creep</h4>';
      html += '<p>Monthly spending grew ' + Math.round(a.lifestyleCreep.growthPct) + '% over the period. ';
      html += 'From $' + Math.round(a.lifestyleCreep.earlyAvg) + '/mo to $' + Math.round(a.lifestyleCreep.lateAvg) + '/mo.</p></div>';
    }

    if (!html) {
      html = '<div class="insight-card ok"><div class="insight-icon">✓</div>';
      html += '<h4>Looking Good</h4>';
      html += '<p>No major spending red flags detected. Consistent, controlled habits.</p></div>';
    }

    container.innerHTML = html;
  }

  function renderTab(tab) {
    if (!state.analysis) return;
    var a = state.analysis;

    if (tab === 'overview') {
      renderOverview();
    } else if (tab === 'categories') {
      var canvas = $('#treemap-canvas');
      if (canvas) window.SpendVisualizer.drawTreemap(canvas, a.categoryBreakdown);
      renderCategoryTable(a.categoryBreakdown);
    } else if (tab === 'timing') {
      var heatCanvas = $('#heatmap-canvas');
      if (heatCanvas) window.SpendVisualizer.drawHeatmap(heatCanvas, a.heatmap);
    } else if (tab === 'trends') {
      var trendCanvas = $('#trend-canvas');
      if (trendCanvas) window.SpendVisualizer.drawTrends(trendCanvas, a.monthlyTrends, function (cat) {
        return window.SpendCategorizer.getCategoryColor(cat);
      });
    } else if (tab === 'subscriptions') {
      var subCanvas = $('#sub-canvas');
      if (subCanvas) window.SpendVisualizer.drawSubscriptionTimeline(subCanvas, a.subscriptions);
      renderSubscriptionList(a.subscriptions);
    }
  }

  function renderCategoryTable(breakdown) {
    var el = $('#category-table');
    if (!el) return;
    var html = '<table><thead><tr><th>Category</th><th>Transactions</th><th>Total</th><th>%</th></tr></thead><tbody>';
    var cats = breakdown.categories.filter(function (c) { return c.total > 0; });
    cats.sort(function (a, b) { return b.total - a.total; });
    for (var i = 0; i < cats.length; i++) {
      var c = cats[i];
      var color = window.SpendCategorizer.getCategoryColor(c.category);
      html += '<tr><td><span class="cat-dot" style="background:' + color + '"></span>' + c.category + '</td>';
      html += '<td>' + c.count + '</td>';
      html += '<td>$' + Math.round(c.total).toLocaleString() + '</td>';
      html += '<td>' + c.pct + '%</td></tr>';
    }
    html += '</tbody></table>';
    el.innerHTML = html;
  }

  function renderSubscriptionList(subs) {
    var el = $('#sub-list');
    if (!el) return;
    if (subs.subscriptions.length === 0) {
      el.innerHTML = '<p class="muted">No recurring subscriptions detected.</p>';
      return;
    }
    var html = '<div class="sub-total">Total: $' + Math.round(subs.totalAnnual).toLocaleString() + '/year</div>';
    for (var i = 0; i < subs.subscriptions.length; i++) {
      var s = subs.subscriptions[i];
      html += '<div class="sub-item"><span class="sub-name">' + s.merchant + '</span>';
      html += '<span class="sub-cost">$' + s.amount.toFixed(2) + '/' + (s.frequency === 'monthly' ? 'mo' : 'yr') + '</span></div>';
    }
    el.innerHTML = html;
  }

  window.addEventListener('resize', function () {
    if (state.analysis) renderTab(state.activeTab);
  });

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
