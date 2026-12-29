# Spendez

A personal finance dashboard built with HTML, CSS and vanilla JavaScript. Track daily expenses, compare monthly cash flow and plan savings in Indian rupees.

[Open Spendez](https://spendez.vercel.app/) · [Explore with temporary sample data](https://spendez.vercel.app/?demo=1)

## Try it in a minute

1. Open the demo and compare income and expenses in the cash flow chart.
2. Add an expense and watch the balance and transaction history update.
3. Open Reports to compare spending with the previous month.

## Features

- Add, edit, delete, search and filter transactions.
- Set monthly budgets and savings goals.
- Track subscriptions, spending habits and investments with manual valuations.
- Review monthly reports and export transactions to CSV.
- Switch themes, hide amounts and back up or restore local data.

## Run locally

Download and extract the repository or clone it. Open the folder containing `index.html` in VS Code. With the Live Server extension installed, right-click `index.html` and choose **Open with Live Server**.

Alternatively, with Python 3 installed, run this command from the project folder.

```sh
python -m http.server 8000 --bind 127.0.0.1
```

Visit [localhost:8000](http://localhost:8000). No build step or API keys are required.

## Project files

| File | Purpose |
| --- | --- |
| index.html | Dashboard sections, forms and navigation |
| style.css | Responsive layout, themes and animations |
| script.js | Calculations, charts, interactions and browser storage |

## Data and privacy

Spendez stores records in the current browser using localStorage. Data stays separate across devices, browser profiles and website addresses. Use **Settings → Data management** to back up records before clearing browser data or moving to another address.

The optional PIN hides the interface. Local records and exported backups are unencrypted. Keep personal backups and CSV exports out of this repository.
