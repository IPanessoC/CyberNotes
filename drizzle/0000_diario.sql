CREATE TABLE IF NOT EXISTS articles (
  id TEXT PRIMARY KEY NOT NULL,
  source TEXT NOT NULL,
  section TEXT NOT NULL,
  title TEXT NOT NULL,
  summary TEXT NOT NULL,
  url TEXT NOT NULL,
  edition TEXT NOT NULL,
  published TEXT NOT NULL,
  priority INTEGER NOT NULL,
  label TEXT,
  identifiers TEXT NOT NULL DEFAULT '',
  revised TEXT NOT NULL
);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS articles_edition ON articles (edition DESC, priority DESC, published DESC);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS articles_section ON articles (section, edition DESC);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS source_status (
  source TEXT PRIMARY KEY NOT NULL,
  checked_at TEXT NOT NULL,
  ok_at TEXT,
  item_count INTEGER NOT NULL,
  error TEXT
);
