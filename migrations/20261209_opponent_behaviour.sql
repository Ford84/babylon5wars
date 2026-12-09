-- Existing multiplayer, solo and experimental battles retain passive defaults.
ALTER TABLE games ADD COLUMN opponent_behaviour TEXT NOT NULL DEFAULT 'passive' CHECK (opponent_behaviour IN ('passive','basic'));
