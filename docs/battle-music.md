# Battle background music
The app-level client player selects setup music in the signed-in lobby and fleet preparation, and battle music by active battle ID. It waits for a browser user gesture, retains the selected track across phase/revision changes, crossfades scene changes and loops over two seconds, and stores mute locally. Browsing the shipyard, previews and signing out stop the music. Device volume/autoplay restrictions may limit crossfades on mobile browsers.
 
## Required assets (not yet committed)
The user-supplied, distribution-authorised audio archive is in Dropbox at `/Babylon 5 Wars/Asset Imports/b5wars-music-assets.zip`. Extract its two MP3 files into `public/audio/` on this PR branch, retaining the exact names `setup-theme.mp3` and `battle-theme.mp3`. Do not commit temporary Dropbox download credentials. The battle loop start of 25 seconds is provisional and must be checked by listening to ensure Kosh's introduction is not repeated. The end points are 204.5 and 810 seconds respectively. The intended volume is 35%.
 
Before merging, confirm both static assets are present, both tracks play in a live browser, mute survives refresh, the loop skips the dialogue, and the consolidated merge gate passes. The draft PR is not deployable until the audio files are added.
