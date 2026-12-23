-- Administrative provenance links. Existing campaign and battle records remain authoritative.
CREATE TABLE grand_campaign_tactical_links (
 grand_campaign_id TEXT NOT NULL REFERENCES grand_campaigns(id),
 link_id TEXT NOT NULL,
 tactical_campaign_id TEXT NOT NULL UNIQUE REFERENCES tactical_campaigns(id),
 source_revision INTEGER NOT NULL CHECK(source_revision>=0),
 expected_grand_revision INTEGER NOT NULL CHECK(expected_grand_revision>=0),
 status TEXT NOT NULL CHECK(status IN ('active','settled')),
 final_revision INTEGER,
 battles_json TEXT CHECK(battles_json IS NULL OR json_valid(battles_json)),
 PRIMARY KEY(grand_campaign_id,link_id),
 CHECK((status='active' AND final_revision IS NULL AND battles_json IS NULL)
    OR (status='settled' AND final_revision>=source_revision AND battles_json IS NOT NULL))
);
CREATE TRIGGER grand_tactical_link_insert_guard BEFORE INSERT ON grand_campaign_tactical_links
BEGIN
 SELECT CASE WHEN NEW.status!='active' OR NOT EXISTS(
  SELECT 1 FROM grand_campaigns g,tactical_campaigns t
  WHERE g.id=NEW.grand_campaign_id AND g.revision=NEW.expected_grand_revision
   AND t.id=NEW.tactical_campaign_id AND t.revision=NEW.source_revision
   AND json_extract(t.state_json,'$.status') IN ('active','awaiting-battle','completed')
 ) THEN RAISE(ABORT,'grand tactical revision conflict') END;
END;
CREATE TRIGGER grand_tactical_link_settlement_guard BEFORE UPDATE ON grand_campaign_tactical_links
BEGIN
 SELECT CASE WHEN OLD.status!='active' OR NEW.status!='settled'
  OR NEW.grand_campaign_id!=OLD.grand_campaign_id OR NEW.link_id!=OLD.link_id
  OR NEW.tactical_campaign_id!=OLD.tactical_campaign_id OR NEW.source_revision!=OLD.source_revision
  OR NOT EXISTS(SELECT 1 FROM grand_campaigns WHERE id=NEW.grand_campaign_id AND revision=NEW.expected_grand_revision)
  OR NOT EXISTS(SELECT 1 FROM tactical_campaigns WHERE id=NEW.tactical_campaign_id AND revision=NEW.final_revision
    AND json_extract(state_json,'$.status')='completed')
  OR EXISTS(SELECT 1 FROM json_each(NEW.battles_json) b WHERE NOT EXISTS(
    SELECT 1 FROM games g JOIN battle_states s ON s.game_id=g.id
    WHERE g.id=json_extract(b.value,'$.gameId') AND g.status='finished'
     AND g.revision=json_extract(b.value,'$.revision') AND s.revision=g.revision))
 THEN RAISE(ABORT,'grand tactical revision conflict') END;
END;
CREATE TRIGGER grand_tactical_link_delete_guard BEFORE DELETE ON grand_campaign_tactical_links
BEGIN SELECT RAISE(ABORT,'grand tactical link is permanent'); END;
