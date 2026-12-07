import "dotenv/config";
import postgres from "postgres";

export const sql = postgres(process.env.DATABASE_URL ?? "", {
  max: 10,
});

export type OrderRow = {
  id: string;
  depositor: string;
  bob_contact: string;
  bob_contact_type: "phone" | "whatsapp" | "telegram";
  amount: string;
  nonce: string;
  claim_hash: string;
  escrow_address: string | null;
  deadline: Date;
  status: "created" | "deployed" | "funded" | "claimed" | "refunded";
  otp_hash: string | null;
  otp_expires_at: Date | null;
  created_at: Date;
};

export async function getOrder(id: string): Promise<OrderRow | undefined> {
  const rows = await sql<OrderRow[]>`
    SELECT * FROM orders WHERE id = ${id}
  `;
  return rows[0];
}

export async function createOrder(o: {
  id: string;
  depositor: string;
  bobContact: string;
  bobContactType: "phone" | "whatsapp" | "telegram";
  amount: string;
  nonce: string;
  claimHash: string;
  deadline: Date;
}): Promise<OrderRow> {
  const rows = await sql<OrderRow[]>`
    INSERT INTO orders (id, depositor, bob_contact, bob_contact_type, amount, nonce, claim_hash, deadline)
    VALUES (${o.id}, ${o.depositor}, ${o.bobContact}, ${o.bobContactType},
            ${o.amount}, ${o.nonce}, ${o.claimHash}, ${o.deadline})
    RETURNING *
  `;
  return rows[0]!;
}

export async function setEscrowAddress(id: string, address: string): Promise<void> {
  await sql`
    UPDATE orders SET escrow_address = ${address}, status = 'deployed'
    WHERE id = ${id}
  `;
}

export async function setOtp(id: string, hash: string, expiresAt: Date): Promise<void> {
  await sql`
    UPDATE orders SET otp_hash = ${hash}, otp_expires_at = ${expiresAt}
    WHERE id = ${id}
  `;
}

export async function updateStatus(
  id: string,
  status: OrderRow["status"]
): Promise<void> {
  await sql`UPDATE orders SET status = ${status} WHERE id = ${id}`;
}
