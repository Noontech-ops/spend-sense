var Parser = require('./parser');
var Categorizer = require('./categorizer');
var Analyzer = require('./analyzer');

var passed = 0;
var failed = 0;

function assert(cond, msg) {
  if (cond) { passed++; }
  else { failed++; console.error('FAIL: ' + msg); }
}

function near(a, b, eps) { return Math.abs(a - b) < (eps || 0.01); }

// === Parser tests ===

// parseAmount
assert(Parser.parseAmount('$1,234.56') === 1234.56, 'parseAmount dollar comma');
assert(Parser.parseAmount('-45.00') === -45, 'parseAmount negative');
assert(Parser.parseAmount('(100.50)') === -100.50, 'parseAmount parens negative');
assert(Parser.parseAmount('  £ 99.99 ') === 99.99, 'parseAmount pound with spaces');
assert(Parser.parseAmount('€2.500,00') !== undefined, 'parseAmount euro');
assert(isNaN(Parser.parseAmount('')), 'parseAmount empty');
assert(isNaN(Parser.parseAmount(null)), 'parseAmount null');

// parseDate
var d1 = Parser.parseDate('01/15/2024');
assert(d1 && d1.getMonth() === 0 && d1.getDate() === 15 && d1.getFullYear() === 2024, 'parseDate MM/DD/YYYY');
var d2 = Parser.parseDate('2024-03-20');
assert(d2 && d2.getMonth() === 2 && d2.getDate() === 20, 'parseDate YYYY-MM-DD');
var d3 = Parser.parseDate('12/25/23');
assert(d3 && d3.getFullYear() === 2023 && d3.getMonth() === 11, 'parseDate short year');
var d4 = Parser.parseDate('March 5, 2024');
assert(d4 && d4.getMonth() === 2 && d4.getDate() === 5, 'parseDate month name');
assert(Parser.parseDate('') === null, 'parseDate empty');
assert(Parser.parseDate('not a date') === null, 'parseDate invalid');

// parseCSVLine
var line1 = Parser.parseCSVLine('a,b,c', ',');
assert(line1.length === 3 && line1[0] === 'a', 'parseCSVLine simple');
var line2 = Parser.parseCSVLine('"hello, world",b,c', ',');
assert(line2.length === 3 && line2[0] === 'hello, world', 'parseCSVLine quoted comma');
var line3 = Parser.parseCSVLine('"say ""hi""",b', ',');
assert(line3[0] === 'say "hi"', 'parseCSVLine escaped quotes');

// detectDelimiter
assert(Parser.detectDelimiter('a,b,c\n1,2,3') === ',', 'detectDelimiter comma');
assert(Parser.detectDelimiter('a\tb\tc\n1\t2\t3') === '\t', 'detectDelimiter tab');
assert(Parser.detectDelimiter('a|b|c\n1|2|3') === '|', 'detectDelimiter pipe');

// isCSV
assert(Parser.isCSV('Date,Desc,Amount\n01/01/2024,Test,100'), 'isCSV true');
assert(!Parser.isCSV('just some text'), 'isCSV false');

// parseCSV — Chase format
var chaseCSV = 'Transaction Date,Post Date,Description,Category,Type,Amount\n01/15/2024,01/16/2024,WHOLE FOODS,Food,Debit,-45.00\n01/20/2024,01/21/2024,STARBUCKS,Food,Debit,-5.75';
var chaseResult = Parser.parseCSV(chaseCSV);
assert(chaseResult.bankName === 'Chase', 'parseCSV Chase detected');
assert(chaseResult.transactions.length === 2, 'parseCSV Chase count');
assert(chaseResult.transactions[0].amount === -45, 'parseCSV Chase amount');
assert(chaseResult.transactions[0].description === 'WHOLE FOODS', 'parseCSV Chase desc');

// parseCSV — Amex format (negated amounts)
var amexCSV = 'Date,Description,Amount\n01/10/2024,AMAZON,29.99\n01/12/2024,UBER,15.00';
var amexResult = Parser.parseCSV(amexCSV);
assert(amexResult.transactions.length === 2, 'parseCSV Amex count');

// parseCSV — Capital One debit/credit columns
var capCSV = 'Transaction Date,Posted Date,Card No.,Description,Category,Debit,Credit\n01/05/2024,01/06/2024,1234,TARGET,Shopping,55.00,\n01/10/2024,01/11/2024,1234,REFUND,Return,,25.00';
var capResult = Parser.parseCSV(capCSV);
assert(capResult.bankName === 'Capital One', 'parseCSV Capital One detected');
assert(capResult.transactions.length === 2, 'parseCSV Capital One count');
assert(capResult.transactions[0].amount < 0, 'parseCSV Capital One debit negative');
assert(capResult.transactions[1].amount > 0, 'parseCSV Capital One credit positive');

// parsePlainText
var plainResult = Parser.parsePlainText('01/15/2024  WHOLE FOODS  -45.00\n01/20/2024  STARBUCKS  -5.75');
assert(plainResult.transactions.length === 2, 'parsePlainText count');

// parse auto-detect
var csvAuto = Parser.parse(chaseCSV);
assert(csvAuto.bankName === 'Chase', 'parse auto CSV');
var textAuto = Parser.parse('some random text that is not csv');
assert(textAuto.transactions.length === 0, 'parse auto text fallback');
assert(Parser.parse('').transactions.length === 0, 'parse empty');
assert(Parser.parse(null).transactions.length === 0, 'parse null');

// === Categorizer tests ===

// normalizeMerchant
assert(Categorizer.normalizeMerchant('  STARBUCKS #1234 NYC  ') === 'starbucks nyc', 'normalizeMerchant strips store numbers');
assert(Categorizer.normalizeMerchant('PAYPAL *NETFLIX').indexOf('netflix') >= 0, 'normalizeMerchant contains netflix');
assert(Categorizer.normalizeMerchant('SQ *COFFEE SHOP').indexOf('coffee shop') >= 0, 'normalizeMerchant contains coffee shop');

// levenshtein
assert(Categorizer.levenshtein('kitten', 'sitting') === 3, 'levenshtein basic');
assert(Categorizer.levenshtein('', 'abc') === 3, 'levenshtein empty to string');
assert(Categorizer.levenshtein('abc', 'abc') === 0, 'levenshtein identical');

// categorize
assert(Categorizer.categorize('WHOLE FOODS MARKET') === 'groceries', 'categorize groceries');
assert(Categorizer.categorize('STARBUCKS') === 'coffee', 'categorize coffee');
assert(Categorizer.categorize('UBER TRIP') === 'transport', 'categorize transport');
assert(Categorizer.categorize('NETFLIX.COM') === 'subscriptions', 'categorize subscriptions');
assert(Categorizer.categorize('CHIPOTLE MEXICAN') === 'dining', 'categorize dining');
assert(Categorizer.categorize('CVS PHARMACY') === 'health', 'categorize health');
assert(Categorizer.categorize('AMC THEATRES') === 'entertainment', 'categorize entertainment');
assert(Categorizer.categorize('SHELL OIL') === 'gas', 'categorize gas');
assert(Categorizer.categorize('DELTA AIR LINES') === 'travel', 'categorize travel');
assert(Categorizer.categorize('SOME RANDOM THING XYZ123') !== undefined, 'categorize unknown returns something');

// categorizeAll
var txns = [
  { description: 'WHOLE FOODS', amount: -45, date: new Date('2024-01-15') },
  { description: 'STARBUCKS', amount: -5.75, date: new Date('2024-01-16') }
];
var catted = Categorizer.categorizeAll(txns);
assert(catted.length === 2, 'categorizeAll count');
assert(catted[0].category === 'groceries', 'categorizeAll first category');
assert(catted[1].category === 'coffee', 'categorizeAll second category');
assert(catted[0].categoryColor, 'categorizeAll has color');

// getCategoryColor
assert(Categorizer.getCategoryColor('groceries').charAt(0) === '#', 'getCategoryColor valid');
assert(Categorizer.getCategoryColor('nonexistent') === '#9E9E9E', 'getCategoryColor fallback');

// getCategoryList
var cats = Categorizer.getCategoryList();
assert(cats.length > 10, 'getCategoryList has many categories');
assert(cats.indexOf('groceries') >= 0, 'getCategoryList includes groceries');

// === Analyzer tests ===

// median
assert(Analyzer.median([1, 2, 3]) === 2, 'median odd');
assert(Analyzer.median([1, 2, 3, 4]) === 2.5, 'median even');
assert(Analyzer.median([]) === 0, 'median empty');
assert(Analyzer.median([5]) === 5, 'median single');

// stddev
assert(Analyzer.stddev([2, 4, 4, 4, 5, 5, 7, 9]) > 0, 'stddev positive');
assert(Analyzer.stddev([5, 5, 5]) === 0, 'stddev constant');
assert(Analyzer.stddev([]) === 0, 'stddev empty');
assert(Analyzer.stddev([1]) === 0, 'stddev single');

// coeffOfVariation
assert(Analyzer.coeffOfVariation([10, 10, 10]) === 0, 'cv constant');
assert(Analyzer.coeffOfVariation([1, 2, 3]) > 0, 'cv positive');
assert(isNaN(Analyzer.coeffOfVariation([])) || Analyzer.coeffOfVariation([]) === 0, 'cv empty');

// groupByMonth
var monthTxns = [
  { date: new Date('2024-01-15'), amount: -50 },
  { date: new Date('2024-01-20'), amount: -30 },
  { date: new Date('2024-02-10'), amount: -40 },
];
var months = Analyzer.groupByMonth(monthTxns);
assert(Object.keys(months).length === 2, 'groupByMonth two months');
assert(months['2024-01'].length === 2, 'groupByMonth jan count');
assert(months['2024-02'].length === 1, 'groupByMonth feb count');

// Full analyze pipeline
function buildTestData() {
  var txns = [];
  var base = new Date('2024-01-01');
  var merchants = [
    { name: 'WHOLE FOODS', amounts: [-45, -62, -55] },
    { name: 'STARBUCKS', amounts: [-5.75, -6.20, -4.95] },
    { name: 'NETFLIX.COM', amounts: [-15.99] },
    { name: 'UBER TRIP', amounts: [-12, -18, -24] },
    { name: 'SHELL OIL', amounts: [-45, -52] },
    { name: 'PAYROLL', amounts: [3200] },
  ];

  for (var m = 0; m < 4; m++) {
    for (var i = 0; i < merchants.length; i++) {
      var merch = merchants[i];
      var amts = merch.amounts;
      for (var j = 0; j < amts.length; j++) {
        var day = 1 + j * 7 + Math.floor(Math.random() * 5);
        txns.push({
          date: new Date(2024, m, day),
          description: merch.name,
          amount: amts[j],
          category: Categorizer.categorize(merch.name),
          categoryColor: Categorizer.getCategoryColor(Categorizer.categorize(merch.name))
        });
      }
    }
  }
  return txns;
}

var testData = buildTestData();
var analysis = Analyzer.analyze(testData);

assert(analysis !== null, 'analyze returns result');
assert(analysis.transactionCount > 0, 'analyze transactionCount');
assert(analysis.spendCount > 0, 'analyze spendCount');
assert(analysis.personality && analysis.personality.type, 'analyze personality type');
assert(analysis.monthlyTrends && analysis.monthlyTrends.months !== undefined, 'analyze monthlyTrends');
assert(analysis.categoryBreakdown && analysis.categoryBreakdown.categories !== undefined, 'analyze categoryBreakdown');
assert(analysis.heatmap && analysis.heatmap.grid, 'analyze heatmap grid');
assert(analysis.heatmap.grid.length === 7, 'analyze heatmap 7 days');
assert(analysis.heatmap.grid[0].length === 24, 'analyze heatmap 24 hours');

// detectSubscriptions
var subResult = Analyzer.detectSubscriptions(testData);
assert(subResult && typeof subResult.totalAnnual === 'number', 'detectSubscriptions totalAnnual');
assert(Array.isArray(subResult.subscriptions), 'detectSubscriptions array');
assert(subResult.count !== undefined, 'detectSubscriptions count');

// detectImpulse
var impulseResult = Analyzer.detectImpulse(testData);
assert(typeof impulseResult === 'object' && impulseResult.score !== undefined, 'detectImpulse returns object with score');

// detectPaydaySpikes
var paydayResult = Analyzer.detectPaydaySpikes(testData);
assert(typeof paydayResult === 'object', 'detectPaydaySpikes returns object');

// detectLifestyleCreep
var creepResult = Analyzer.detectLifestyleCreep(testData);
assert(typeof creepResult === 'object', 'detectLifestyleCreep returns object');

// classifyPersonality
var testImpulse = Analyzer.detectImpulse(testData);
var testPayday = Analyzer.detectPaydaySpikes(testData);
var testSubs = Analyzer.detectSubscriptions(testData);
var testCreep = Analyzer.detectLifestyleCreep(testData);
var personalityResult = Analyzer.classifyPersonality(testData, testImpulse, testPayday, testSubs, testCreep);
assert(personalityResult.type, 'classifyPersonality type');
assert(personalityResult.description, 'classifyPersonality description');

// buildCategoryBreakdown
var breakdown = Analyzer.buildCategoryBreakdown(testData);
assert(breakdown.categories.length > 0, 'buildCategoryBreakdown has categories');
var totalPct = breakdown.categories.reduce(function (s, c) { return s + parseFloat(c.pct); }, 0);
assert(totalPct > 95 && totalPct <= 101, 'buildCategoryBreakdown pcts sum to ~100');

// buildMonthlyTrends
var trends = Analyzer.buildMonthlyTrends(testData);
assert(trends.months.length > 0, 'buildMonthlyTrends has months');
assert(typeof trends.categories === 'object', 'buildMonthlyTrends has categories');

// buildHeatmap
var heatmap = Analyzer.buildHeatmap(testData);
assert(heatmap.grid.length === 7, 'buildHeatmap grid rows');
assert(heatmap.grid[0].length === 24, 'buildHeatmap grid cols');
assert(typeof heatmap.max === 'number', 'buildHeatmap max');

// === Integration tests ===

// Full pipeline: CSV string -> parse -> categorize -> analyze
var fullCSV = 'Transaction Date,Post Date,Description,Category,Type,Amount\n';
fullCSV += '01/05/2024,01/06/2024,WHOLE FOODS,Food,Debit,-45.00\n';
fullCSV += '01/06/2024,01/07/2024,STARBUCKS,Food,Debit,-5.75\n';
fullCSV += '01/10/2024,01/11/2024,NETFLIX.COM,Entertainment,Debit,-15.99\n';
fullCSV += '01/15/2024,01/16/2024,UBER TRIP,Travel,Debit,-12.00\n';
fullCSV += '02/05/2024,02/06/2024,WHOLE FOODS,Food,Debit,-55.00\n';
fullCSV += '02/06/2024,02/07/2024,STARBUCKS,Food,Debit,-6.20\n';
fullCSV += '02/10/2024,02/11/2024,NETFLIX.COM,Entertainment,Debit,-15.99\n';
fullCSV += '02/15/2024,02/16/2024,SHELL OIL,Gas,Debit,-48.00\n';

var parsed = Parser.parse(fullCSV);
assert(parsed.bankName === 'Chase', 'integration: detected Chase');
assert(parsed.transactions.length === 8, 'integration: 8 transactions');

var categorized = Categorizer.categorizeAll(parsed.transactions);
assert(categorized.every(function (t) { return t.category; }), 'integration: all categorized');

var fullAnalysis = Analyzer.analyze(categorized);
assert(fullAnalysis.transactionCount === 8, 'integration: analysis count');
assert(fullAnalysis.personality.type, 'integration: has personality');

// Edge cases
var emptyAnalysis = Analyzer.analyze([]);
assert(emptyAnalysis !== null, 'analyze empty returns result');

var singleTxn = Analyzer.analyze([{
  date: new Date('2024-01-15'),
  description: 'TEST',
  amount: -100,
  category: 'uncategorized'
}]);
assert(singleTxn.transactionCount === 1, 'analyze single transaction');

console.log('\n' + (passed + failed) + ' tests: ' + passed + ' passed, ' + failed + ' failed');
if (failed > 0) process.exit(1);
