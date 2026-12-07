(function () {
  'use strict';

  function groupByMonth(transactions) {
    var months = {};
    for (var i = 0; i < transactions.length; i++) {
      var t = transactions[i];
      var key = t.date.getFullYear() + '-' + String(t.date.getMonth() + 1).padStart(2, '0');
      if (!months[key]) months[key] = [];
      months[key].push(t);
    }
    return months;
  }

  function groupByCategory(transactions) {
    var cats = {};
    for (var i = 0; i < transactions.length; i++) {
      var t = transactions[i];
      var cat = t.category || 'uncategorized';
      if (!cats[cat]) cats[cat] = [];
      cats[cat].push(t);
    }
    return cats;
  }

  function median(arr) {
    if (arr.length === 0) return 0;
    var sorted = arr.slice().sort(function (a, b) { return a - b; });
    var mid = Math.floor(sorted.length / 2);
    return sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
  }

  function stddev(arr) {
    if (arr.length < 2) return 0;
    var mean = arr.reduce(function (s, v) { return s + v; }, 0) / arr.length;
    var variance = arr.reduce(function (s, v) { return s + (v - mean) * (v - mean); }, 0) / (arr.length - 1);
    return Math.sqrt(variance);
  }

  function coeffOfVariation(arr) {
    var mean = arr.reduce(function (s, v) { return s + v; }, 0) / arr.length;
    if (mean === 0) return 0;
    return stddev(arr) / Math.abs(mean);
  }

  function detectImpulse(transactions) {
    var lateNight = 0;
    var weekend = 0;
    var smallFrequent = {};
    var totalSpend = 0;

    for (var i = 0; i < transactions.length; i++) {
      var t = transactions[i];
      if (t.amount >= 0) continue;
      var amt = Math.abs(t.amount);
      totalSpend += amt;

      var hour = t.date.getHours();
      if (hour >= 22 || hour < 4) lateNight++;

      var day = t.date.getDay();
      if (day === 0 || day === 6) weekend++;

      if (amt < 15) {
        var merch = t.description.toLowerCase().substring(0, 20);
        smallFrequent[merch] = (smallFrequent[merch] || 0) + 1;
      }
    }

    var spendTxns = transactions.filter(function (t) { return t.amount < 0; });
    var total = spendTxns.length || 1;
    var lateNightPct = lateNight / total;
    var weekendPct = weekend / total;

    var frequentSmall = 0;
    var keys = Object.keys(smallFrequent);
    for (var k = 0; k < keys.length; k++) {
      if (smallFrequent[keys[k]] >= 3) frequentSmall += smallFrequent[keys[k]];
    }
    var microSpendPct = frequentSmall / total;

    var impulseScore = Math.min(100, Math.round(
      (lateNightPct * 35 + weekendPct * 25 + microSpendPct * 40) * 100
    ));

    return {
      score: impulseScore,
      lateNightCount: lateNight,
      lateNightPct: lateNightPct,
      weekendCount: weekend,
      weekendPct: weekendPct,
      frequentSmallCharges: frequentSmall,
      microSpendPct: microSpendPct
    };
  }

  function detectPaydaySpikes(transactions) {
    var incomeTransactions = transactions.filter(function (t) { return t.amount > 100; });
    if (incomeTransactions.length < 2) return { detected: false, spikeFactor: 0, avgPaydayDays: [] };

    var intervals = [];
    for (var i = 1; i < incomeTransactions.length; i++) {
      var diff = (incomeTransactions[i].date - incomeTransactions[i - 1].date) / 86400000;
      if (diff > 10 && diff < 40) intervals.push(diff);
    }
    if (intervals.length === 0) return { detected: false, spikeFactor: 0, avgPaydayDays: [] };

    var medianInterval = median(intervals);
    var isRegular = medianInterval > 12 && medianInterval < 35;
    if (!isRegular) return { detected: false, spikeFactor: 0, avgPaydayDays: [] };

    var spendByOffset = {};
    for (var j = 0; j < incomeTransactions.length; j++) {
      var payDate = incomeTransactions[j].date;
      for (var k = 0; k < transactions.length; k++) {
        var t = transactions[k];
        if (t.amount >= 0) continue;
        var offset = Math.round((t.date - payDate) / 86400000);
        if (offset >= 0 && offset <= 7) {
          if (!spendByOffset[offset]) spendByOffset[offset] = 0;
          spendByOffset[offset] += Math.abs(t.amount);
        }
      }
    }

    var spikeSpend = 0;
    var normalSpend = 0;
    for (var d = 0; d <= 2; d++) spikeSpend += spendByOffset[d] || 0;
    for (var d2 = 3; d2 <= 7; d2++) normalSpend += spendByOffset[d2] || 0;

    var spikeDays = 3;
    var normalDays = 5;
    var spikeRate = spikeSpend / spikeDays;
    var normalRate = normalSpend / (normalDays || 1);
    var spikeFactor = normalRate > 0 ? spikeRate / normalRate : 0;

    var paydays = incomeTransactions.map(function (t) { return t.date.getDate(); });

    return {
      detected: spikeFactor > 1.3,
      spikeFactor: Math.round(spikeFactor * 100) / 100,
      avgPaydayDays: paydays,
      incomeCount: incomeTransactions.length,
      medianInterval: Math.round(medianInterval)
    };
  }

  function detectSubscriptions(transactions) {
    var merchantAmounts = {};
    for (var i = 0; i < transactions.length; i++) {
      var t = transactions[i];
      if (t.amount >= 0) continue;
      var key = t.description.toLowerCase().replace(/[^a-z0-9 ]/g, '').substring(0, 30).trim();
      if (!merchantAmounts[key]) merchantAmounts[key] = [];
      merchantAmounts[key].push({ date: t.date, amount: Math.abs(t.amount), desc: t.description });
    }

    var subscriptions = [];
    var keys = Object.keys(merchantAmounts);
    for (var k = 0; k < keys.length; k++) {
      var charges = merchantAmounts[keys[k]];
      if (charges.length < 2) continue;

      charges.sort(function (a, b) { return a.date - b.date; });

      var amounts = charges.map(function (c) { return c.amount; });
      var medianAmt = median(amounts);
      var amountConsistent = amounts.every(function (a) {
        return Math.abs(a - medianAmt) / medianAmt <= 0.05;
      });
      if (!amountConsistent) continue;

      var intervals2 = [];
      for (var j = 1; j < charges.length; j++) {
        intervals2.push((charges[j].date - charges[j - 1].date) / 86400000);
      }
      var medInterval = median(intervals2);

      var isMonthly = medInterval >= 25 && medInterval <= 35;
      var isYearly = medInterval >= 350 && medInterval <= 380;

      if (isMonthly || isYearly) {
        subscriptions.push({
          merchant: charges[0].desc,
          amount: medianAmt,
          frequency: isMonthly ? 'monthly' : 'yearly',
          annualCost: isMonthly ? medianAmt * 12 : medianAmt,
          chargeCount: charges.length,
          lastCharge: charges[charges.length - 1].date
        });
      }
    }

    subscriptions.sort(function (a, b) { return b.annualCost - a.annualCost; });
    var totalAnnual = subscriptions.reduce(function (s, sub) { return s + sub.annualCost; }, 0);

    return {
      subscriptions: subscriptions,
      totalAnnual: Math.round(totalAnnual * 100) / 100,
      count: subscriptions.length
    };
  }

  function detectLifestyleCreep(transactions) {
    var months = groupByMonth(transactions);
    var monthKeys = Object.keys(months).sort();
    if (monthKeys.length < 3) return { detected: false, categories: [] };

    var half = Math.floor(monthKeys.length / 2);
    var firstHalf = monthKeys.slice(0, half);
    var secondHalf = monthKeys.slice(half);

    var catGrowth = {};
    var catList = {};

    for (var i = 0; i < monthKeys.length; i++) {
      var txns = months[monthKeys[i]];
      for (var j = 0; j < txns.length; j++) {
        if (txns[j].amount >= 0) continue;
        var cat = txns[j].category || 'uncategorized';
        if (!catList[cat]) catList[cat] = { first: [], second: [] };
        var bucket = i < half ? 'first' : 'second';
        catList[cat][bucket].push(Math.abs(txns[j].amount));
      }
    }

    var growing = [];
    var cats = Object.keys(catList);
    for (var c = 0; c < cats.length; c++) {
      var data = catList[cats[c]];
      var avgFirst = data.first.length > 0 ? data.first.reduce(function (s, v) { return s + v; }, 0) / firstHalf.length : 0;
      var avgSecond = data.second.length > 0 ? data.second.reduce(function (s, v) { return s + v; }, 0) / secondHalf.length : 0;
      if (avgFirst > 0 && avgSecond > avgFirst * 1.15) {
        growing.push({
          category: cats[c],
          firstAvg: Math.round(avgFirst * 100) / 100,
          secondAvg: Math.round(avgSecond * 100) / 100,
          growthPct: Math.round(((avgSecond - avgFirst) / avgFirst) * 100)
        });
      }
    }

    growing.sort(function (a, b) { return b.growthPct - a.growthPct; });

    return {
      detected: growing.length > 0,
      categories: growing,
      periodFirst: firstHalf[0] + ' to ' + firstHalf[firstHalf.length - 1],
      periodSecond: secondHalf[0] + ' to ' + secondHalf[secondHalf.length - 1]
    };
  }

  function classifyPersonality(transactions, impulse, payday, subscriptions, creep) {
    var spendTxns = transactions.filter(function (t) { return t.amount < 0; });
    if (spendTxns.length === 0) return { type: 'Unknown', description: 'Not enough data', scores: {} };

    var months = groupByMonth(transactions);
    var monthKeys = Object.keys(months).sort();
    var monthlyTotals = monthKeys.map(function (k) {
      return months[k].reduce(function (s, t) { return s + (t.amount < 0 ? Math.abs(t.amount) : 0); }, 0);
    });

    var cv = coeffOfVariation(monthlyTotals);
    var byCat = groupByCategory(spendTxns);
    var catTotals = {};
    var totalSpend = 0;
    var catKeys = Object.keys(byCat);
    for (var c = 0; c < catKeys.length; c++) {
      var sum = byCat[catKeys[c]].reduce(function (s, t) { return s + Math.abs(t.amount); }, 0);
      catTotals[catKeys[c]] = sum;
      totalSpend += sum;
    }

    var comfortPct = ((catTotals.dining || 0) + (catTotals.coffee || 0) + (catTotals.entertainment || 0)) / (totalSpend || 1);
    var subPct = subscriptions.totalAnnual / 12 / (totalSpend / (monthKeys.length || 1) || 1);
    var activeCats = catKeys.filter(function (k) { return catTotals[k] > totalSpend * 0.03; }).length;

    var scores = {
      planner: 0,
      sprinter: 0,
      comfort: 0,
      subscriber: 0,
      minimalist: 0,
      oscillator: 0
    };

    scores.planner += (1 - Math.min(cv, 1)) * 30;
    scores.planner += (1 - impulse.score / 100) * 25;
    scores.planner += Math.min(subscriptions.count, 5) * 3;
    scores.planner += creep.detected ? 0 : 15;

    scores.sprinter += payday.detected ? 35 : 0;
    scores.sprinter += Math.min(payday.spikeFactor, 3) * 10;
    scores.sprinter += cv * 20;

    scores.comfort += comfortPct * 80;
    scores.comfort += impulse.lateNightPct * 20;

    scores.subscriber += subPct * 60;
    scores.subscriber += Math.min(subscriptions.count, 10) * 4;

    scores.minimalist += activeCats <= 5 ? 25 : 0;
    scores.minimalist += spendTxns.length < monthKeys.length * 15 ? 25 : 0;
    scores.minimalist += totalSpend / (monthKeys.length || 1) < 1500 ? 20 : 0;

    scores.oscillator += cv > 0.4 ? 30 : cv * 50;
    var minMax = monthlyTotals.length > 1 ? Math.max.apply(null, monthlyTotals) / (Math.min.apply(null, monthlyTotals) || 1) : 1;
    scores.oscillator += Math.min(minMax / 5, 1) * 30;
    scores.oscillator += creep.detected ? 15 : 0;

    var types = Object.keys(scores);
    var bestType = types[0];
    for (var t = 1; t < types.length; t++) {
      if (scores[types[t]] > scores[bestType]) bestType = types[t];
    }

    var descriptions = {
      planner: 'Even spending, low impulse, steady habits. You budget before you buy.',
      sprinter: 'Spending spikes after income hits. Fast start, then coasting.',
      comfort: 'Dining, coffee, and entertainment are your go-to. You spend on how you feel.',
      subscriber: 'Recurring charges stack up quietly. Your wallet leaks $' + Math.round(subscriptions.totalAnnual) + '/year on autopilot.',
      minimalist: 'Few categories, infrequent purchases. You buy what you need.',
      oscillator: 'Feast-or-famine months. High variance between your best and worst spending periods.'
    };

    var labels = {
      planner: 'The Planner',
      sprinter: 'The Sprinter',
      comfort: 'The Comfort Spender',
      subscriber: 'The Subscriber',
      minimalist: 'The Minimalist',
      oscillator: 'The Oscillator'
    };

    return {
      type: labels[bestType],
      key: bestType,
      description: descriptions[bestType],
      scores: scores,
      stats: {
        monthlyCV: Math.round(cv * 100) / 100,
        activeCats: activeCats,
        comfortPct: Math.round(comfortPct * 100),
        avgMonthly: Math.round(totalSpend / (monthKeys.length || 1)),
        totalSpend: Math.round(totalSpend)
      }
    };
  }

  function buildHeatmap(transactions) {
    var grid = [];
    for (var d = 0; d < 7; d++) {
      grid[d] = [];
      for (var h = 0; h < 24; h++) grid[d][h] = 0;
    }

    for (var i = 0; i < transactions.length; i++) {
      var t = transactions[i];
      if (t.amount >= 0) continue;
      var day = t.date.getDay();
      var hour = t.date.getHours();
      grid[day][hour] += Math.abs(t.amount);
    }

    var maxVal = 0;
    for (var d2 = 0; d2 < 7; d2++) {
      for (var h2 = 0; h2 < 24; h2++) {
        if (grid[d2][h2] > maxVal) maxVal = grid[d2][h2];
      }
    }

    return { grid: grid, max: maxVal };
  }

  function buildCategoryBreakdown(transactions) {
    var cats = {};
    var total = 0;
    for (var i = 0; i < transactions.length; i++) {
      var t = transactions[i];
      if (t.amount >= 0) continue;
      var cat = t.category || 'uncategorized';
      if (!cats[cat]) cats[cat] = { total: 0, count: 0 };
      cats[cat].total += Math.abs(t.amount);
      cats[cat].count++;
      total += Math.abs(t.amount);
    }

    var breakdown = Object.keys(cats).map(function (k) {
      return {
        category: k,
        total: Math.round(cats[k].total * 100) / 100,
        count: cats[k].count,
        pct: total > 0 ? Math.round(cats[k].total / total * 1000) / 10 : 0
      };
    });

    breakdown.sort(function (a, b) { return b.total - a.total; });
    return { categories: breakdown, total: Math.round(total * 100) / 100 };
  }

  function buildMonthlyTrends(transactions) {
    var months = groupByMonth(transactions);
    var monthKeys = Object.keys(months).sort();
    var catMonthly = {};

    for (var i = 0; i < monthKeys.length; i++) {
      var txns = months[monthKeys[i]];
      for (var j = 0; j < txns.length; j++) {
        if (txns[j].amount >= 0) continue;
        var cat = txns[j].category || 'uncategorized';
        if (!catMonthly[cat]) catMonthly[cat] = {};
        if (!catMonthly[cat][monthKeys[i]]) catMonthly[cat][monthKeys[i]] = 0;
        catMonthly[cat][monthKeys[i]] += Math.abs(txns[j].amount);
      }
    }

    return { months: monthKeys, categories: catMonthly };
  }

  function analyze(transactions) {
    var impulse = detectImpulse(transactions);
    var payday = detectPaydaySpikes(transactions);
    var subs = detectSubscriptions(transactions);
    var creep = detectLifestyleCreep(transactions);
    var personality = classifyPersonality(transactions, impulse, payday, subs, creep);
    var heatmap = buildHeatmap(transactions);
    var breakdown = buildCategoryBreakdown(transactions);
    var trends = buildMonthlyTrends(transactions);

    return {
      impulse: impulse,
      payday: payday,
      subscriptions: subs,
      lifestyleCreep: creep,
      personality: personality,
      heatmap: heatmap,
      categoryBreakdown: breakdown,
      monthlyTrends: trends,
      transactionCount: transactions.length,
      spendCount: transactions.filter(function (t) { return t.amount < 0; }).length
    };
  }

  var SpendAnalyzer = {
    analyze: analyze,
    detectImpulse: detectImpulse,
    detectPaydaySpikes: detectPaydaySpikes,
    detectSubscriptions: detectSubscriptions,
    detectLifestyleCreep: detectLifestyleCreep,
    classifyPersonality: classifyPersonality,
    buildHeatmap: buildHeatmap,
    buildCategoryBreakdown: buildCategoryBreakdown,
    buildMonthlyTrends: buildMonthlyTrends,
    groupByMonth: groupByMonth,
    median: median,
    stddev: stddev,
    coeffOfVariation: coeffOfVariation
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = SpendAnalyzer;
  else if (typeof window !== 'undefined') window.SpendAnalyzer = SpendAnalyzer;
})();
