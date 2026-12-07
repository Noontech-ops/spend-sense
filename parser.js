(function () {
  'use strict';

  const BANK_PROFILES = [
    { name: 'Chase', headers: ['Transaction Date', 'Post Date', 'Description', 'Category', 'Type', 'Amount'], dateCol: 0, descCol: 2, amountCol: 5 },
    { name: 'Chase Credit', headers: ['Transaction Date', 'Post Date', 'Description', 'Category', 'Type', 'Amount', 'Memo'], dateCol: 0, descCol: 2, amountCol: 5 },
    { name: 'Bank of America', headers: ['Date', 'Description', 'Amount', 'Running Bal.'], dateCol: 0, descCol: 1, amountCol: 2 },
    { name: 'Bank of America Credit', headers: ['Posted Date', 'Reference Number', 'Payee', 'Address', 'Amount'], dateCol: 0, descCol: 2, amountCol: 4 },
    { name: 'Wells Fargo', headers: ['Date', 'Amount', 'Star', 'Blank', 'Description'], dateCol: 0, descCol: 4, amountCol: 1, noHeader: true, delimiter: ',' },
    { name: 'Capital One', headers: ['Transaction Date', 'Posted Date', 'Card No.', 'Description', 'Category', 'Debit', 'Credit'], dateCol: 0, descCol: 3, debitCol: 5, creditCol: 6 },
    { name: 'Amex', headers: ['Date', 'Description', 'Amount'], dateCol: 0, descCol: 1, amountCol: 2, amountNegated: true },
    { name: 'Amex Extended', headers: ['Date', 'Receipt', 'Description', 'Amount', 'Extended Details', 'Appears On Your Statement As', 'Address', 'City/State', 'Zip Code', 'Country', 'Reference', 'Category'], dateCol: 0, descCol: 2, amountCol: 3, amountNegated: true },
    { name: 'Citi', headers: ['Status', 'Date', 'Description', 'Debit', 'Credit'], dateCol: 1, descCol: 2, debitCol: 3, creditCol: 4 },
    { name: 'Citi Simple', headers: ['Date', 'Description', 'Debit', 'Credit'], dateCol: 0, descCol: 1, debitCol: 2, creditCol: 3 },
    { name: 'US Bank', headers: ['Date', 'Transaction', 'Name', 'Memo', 'Amount'], dateCol: 0, descCol: 2, amountCol: 4 },
    { name: 'Discover', headers: ['Trans. Date', 'Post Date', 'Description', 'Amount', 'Category'], dateCol: 0, descCol: 2, amountCol: 3 },
    { name: 'PNC', headers: ['Date', 'Description', 'Withdrawals', 'Deposits', 'Balance'], dateCol: 0, descCol: 1, debitCol: 2, creditCol: 3 },
    { name: 'TD Bank', headers: ['Date', 'Activity', 'Description', 'Debit Amount', 'Credit Amount'], dateCol: 0, descCol: 2, debitCol: 3, creditCol: 4 },
    { name: 'Generic 3-col', headers: null, cols: 3, dateCol: 0, descCol: 1, amountCol: 2 },
    { name: 'Generic 4-col', headers: null, cols: 4, dateCol: 0, descCol: 1, amountCol: 2 },
  ];

  function detectDelimiter(text) {
    var first = text.split('\n').slice(0, 5).join('\n');
    var commas = (first.match(/,/g) || []).length;
    var tabs = (first.match(/\t/g) || []).length;
    var pipes = (first.match(/\|/g) || []).length;
    if (tabs > commas && tabs > pipes) return '\t';
    if (pipes > commas) return '|';
    return ',';
  }

  function parseCSVLine(line, delimiter) {
    var fields = [];
    var current = '';
    var inQuotes = false;
    for (var i = 0; i < line.length; i++) {
      var ch = line[i];
      if (inQuotes) {
        if (ch === '"') {
          if (i + 1 < line.length && line[i + 1] === '"') {
            current += '"';
            i++;
          } else {
            inQuotes = false;
          }
        } else {
          current += ch;
        }
      } else if (ch === '"') {
        inQuotes = true;
      } else if (ch === delimiter) {
        fields.push(current.trim());
        current = '';
      } else {
        current += ch;
      }
    }
    fields.push(current.trim());
    return fields;
  }

  function normalizeHeaders(headers) {
    return headers.map(function (h) { return h.replace(/['"]/g, '').trim().toLowerCase(); });
  }

  function matchProfile(headerRow, delimiter, totalCols) {
    var norm = normalizeHeaders(headerRow);
    var bestScore = 0;
    var bestProfile = null;
    for (var i = 0; i < BANK_PROFILES.length; i++) {
      var p = BANK_PROFILES[i];
      if (!p.headers) continue;
      var pNorm = p.headers.map(function (h) { return h.toLowerCase(); });
      var matched = 0;
      for (var j = 0; j < pNorm.length; j++) {
        for (var k = 0; k < norm.length; k++) {
          if (norm[k] === pNorm[j] || norm[k].indexOf(pNorm[j]) >= 0 || pNorm[j].indexOf(norm[k]) >= 0) {
            matched++;
            break;
          }
        }
      }
      var score = matched / pNorm.length;
      if (score > bestScore && score >= 0.5) {
        bestScore = score;
        bestProfile = p;
      }
    }
    if (!bestProfile) {
      for (var g = BANK_PROFILES.length - 1; g >= 0; g--) {
        var gp = BANK_PROFILES[g];
        if (!gp.headers && gp.cols && totalCols >= gp.cols) {
          bestProfile = gp;
          break;
        }
      }
    }
    return bestProfile;
  }

  function parseAmount(str) {
    if (!str || str.trim() === '') return NaN;
    var s = str.trim();
    var negative = false;
    if (s.charAt(0) === '(' && s.charAt(s.length - 1) === ')') {
      negative = true;
      s = s.substring(1, s.length - 1);
    }
    if (s.charAt(0) === '-') {
      negative = true;
      s = s.substring(1);
    }
    s = s.replace(/[$£€,\s]/g, '');
    var val = parseFloat(s);
    if (isNaN(val)) return NaN;
    return negative ? -val : val;
  }

  var DATE_PATTERNS = [
    { re: /^(\d{4})-(\d{1,2})-(\d{1,2})/, yIdx: 1, mIdx: 2, dIdx: 3 },
    { re: /^(\d{1,2})\/(\d{1,2})\/(\d{4})/, yIdx: 3, mIdx: 1, dIdx: 2 },
    { re: /^(\d{1,2})\/(\d{1,2})\/(\d{2})/, yIdx: 3, mIdx: 1, dIdx: 2, shortYear: true },
    { re: /^(\d{1,2})-(\d{1,2})-(\d{4})/, yIdx: 3, mIdx: 1, dIdx: 2 },
    { re: /^(\d{1,2})-(\d{1,2})-(\d{2})/, yIdx: 3, mIdx: 1, dIdx: 2, shortYear: true },
    { re: /^(\d{1,2})\.(\d{1,2})\.(\d{4})/, yIdx: 3, mIdx: 1, dIdx: 2 },
  ];

  var MONTHS = { jan: 1, feb: 2, mar: 3, apr: 4, may: 5, jun: 6, jul: 7, aug: 8, sep: 9, oct: 10, nov: 11, dec: 12 };

  function parseDate(str) {
    if (!str) return null;
    var s = str.trim();
    var mon = s.match(/(\w{3,})\s+(\d{1,2}),?\s+(\d{4})/);
    if (mon) {
      var m = MONTHS[mon[1].toLowerCase().substring(0, 3)];
      if (m) return new Date(parseInt(mon[3]), m - 1, parseInt(mon[2]));
    }
    for (var i = 0; i < DATE_PATTERNS.length; i++) {
      var p = DATE_PATTERNS[i];
      var match = s.match(p.re);
      if (match) {
        var year = parseInt(match[p.yIdx]);
        var month = parseInt(match[p.mIdx]);
        var day = parseInt(match[p.dIdx]);
        if (p.shortYear) year += year < 50 ? 2000 : 1900;
        if (month > 12 && day <= 12) {
          var tmp = month; month = day; day = tmp;
        }
        if (month >= 1 && month <= 12 && day >= 1 && day <= 31) {
          return new Date(year, month - 1, day);
        }
      }
    }
    var fallback = new Date(s);
    return isNaN(fallback.getTime()) ? null : fallback;
  }

  function parseCSV(text) {
    var delimiter = detectDelimiter(text);
    var lines = text.split(/\r?\n/).filter(function (l) { return l.trim() !== ''; });
    if (lines.length < 2) return { transactions: [], bankName: 'Unknown', error: 'Too few lines' };

    var headerFields = parseCSVLine(lines[0], delimiter);
    var profile = matchProfile(headerFields, delimiter, headerFields.length);
    var dataStart = 1;
    var bankName = 'Unknown';

    if (profile) {
      bankName = profile.name;
      if (profile.noHeader) dataStart = 0;
    }

    var transactions = [];
    for (var i = dataStart; i < lines.length; i++) {
      var fields = parseCSVLine(lines[i], delimiter);
      if (fields.length < 3) continue;

      var dateStr = fields[profile ? profile.dateCol : 0] || '';
      var desc = fields[profile ? profile.descCol : 1] || '';
      var amount;

      if (profile && profile.debitCol !== undefined) {
        var debit = parseAmount(fields[profile.debitCol]);
        var credit = parseAmount(fields[profile.creditCol]);
        if (!isNaN(debit) && debit !== 0) {
          amount = -Math.abs(debit);
        } else if (!isNaN(credit) && credit !== 0) {
          amount = Math.abs(credit);
        } else {
          continue;
        }
      } else {
        amount = parseAmount(fields[profile ? profile.amountCol : 2]);
        if (isNaN(amount)) continue;
        if (profile && profile.amountNegated) amount = -amount;
      }

      var date = parseDate(dateStr);
      if (!date) continue;

      transactions.push({
        date: date,
        description: desc,
        amount: amount,
        raw: fields
      });
    }

    transactions.sort(function (a, b) { return a.date - b.date; });
    return { transactions: transactions, bankName: bankName, error: null };
  }

  function parsePlainText(text) {
    var lines = text.split(/\r?\n/).filter(function (l) { return l.trim() !== ''; });
    var transactions = [];
    for (var i = 0; i < lines.length; i++) {
      var line = lines[i].trim();
      var parts = line.split(/\s{2,}|\t/);
      if (parts.length < 3) {
        var match = line.match(/^(\S+)\s+(.+?)\s+([-$]?[\d,.]+(?:\.\d{2})?)$/);
        if (match) parts = [match[1], match[2], match[3]];
        else continue;
      }
      var date = parseDate(parts[0]);
      if (!date && parts.length > 3) {
        date = parseDate(parts[0] + ' ' + parts[1]);
        if (date) parts = [parts[0] + ' ' + parts[1]].concat(parts.slice(2));
      }
      if (!date) continue;
      var desc = parts.slice(1, parts.length - 1).join(' ');
      var amt = parseAmount(parts[parts.length - 1]);
      if (isNaN(amt)) continue;
      transactions.push({ date: date, description: desc, amount: amt, raw: parts });
    }
    transactions.sort(function (a, b) { return a.date - b.date; });
    return { transactions: transactions, bankName: 'Text Input', error: null };
  }

  function isCSV(text) {
    var lines = text.split(/\r?\n/).filter(function (l) { return l.trim() !== ''; });
    if (lines.length < 2) return false;
    var delimiter = detectDelimiter(text);
    var cols1 = parseCSVLine(lines[0], delimiter).length;
    var cols2 = parseCSVLine(lines[1], delimiter).length;
    return cols1 >= 3 && cols2 >= 3 && Math.abs(cols1 - cols2) <= 1;
  }

  function parse(text) {
    if (!text || text.trim() === '') return { transactions: [], bankName: 'Empty', error: 'No data' };
    if (isCSV(text)) return parseCSV(text);
    return parsePlainText(text);
  }

  var SpendParser = {
    parse: parse,
    parseCSV: parseCSV,
    parsePlainText: parsePlainText,
    parseDate: parseDate,
    parseAmount: parseAmount,
    parseCSVLine: parseCSVLine,
    detectDelimiter: detectDelimiter,
    isCSV: isCSV
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = SpendParser;
  else if (typeof window !== 'undefined') window.SpendParser = SpendParser;
})();
