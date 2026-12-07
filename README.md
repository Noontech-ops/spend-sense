# Spend Sense

Drop a bank CSV. See where your money actually goes.

**[Live Demo](https://noontech-ops.github.io/spend-sense/)**

## What it does

Upload or paste bank transaction data from any major US bank. Spend Sense auto-detects the format, categorizes every transaction, and shows you spending patterns you didn't know you had.

- **16 bank profiles** auto-detected: Chase, Bank of America, Wells Fargo, Capital One, Amex, Citi, Discover, PNC, TD Bank, US Bank, plus generic CSV/TSV fallback
- **500+ merchant patterns** across 18 spending categories with Levenshtein fuzzy matching
- **Subscription detection** via periodicity analysis (recurring charges within consistent intervals)
- **Spending personality** classification based on variance, impulse frequency, and category concentration
- **Squarified treemap** for category proportions, day/hour heatmap for timing patterns, monthly trend stacking

## How it works

The parser runs header matching against each bank profile's known column layout, scoring by overlap ratio. For banks with separate debit/credit columns (Capital One, Citi, PNC, TD Bank), amounts are unified into signed values. Date parsing handles 6 format patterns plus month-name strings, with automatic day/month swap detection when values exceed 12.

Categorization normalizes merchant names (strips store numbers, payment processor prefixes like `PAYPAL *` and `SQ *`, location suffixes) then runs substring matching against 500+ patterns. Ambiguous matches fall back to Levenshtein distance with a threshold of 3 edits.

Subscription detection groups transactions by normalized merchant, computes inter-transaction intervals, and flags merchants with coefficient of variation below 0.3 as recurring — filtering out merchants with fewer than 3 occurrences to avoid false positives.

The treemap uses the squarified algorithm: items are laid out row-by-row, greedily adding items to each row while the worst aspect ratio improves, then splitting the remaining space. The heatmap aggregates spend by day-of-week and hour into a 7x24 grid with intensity-mapped cells.

## Run locally

```bash
python3 -m http.server 8080
# Open http://localhost:8080
```

No dependencies. No build step. No data leaves your browser.

## License

MIT
