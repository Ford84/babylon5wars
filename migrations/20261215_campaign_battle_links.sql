-- Transactional link and revision guard; no existing battle data rewritten.
CREATE TABLE campaign_battle_links (
 campaign_id TEXT NOT NULL REFERENCES tactical_campaigns(id),
 encounter_id TEXT NOT NULL,
 game_id TEXT NOT NULL UNIQUE REFERENCES games(id),
 expected_revision INTEGER NOT NULL CHECK(expected_revision >= 0),
 PRIMARY KEY(campaign_id, encounter_id)
);
CREATE TRIGGER campaign_battle_link_revision_guard
BEFORE INSERT ON campaign_battle_links
BEGIN
 SELECT CASE WHEN NOT EXISTS (
  SELECT 1 FROM tactical_campaigns c, json_each(c.state_json,'$.movement.encounters') e
  WHERE c.id=NEW.campaign_id AND c.revision=NEW.expected_revision
  AND json_extract(c.state_json,'$.status')='awaiting-battle'
  AND json_extract(e.value,'$.id')=NEW.encounter_id
  AND json_extract(e.value,'$.status')='battle-requested'
 ) THEN RAISE(ABORT,'campaign battle revision conflict') END;
END;
-- Even if a legacy deletion path is used, a linked battle must not vanish.
CREATE TRIGGER campaign_linked_game_delete_guard
BEFORE DELETE ON games
WHEN EXISTS(SELECT 1 FROM campaign_battle_links WHERE game_id=OLD.id)
BEGIN
 SELECT RAISE(ABORT,'campaign linked battle cannot be deleted');
END;
