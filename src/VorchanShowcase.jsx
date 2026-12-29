import ModelViewport from './ModelViewport.jsx';
import ShowcaseSheet from './ShowcaseSheet.jsx';
import {showcaseSheet} from '../shared/showcase-sheets.mjs';
import {SHOWCASE_MODELS,showcaseOpenPetalModel} from '../shared/ship-assets.mjs';
import React, { useMemo, useRef, useState } from 'react';
import {VORCHAN_MODELS} from '../shared/vorchan-models.mjs';
import {SHIP_RACES,shipRaceId,shipsForRace,shipDisplayName} from '../shared/ship-races.mjs';
import {hullProfile} from '../shared/hull-registry.mjs';

export {SHOWCASE_MODELS};
const showcaseRaces=SHIP_RACES.filter(r=>SHOWCASE_MODELS.some(m=>shipRaceId(m)===r.id));
export {VORCHAN_MODELS};

export default function VorchanShowcase({selectedModelId, onSelectedModelChange, showSelector = true} = {}) {
  const [localSelected, setLocalSelected] = useState(SHOWCASE_MODELS.some(m=>m.id===selectedModelId)?selectedModelId:VORCHAN_MODELS[0].id);
  const [race,setRace]=useState(()=>shipRaceId(SHOWCASE_MODELS.find(m=>m.id===selectedModelId))||'centauri');
  const [open, setOpen] = useState(false),[scsOpen,setScsOpen]=useState(false),scsOpener=useRef(null);
  const raceModels=shipsForRace(SHOWCASE_MODELS,race);
  const model = raceModels.find(item => item.id === localSelected) || raceModels[0];
  const [petalsOpen,setPetalsOpen]=useState(false);
  const openPetalModel=useMemo(()=>showcaseOpenPetalModel(model),[model]);
  const displayModel=petalsOpen&&openPetalModel?openPetalModel:model;
  const previewHull=hullProfile(model.id);
  const sheet=showcaseSheet(model);
  // Browsing presentation models must not change the battle's shared STL choice.
  const setSelected = id=>{setScsOpen(false);setPetalsOpen(false);setLocalSelected(id);};
  const changeRace=id=>{setRace(id);setSelected(shipsForRace(SHOWCASE_MODELS,id)[0]?.id??'');};

  return (
    <section className="panel vorchan-showcase" aria-labelledby="vorchan-showcase-title">
      <div className="sectionhead">
        <h2 id="vorchan-showcase-title">3D Model Viewer</h2>
        <span>Public 3D preview</span>
      </div>
      <p>Choose A Race, Then Inspect Its Ships, Light Combat Vessel Groups, Fighter Flights, Breaching Pod Groups And Shuttles. Drag To Rotate And Hold Shift While Scrolling To Zoom.</p>
      <div className="model-showcase-controls">
        {showSelector && <><label htmlFor="model-race-choice">Race</label>
        <select id="model-race-choice" value={race} onChange={event=>changeRace(event.target.value)}>{showcaseRaces.map(r=><option key={r.id} value={r.id}>{r.label}</option>)}</select>
        <label htmlFor="vorchan-model-choice">Select Model</label>
        <select id="vorchan-model-choice" value={model.id} onChange={(event) => setSelected(event.target.value)}>
          {raceModels.map(item => <option key={item.id} value={item.id}>{shipDisplayName(item.label)}</option>)}
        </select></>}
      </div>
      <div className="model-showcase-actions">
        <button type="button" data-testid="model-3d-preview" aria-expanded={open} title={model.label} onClick={() => setOpen((value) => !value)}>
          {open ? 'Close 3D Viewer' : 'Preview Model'}
        </button>
        <button type="button" className="secondary" ref={scsOpener} data-testid="model-scs-preview" aria-haspopup="dialog" aria-expanded={scsOpen} disabled={!sheet} title={sheet?.button??'No control sheet available'} onClick={()=>setScsOpen(true)}>Preview SCS</button>
      </div>
      {scsOpen&&sheet&&<ShowcaseSheet key={sheet.id} sheet={sheet} openerRef={scsOpener} onClose={()=>setScsOpen(false)}/>}
      {previewHull?.source?.publicationStatus==='official-published'&&!previewHull.automaticCombatReady&&<p className="hint">Official AoG Ship · Model And SCS Preview · Battle Activation Pending</p>}
      {model.previewNote&&<p className="hint">{model.previewNote}</p>}
      {open && <ModelViewport model={displayModel} paused={scsOpen} canTogglePetals={!!openPetalModel} onTogglePetals={()=>setPetalsOpen(value=>!value)} />}
      {/* Original model attribution retained in docs/MODEL_ATTRIBUTION.md. */}
    </section>
  );
}
