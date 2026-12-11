-- Páginas lidas em cada dia (soma do que a pessoa avançou na leitura atual naquele dia).
ALTER TABLE reading_days ADD COLUMN pages INTEGER NOT NULL DEFAULT 0;
