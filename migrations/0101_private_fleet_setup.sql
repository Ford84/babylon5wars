-- Generic blind fleet setup; opt in at battle creation, never after roster disclosure.
ALTER TABLE games ADD COLUMN private_fleets INTEGER NOT NULL DEFAULT 0 CHECK(private_fleets IN (0,1));
