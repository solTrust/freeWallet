import "dotenv/config";
import { sql } from "./client.js";

/**
 * Migration initiale. Idempotente : peut être rejouée.
 * Voir NOTES.md §6 pour le modèle de données.
 */
async function migrate() {
  await sql`
    CREATE TABLE IF NOT EXISTS orders (
      id              TEXT PRIMARY KEY,
      depositor       TEXT NOT NULL,
      bob_contact     TEXT NOT NULL,
      bob_contact_type TEXT NOT NULL CHECK (bob_contact_type IN ('phone','whatsapp','telegram')),
      amount          NUMERIC(78,0) NOT NULL,
      nonce           TEXT NOT NULL,
      claim_hash      TEXT NOT NULL,
      escrow_address  TEXT,
      deadline        TIMESTAMPTZ NOT NULL,
      status          TEXT NOT NULL DEFAULT 'created'
                      CHECK (status IN ('created','deployed','funded','claimed','refunded')),
      otp_hash        TEXT,
      otp_expires_at  TIMESTAMPTZ,
      created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
      UNIQUE (depositor, nonce)
    )
  `;
  await sql`CREATE INDEX IF NOT EXISTS idx_orders_status ON orders (status)`;
  await sql`CREATE INDEX IF NOT EXISTS idx_orders_escrow ON orders (escrow_address)`;
  await sql`CREATE INDEX IF NOT EXISTS idx_orders_bob_contact ON orders (bob_contact)`;

  console.log("✅ migration appliquée");
  await sql.end();
}

migrate().catch((e) => {
  console.error("❌ migration échouée", e);
  process.exit(1);
});
