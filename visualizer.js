(function () {
  'use strict';

  function squarify(items, x, y, w, h) {
    if (items.length === 0) return [];
    var total = items.reduce(function (s, it) { return s + it.value; }, 0);
    if (total === 0) return [];

    var rects = [];
    var remaining = items.slice();
    var cx = x, cy = y, cw = w, ch = h;

    while (remaining.length > 0) {
      var isWide = cw >= ch;
      var side = isWide ? ch : cw;
      var row = [];
      var rowSum = 0;
      var worst = Infinity;

      for (var i = 0; i < remaining.length; i++) {
        var item = remaining[i];
        var testSum = rowSum + item.value;
        var testRow = row.concat([item]);
        var w2 = worstRatio(testRow, testSum, side, total, cw * ch);
        if (w2 <= worst || row.length === 0) {
          row = testRow;
          rowSum = testSum;
          worst = w2;
        } else {
          break;
        }
      }

      var rowArea = (rowSum / total) * cw * ch;
      var rowLen = isWide ? rowArea / ch : rowArea / cw;

      var pos = isWide ? cy : cx;
      for (var j = 0; j < row.length; j++) {
        var itemArea = (row[j].value / total) * cw * ch;
        var itemLen = rowLen > 0 ? itemArea / rowLen : 0;
        if (isWide) {
          rects.push({ x: cx, y: pos, w: rowLen, h: itemLen, item: row[j] });
          pos += itemLen;
        } else {
          rects.push({ x: pos, y: cy, w: itemLen, h: rowLen, item: row[j] });
          pos += itemLen;
        }
      }

      remaining = remaining.slice(row.length);
      if (isWide) {
        cx += rowLen;
        cw -= rowLen;
      } else {
        cy += rowLen;
        ch -= rowLen;
      }
    }
    return rects;
  }

  function worstRatio(row, rowSum, side, total, area) {
    if (rowSum === 0 || side === 0) return Infinity;
    var rowArea = (rowSum / total) * area;
    var rowWidth = rowArea / side;
    var worst = 0;
    for (var i = 0; i < row.length; i++) {
      var itemArea = (row[i].value / total) * area;
      var itemHeight = rowWidth > 0 ? itemArea / rowWidth : 0;
      var ratio = Math.max(itemHeight / (rowWidth || 1), (rowWidth || 1) / (itemHeight || 1));
      if (ratio > worst) worst = ratio;
    }
    return worst;
  }

  function drawTreemap(canvas, breakdown) {
    var ctx = canvas.getContext('2d');
    var dpr = window.devicePixelRatio || 1;
    var rect = canvas.getBoundingClientRect();
    canvas.width = rect.width * dpr;
    canvas.height = rect.height * dpr;
    ctx.scale(dpr, dpr);
    ctx.clearRect(0, 0, rect.width, rect.height);

    var items = breakdown.categories.filter(function (c) { return c.total > 0; }).map(function (c) {
      return { value: c.total, label: c.category, pct: c.pct, count: c.count, color: window.SpendCategorizer ? window.SpendCategorizer.getCategoryColor(c.category) : '#666' };
    });

    var pad = 3;
    var rects = squarify(items, pad, pad, rect.width - pad * 2, rect.height - pad * 2);

    for (var i = 0; i < rects.length; i++) {
      var r = rects[i];
      ctx.fillStyle = r.item.color;
      ctx.globalAlpha = 0.85;
      ctx.fillRect(r.x + 1, r.y + 1, Math.max(0, r.w - 2), Math.max(0, r.h - 2));
      ctx.globalAlpha = 1;

      if (r.w > 50 && r.h > 30) {
        ctx.fillStyle = '#fff';
        ctx.font = 'bold ' + Math.max(10, Math.min(14, r.w / 8)) + 'px -apple-system, sans-serif';
        ctx.textBaseline = 'top';
        var label = r.item.label.charAt(0).toUpperCase() + r.item.label.slice(1);
        ctx.fillText(label, r.x + 6, r.y + 6, r.w - 12);

        ctx.font = Math.max(9, Math.min(12, r.w / 10)) + 'px -apple-system, sans-serif';
        ctx.fillStyle = 'rgba(255,255,255,0.8)';
        ctx.fillText('$' + Math.round(r.item.value).toLocaleString() + ' (' + r.item.pct + '%)', r.x + 6, r.y + 24, r.w - 12);
      }
    }
  }

  function drawHeatmap(canvas, heatmapData) {
    var ctx = canvas.getContext('2d');
    var dpr = window.devicePixelRatio || 1;
    var rect = canvas.getBoundingClientRect();
    canvas.width = rect.width * dpr;
    canvas.height = rect.height * dpr;
    ctx.scale(dpr, dpr);
    ctx.clearRect(0, 0, rect.width, rect.height);

    var grid = heatmapData.grid;
    var maxVal = heatmapData.max || 1;
    var days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    var labelW = 36;
    var labelH = 20;
    var cellW = (rect.width - labelW - 10) / 24;
    var cellH = (rect.height - labelH - 10) / 7;

    var isDark = getComputedStyle(document.documentElement).getPropertyValue('--bg').trim().charAt(1) < '5';

    ctx.fillStyle = isDark ? '#8b90a0' : '#5a6072';
    ctx.font = '10px -apple-system, sans-serif';
    ctx.textBaseline = 'middle';
    for (var d = 0; d < 7; d++) {
      ctx.fillText(days[d], 2, labelH + d * cellH + cellH / 2);
    }

    ctx.textBaseline = 'top';
    for (var h = 0; h < 24; h += 3) {
      var label = h === 0 ? '12a' : h < 12 ? h + 'a' : h === 12 ? '12p' : (h - 12) + 'p';
      ctx.fillText(label, labelW + h * cellW, 2);
    }

    for (var d2 = 0; d2 < 7; d2++) {
      for (var h2 = 0; h2 < 24; h2++) {
        var val = grid[d2][h2];
        var intensity = maxVal > 0 ? val / maxVal : 0;
        var r2 = Math.round(76 + intensity * 179);
        var g = Math.round(175 - intensity * 100);
        var b = Math.round(80 - intensity * 30);
        ctx.fillStyle = 'rgb(' + r2 + ',' + g + ',' + b + ')';
        ctx.globalAlpha = Math.max(0.1, intensity);
        ctx.fillRect(
          labelW + h2 * cellW + 1,
          labelH + d2 * cellH + 1,
          Math.max(0, cellW - 2),
          Math.max(0, cellH - 2)
        );
        ctx.globalAlpha = 1;
      }
    }
  }

  function drawTrends(canvas, trends, categoryColors) {
    var ctx = canvas.getContext('2d');
    var dpr = window.devicePixelRatio || 1;
    var rect = canvas.getBoundingClientRect();
    canvas.width = rect.width * dpr;
    canvas.height = rect.height * dpr;
    ctx.scale(dpr, dpr);
    ctx.clearRect(0, 0, rect.width, rect.height);

    var months = trends.months;
    if (months.length < 2) return;

    var cats = Object.keys(trends.categories);
    var catTotals = {};
    for (var c = 0; c < cats.length; c++) {
      catTotals[cats[c]] = 0;
      for (var m = 0; m < months.length; m++) {
        catTotals[cats[c]] += trends.categories[cats[c]][months[m]] || 0;
      }
    }
    cats.sort(function (a, b) { return catTotals[b] - catTotals[a]; });
    var topCats = cats.slice(0, 6);

    var maxVal = 0;
    for (var c2 = 0; c2 < topCats.length; c2++) {
      for (var m2 = 0; m2 < months.length; m2++) {
        var v = trends.categories[topCats[c2]][months[m2]] || 0;
        if (v > maxVal) maxVal = v;
      }
    }
    if (maxVal === 0) maxVal = 1;

    var padL = 50, padR = 15, padT = 20, padB = 30;
    var plotW = rect.width - padL - padR;
    var plotH = rect.height - padT - padB;

    var isDark = getComputedStyle(document.documentElement).getPropertyValue('--bg').trim().charAt(1) < '5';
    var gridColor = isDark ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.08)';
    var textColor = isDark ? '#8b90a0' : '#5a6072';

    for (var g = 0; g <= 4; g++) {
      var gy = padT + (plotH / 4) * g;
      ctx.strokeStyle = gridColor;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(padL, gy);
      ctx.lineTo(padL + plotW, gy);
      ctx.stroke();

      ctx.fillStyle = textColor;
      ctx.font = '10px -apple-system, sans-serif';
      ctx.textAlign = 'right';
      ctx.textBaseline = 'middle';
      ctx.fillText('$' + Math.round(maxVal * (1 - g / 4)), padL - 5, gy);
    }

    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    for (var m3 = 0; m3 < months.length; m3++) {
      var mx = padL + (m3 / (months.length - 1)) * plotW;
      ctx.fillStyle = textColor;
      ctx.fillText(months[m3].substring(5), mx, padT + plotH + 8);
    }

    for (var c3 = 0; c3 < topCats.length; c3++) {
      var cat = topCats[c3];
      var color = categoryColors(cat);
      ctx.strokeStyle = color;
      ctx.lineWidth = 2;
      ctx.beginPath();

      for (var m4 = 0; m4 < months.length; m4++) {
        var val2 = trends.categories[cat][months[m4]] || 0;
        var px = padL + (m4 / (months.length - 1)) * plotW;
        var py = padT + plotH - (val2 / maxVal) * plotH;
        if (m4 === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();

      var lastVal = trends.categories[cat][months[months.length - 1]] || 0;
      var lastX = padL + plotW;
      var lastY = padT + plotH - (lastVal / maxVal) * plotH;
      ctx.fillStyle = color;
      ctx.font = '10px -apple-system, sans-serif';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(cat, lastX + 4, lastY);
    }
  }

  function drawSubscriptionTimeline(canvas, subscriptions) {
    var ctx = canvas.getContext('2d');
    var dpr = window.devicePixelRatio || 1;
    var rect = canvas.getBoundingClientRect();
    canvas.width = rect.width * dpr;
    canvas.height = rect.height * dpr;
    ctx.scale(dpr, dpr);
    ctx.clearRect(0, 0, rect.width, rect.height);

    var subs = subscriptions.subscriptions;
    if (subs.length === 0) {
      ctx.fillStyle = getComputedStyle(document.documentElement).getPropertyValue('--muted').trim() || '#888';
      ctx.font = '14px -apple-system, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('No recurring subscriptions detected', rect.width / 2, rect.height / 2);
      return;
    }

    var padL = 10, padR = 10, padT = 10;
    var rowH = Math.min(36, (rect.height - padT) / subs.length);
    var barStart = 160;
    var barW = rect.width - barStart - padR;
    var maxCost = Math.max.apply(null, subs.map(function (s) { return s.annualCost; }));

    var isDark = getComputedStyle(document.documentElement).getPropertyValue('--bg').trim().charAt(1) < '5';

    for (var i = 0; i < subs.length; i++) {
      var sub = subs[i];
      var y = padT + i * rowH;

      ctx.fillStyle = isDark ? '#e2e4ea' : '#1a1d27';
      ctx.font = '12px -apple-system, sans-serif';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      var name = sub.merchant.length > 20 ? sub.merchant.substring(0, 20) + '...' : sub.merchant;
      ctx.fillText(name, padL, y + rowH / 2);

      var bw = maxCost > 0 ? (sub.annualCost / maxCost) * barW : 0;
      var hue = 340 - (i / subs.length) * 200;
      ctx.fillStyle = 'hsl(' + hue + ', 65%, 55%)';
      ctx.globalAlpha = 0.8;
      ctx.fillRect(barStart, y + 4, bw, rowH - 8);
      ctx.globalAlpha = 1;

      ctx.fillStyle = isDark ? '#e2e4ea' : '#1a1d27';
      ctx.font = '11px -apple-system, sans-serif';
      var costLabel = '$' + Math.round(sub.annualCost) + '/yr';
      if (sub.frequency === 'monthly') costLabel += ' ($' + sub.amount.toFixed(2) + '/mo)';
      ctx.fillText(costLabel, barStart + bw + 6, y + rowH / 2);
    }
  }

  var SpendVisualizer = {
    drawTreemap: drawTreemap,
    drawHeatmap: drawHeatmap,
    drawTrends: drawTrends,
    drawSubscriptionTimeline: drawSubscriptionTimeline,
    squarify: squarify
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = SpendVisualizer;
  else if (typeof window !== 'undefined') window.SpendVisualizer = SpendVisualizer;
})();
