CREATE TABLE atlas_meta (version INTEGER PRIMARY KEY);
--> statement-breakpoint
CREATE TABLE spots (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  side TEXT NOT NULL,
  ward TEXT NOT NULL,
  phase TEXT NOT NULL,
  x REAL NOT NULL,
  y REAL NOT NULL,
  note TEXT NOT NULL,
  search_text TEXT NOT NULL
);
