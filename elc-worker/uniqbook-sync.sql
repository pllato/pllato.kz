-- Служебные таблицы обмена с UniqBook. Настройка подключения выполняется отдельно.
CREATE TABLE IF NOT EXISTS uniqbook_sync (
  k TEXT PRIMARY KEY,
  revision INTEGER NOT NULL,
  status TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS uniqbook_bridge_config (
  id INTEGER PRIMARY KEY,
  verify_hash TEXT NOT NULL,
  retry_hash TEXT NOT NULL
);
