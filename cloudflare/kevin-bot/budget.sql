CREATE TABLE IF NOT EXISTS chat_budget (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  day TEXT NOT NULL,
  neurons INTEGER NOT NULL CHECK (neurons >= 0)
);
