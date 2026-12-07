# Raksharth

Raksharth is a dependency-free prototype of a financial decision-support workspace for Indian microenterprises. It demonstrates opportunity evaluation, transparent profitability and working-capital calculations, sample opportunity ranking, a lead-to-payment workflow, and a human review step.

The dashboard and pipeline contain illustrative sample data. The calculator uses only the values entered in the page; it does not connect to AI agents, business systems, banks, customers, or payment services. Its estimates omit taxes, existing liabilities, and costs not entered by the user. Review all inputs and terms before making business decisions.

## Run locally

Serve the repository over HTTP so the browser can load the JavaScript modules:

```sh
python3 -m http.server 8000
```

Open <http://localhost:8000>.

Run the financial calculation tests with Node.js:

```sh
node --test tests/finance.test.mjs
```
