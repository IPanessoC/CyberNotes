import { readFileSync } from 'node:fs';

const directory = new URL('../drizzle/', import.meta.url);
const journal = JSON.parse(readFileSync(new URL('meta/_journal.json', directory), 'utf8'));

export function migrateSQLite(database) {
  database.exec('BEGIN IMMEDIATE');
  try {
    const { user_version: version } = database.prepare('PRAGMA user_version').get();
    for (const { idx, tag } of journal.entries.slice(version)) {
      const sql = readFileSync(new URL(`${tag}.sql`, directory), 'utf8');
      database.exec(sql);
      database.exec(`PRAGMA user_version = ${idx + 1}`);
    }
    database.exec('COMMIT');
  } catch (error) {
    database.exec('ROLLBACK');
    throw error;
  }
}

export function sqliteAdapter(database) {
  const prepare = (sql, values = []) => {
    const statement = database.prepare(sql);
    return {
      bind: (...next) => prepare(sql, next),
      all: () => ({ results: statement.all(...values) }),
      run: () => {
        if (statement.columns().length) return { results: statement.all(...values) };
        statement.run(...values);
        return { results: [] };
      },
    };
  };
  return { prepare, batch(statements) {
    database.exec('BEGIN IMMEDIATE');
    try {
      const results = statements.map(statement => statement.run());
      database.exec('COMMIT');
      return results;
    } catch (error) {
      database.exec('ROLLBACK');
      throw error;
    }
  } };
}
