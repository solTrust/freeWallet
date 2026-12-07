// Compilation autonome (sans Foundry) via solc-js.
// Foundry reste la référence pour les tests (forge test), mais `npm run build`
// permet de valider les contrats mêmes sur une machine sans Foundry.
const solc = require("solc");
const fs = require("fs");
const path = require("path");

const files = ["src/FreeWalletEscrow.sol", "src/FreeWalletFactory.sol"];
const sources = {};
for (const f of files) {
  sources[f] = { content: fs.readFileSync(f, "utf8") };
}

const input = {
  language: "Solidity",
  sources,
  settings: {
    optimizer: { enabled: true, runs: 200 },
    outputSelection: { "*": { "*": ["abi", "evm.bytecode"] } },
  },
};

const out = JSON.parse(solc.compile(JSON.stringify(input)));
const errors = (out.errors || []).filter((e) => e.severity === "error");
for (const e of out.errors || []) console.log(e.severity, e.formattedMessage);
if (errors.length) process.exit(1);

const outDir = path.join(__dirname, "..", "out");
fs.mkdirSync(outDir, { recursive: true });
for (const [file, contracts] of Object.entries(out.contracts || {})) {
  for (const [name, c] of Object.entries(contracts)) {
    fs.writeFileSync(path.join(outDir, `${name}.json`), JSON.stringify(c, null, 2));
  }
}
console.log("OK — contrats compilés dans out/");
