-- Additive, lossless storage for campaigns beyond the original inline cap.
-- No existing campaign or battle rows are rewritten by this migration.
CREATE TABLE campaign_snapshot_pages (
 campaign_id TEXT NOT NULL REFERENCES tactical_campaigns(id) ON DELETE CASCADE,
 revision INTEGER NOT NULL CHECK(revision>0),
 page_no INTEGER NOT NULL CHECK(page_no>=0 AND page_no<31),
 payload TEXT NOT NULL CHECK(length(CAST(payload AS BLOB)) BETWEEN 1 AND 400000),
 handoff_game_id TEXT,
 handoff_revision INTEGER,
 CHECK((handoff_game_id IS NULL AND handoff_revision IS NULL) OR
       (handoff_game_id IS NOT NULL AND handoff_revision IS NOT NULL AND handoff_revision>=1)),
 PRIMARY KEY(campaign_id,revision,page_no)
);
CREATE TRIGGER campaign_snapshot_page_revision_guard
BEFORE INSERT ON campaign_snapshot_pages
BEGIN
 SELECT CASE WHEN NOT EXISTS (
  SELECT 1 FROM tactical_campaigns c WHERE c.id=NEW.campaign_id AND c.revision=NEW.revision-1
 ) OR (NEW.handoff_game_id IS NOT NULL AND NOT EXISTS (
  SELECT 1 FROM campaign_battle_links l JOIN games g ON g.id=l.game_id
  JOIN battle_states b ON b.game_id=g.id
  WHERE l.campaign_id=NEW.campaign_id AND g.id=NEW.handoff_game_id
  AND g.status='finished' AND g.revision=NEW.handoff_revision AND b.revision=g.revision
 )) THEN RAISE(ABORT,'campaign snapshot revision conflict') END;
END;
CREATE TRIGGER campaign_snapshot_manifest_guard
BEFORE UPDATE OF state_json,revision ON tactical_campaigns
WHEN json_type(NEW.state_json,'$._storage') IS NOT NULL
BEGIN
 SELECT CASE WHEN NEW.revision<>OLD.revision+1
 OR json_extract(NEW.state_json,'$._storage.version') IS NOT 1
 OR json_type(NEW.state_json,'$._storage.pageCount') IS NOT 'integer'
 OR json_extract(NEW.state_json,'$._storage.pageCount') NOT BETWEEN 2 AND 31
 OR json_type(NEW.state_json,'$._storage.byteCount') IS NOT 'integer'
 OR json_extract(NEW.state_json,'$._storage.byteCount') NOT BETWEEN 450001 AND 12000000
 OR json_type(NEW.state_json,'$._storage.digest') IS NOT 'text'
 OR length(json_extract(NEW.state_json,'$._storage.digest'))<>64
 OR NOT EXISTS (
  SELECT 1 FROM campaign_snapshot_pages p
  WHERE p.campaign_id=NEW.id AND p.revision=NEW.revision
  GROUP BY p.campaign_id,p.revision
  HAVING count(*)=json_extract(NEW.state_json,'$._storage.pageCount')
  AND min(p.page_no)=0 AND max(p.page_no)=count(*)-1
  AND sum(length(CAST(p.payload AS BLOB)))=json_extract(NEW.state_json,'$._storage.byteCount')
 ) THEN RAISE(ABORT,'campaign snapshot incomplete') END;
END;
-- Reclaim superseded physical pages, not any logical campaign history.
-- The new revision already contains the full lossless state.
CREATE TRIGGER campaign_snapshot_page_cleanup
AFTER UPDATE OF revision ON tactical_campaigns
BEGIN
 DELETE FROM campaign_snapshot_pages WHERE campaign_id=NEW.id AND revision<>NEW.revision;
END;
