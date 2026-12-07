import { test } from "node:test";
import assert from "node:assert/strict";
import { claimHashOf, saltFor, orderIdHash } from "../src/lib/crypto.js";
import { sha256hex, safeEqual } from "../src/lib/ids.js";

test("claimHashOf produit un hash stable et distinct du code clair", () => {
  const a = claimHashOf("secret");
  const b = claimHashOf("secret");
  const c = claimHashOf("autre");
  assert.equal(a, b);
  assert.notEqual(a, c);
  assert.match(a, /^0x[0-9a-f]{64}$/);
});

test("saltFor dépend du nonce (adresses uniques par commande)", () => {
  const s1 = saltFor("0x1111111111111111111111111111111111111111", orderIdHash("o"), "n1");
  const s2 = saltFor("0x1111111111111111111111111111111111111111", orderIdHash("o"), "n2");
  assert.notEqual(s1, s2);
});

test("safeEqual compare correctement", () => {
  assert.equal(safeEqual(sha256hex("x"), sha256hex("x")), true);
  assert.equal(safeEqual(sha256hex("x"), sha256hex("y")), false);
});
