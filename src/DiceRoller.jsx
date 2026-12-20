import {useUiWorkspace} from './UiWorkspace.jsx';
import React, {useEffect, useRef, useState} from 'react';

// Legacy local-only presentation; live battle rolls use DiceRequest.
import {rollDie as secureDie} from '../shared/dice.mjs';

export default function DiceRoller({dice, onRoll, disabled = false, label = 'Roll dice'}) {
  const {preferences}=useUiWorkspace();
  const [faces, setFaces] = useState(() => dice.map(die => ({...die, value: null})));
  const [rolling, setRolling] = useState(false);
  const [error, setError] = useState('');
  const timer = useRef(null);
  const ticker = useRef(null);
  const diceKey = JSON.stringify(dice);
  const resultLabel = rolling ? 'Dice are rolling' : faces.every(face => Number.isInteger(face.value))
    ? 'Results: ' + faces.map(face => `${face.label} ${face.value} on d${face.sides}`).join(', ')
    : 'Dice ready to roll';

  useEffect(() => {
    setFaces(dice.map(die => ({...die, value: null})));
  }, [diceKey]);

  useEffect(() => () => {
    window.clearTimeout(timer.current);
    window.clearInterval(ticker.current);
  }, []);

  async function roll() {
    if (rolling || disabled) return;
    setError('');
    setRolling(true);
    const results = dice.map(die => ({...die, value: secureDie(die.sides)}));
    const instant=preferences.animation==='instant'||window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if(!instant) ticker.current = window.setInterval(() => {
      setFaces(dice.map(die => ({...die, value: secureDie(die.sides)})));
    }, 85);
    timer.current = window.setTimeout(async () => {
      window.clearInterval(ticker.current);
      setFaces(results);
      try {
        await onRoll(results);
      } catch (caught) {
        setError(caught?.message || 'Roll could not be recorded.');
      } finally {
        setRolling(false);
      }
    }, instant?0:preferences.animation==='fast'?400:1150);
  }

  return <div className="dice-roll-group">
    <div className="dice-tray" role="status" aria-live="polite" aria-atomic="true" aria-label={resultLabel}>
      <span className="sr-only">{resultLabel}</span>
      {faces.map((die, index) => <div className={'die-face' + (rolling ? ' rolling' : '')} key={die.id || index}>
        <small>{die.label}</small><strong>{die.value ?? '—'}</strong><small>d{die.sides}</small>
      </div>)}
    </div>
    <button type="button" onClick={roll} disabled={rolling || disabled}>{rolling ? 'Rolling…' : label}</button>
    {error && <p className="error" role="alert">{error}</p>}
  </div>;
}
