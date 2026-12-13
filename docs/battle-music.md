# Battle background music
The app-level client player selects setup music in the signed-in lobby and fleet preparation, and battle music by active battle ID. It waits for a browser user gesture, retains the selected track across phase/revision changes, crossfades scene changes and loops over two seconds, and stores mute locally. Browsing the shipyard, previews and signing out stop the music. Device volume/autoplay restrictions may limit crossfades on mobile browsers.

## Audio assets
Both distribution-authorised MP3s were imported from the supplied Dropbox archive using SHA-256 verification of the archive and individual files. The files are committed at `public/audio/setup-theme.mp3` and `public/audio/battle-theme.mp3`. Import workflow run 49125243154 succeeded; the resulting audio commit is 0c5ee1e0048874010f80216bcddc7c28cf27edb6.
The battle loop start of 25 seconds is provisional and must be checked by listening to ensure Kosh's introduction is not repeated. The end points are 204.5 and 810 seconds respectively. The intended volume is 35%.

Before merging, confirm both tracks play in a live browser, mute survives refresh, the loop skips the dialogue, and the consolidated merge gate passes.
