import Database from 'better-sqlite3';

const dbPath = process.env.SQLITE_DB || 'bantumi.db';
export const db = new Database(dbPath);

export function initDb(): void {
  db.exec(`
    CREATE TABLE IF NOT EXISTS Games (
      id TEXT PRIMARY KEY,
      player1_name TEXT NOT NULL,
      player2_name TEXT,
      player1_id TEXT,
      player2_id TEXT,
      pits TEXT NOT NULL DEFAULT '[4,4,4,4,4,4,0,4,4,4,4,4,4,0]',
      current_player INTEGER NOT NULL DEFAULT 1,
      scores TEXT NOT NULL DEFAULT '{"1":0,"2":0}',
      status TEXT NOT NULL DEFAULT 'waiting',
      winner INTEGER,
      message TEXT,
      last_move TEXT,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP,
      updated_at TEXT DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TRIGGER IF NOT EXISTS update_games_updated_at
    AFTER UPDATE ON Games
    FOR EACH ROW
    BEGIN
      UPDATE Games SET updated_at = CURRENT_TIMESTAMP WHERE id = NEW.id;
    END;
  `);

  // Migration: add player1_id if table exists from before this change
  const p1Check = db.prepare(`
    SELECT COUNT(*) AS cnt FROM pragma_table_info('Games') WHERE name = 'player1_id'
  `).get() as { cnt: number };
  if (p1Check.cnt === 0) {
    db.exec(`ALTER TABLE Games ADD COLUMN player1_id TEXT;`);
  }

  // Migration: add player2_id if table exists from before this change
  const p2Check = db.prepare(`
    SELECT COUNT(*) AS cnt FROM pragma_table_info('Games') WHERE name = 'player2_id'
  `).get() as { cnt: number };
  if (p2Check.cnt === 0) {
    db.exec(`ALTER TABLE Games ADD COLUMN player2_id TEXT;`);
  }
}
