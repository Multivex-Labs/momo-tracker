# Momo Tracker

Parses Tanzanian mobile money SMS (M-Pesa, Tigo Pesa, Airtel Money) into structured, categorized expenses.

## Problem
Mobile money SMS are easy to lose and hard to analyze. This tool turns them into a clean table and a spending summary by category.

## Features
- [x] Parse sent / received / withdraw / bill SMS (Swahili + English)
- [x] Extract amount, party, fee and balance
- [x] Auto-categorize (Umeme/Maji, Chakula, Usafiri, Intaneti/Simu, Cash, Mapato)
- [x] Spending summary
- [ ] Web UI (paste SMS, see table)
- [ ] Monthly charts
- [ ] Custom category rules
- [ ] Export to CSV

## Run
```bash
npm start                 # uses samples/sms.txt
npm start path/to/file.txt
npm test
```

No dependencies, requires Node 18+.

## Privacy
SMS never leave your machine. Do not commit real SMS: use `samples/real-*.txt` (git-ignored) for your own data.

## Roadmap
React UI, charts, CSV export, more operator formats.
