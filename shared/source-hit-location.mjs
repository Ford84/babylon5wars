// Olympus Delta v3 2E/SF p1: on a port-side natural 20 hit location, directly hit C&C.
export function sourceHitLocationOverride(hull,incoming,locationRoll){
 if(incoming!=='port'||locationRoll!==20||!hull?.sourceMechanics?.some(r=>r.id==='port-natural-twenty-command'))return null;
 return {requiresChoice:false,section:'primary',token:'command',candidates:['command']};
}
