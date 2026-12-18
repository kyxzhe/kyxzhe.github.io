// Workers Free is the account-wide hard stop. This guard reserves a conservative
// estimate atomically across locations and releases unused capacity on final usage.
export const dailyLimit = 9800;
export const reserveSql = `
  INSERT INTO chat_budget (id, day, neurons) VALUES (1, date('now'), ?1)
  ON CONFLICT(id) DO UPDATE SET
    day = excluded.day,
    neurons = iif(day = excluded.day, neurons, 0) + excluded.neurons
  WHERE iif(day = excluded.day, neurons, 0) + excluded.neurons <= ?2
  RETURNING day`;

export async function reserve(db, input, qwen) {
  const bytes = new TextEncoder().encode(JSON.stringify(input.messages)).length;
  const amount = Math.ceil((bytes + 256) * (qwen ? 0.041 : 0.0091)
    + input.max_completion_tokens * (qwen ? 0.291 : 0.0273));
  if (amount > dailyLimit) return null;
  const row = await db.prepare(reserveSql).bind(amount, dailyLimit).first();
  if (!row) return null;
  return async (used) => {
    if (!Number.isFinite(used) || used <= 0) return;
    await db.prepare("UPDATE chat_budget SET neurons = neurons - ? WHERE id = 1 AND day = ? AND neurons <= ?")
      .bind(amount - Math.ceil(used), row.day, dailyLimit).run();
  };
}

export async function exhausted(db) {
  const row = await db.prepare("SELECT neurons FROM chat_budget WHERE id=1 AND day=date('now')").first();
  return row?.neurons >= dailyLimit;
}

export async function markExhausted(db) {
  await db.prepare(`INSERT INTO chat_budget (id, day, neurons) VALUES (1, date('now'), ?)
    ON CONFLICT(id) DO UPDATE SET day=excluded.day, neurons=excluded.neurons`)
    .bind(dailyLimit + 1).run();
}
