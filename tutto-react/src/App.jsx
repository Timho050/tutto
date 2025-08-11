import React, { useMemo, useState, useEffect } from 'react'
import { rollDie, scoreValues, hasAnyScoringCombo, defaultScoring } from './dice-utils.js'

const DIE_COUNT = 6

function makeDie(id){
  return { id, value: rollDie(), selected:false, kept:false, rolling:false }
}

function cloneDice(d){ return d.map(x => ({...x})) }

export default function App(){
  const [dice, setDice] = useState(()=> Array.from({length: DIE_COUNT}, (_,i)=> makeDie(i)))
  const [turnPoints, setTurnPoints] = useState(0)
  const [totalPoints, setTotalPoints] = useState(0)
  const [message, setMessage] = useState('Klik op de dobbelstenen om te selecteren.')
  const [scoring, setScoring] = useState(defaultScoring())

  useEffect(()=>{
    // initial little roll flair
    roll(true)
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const availableDice = dice.filter(d => !d.kept)
  const selectedDice = dice.filter(d => d.selected && !d.kept)

  const selectedValues = selectedDice.map(d => d.value)
  const { points: selectedPoints, detail: selectionDetail } = useMemo(
    ()=> scoreValues(selectedValues, scoring),
    [selectedValues.join(','), scoring]
  )

  function setRollingFlags(flag){
    setDice(prev => prev.map(d => (d.kept ? d : { ...d, rolling: flag })))
  }

  function roll(initial=false){
    // if all dice are kept, refresh (Tutto-style fresh dice)
    if(dice.every(d=>d.kept)){
      setDice(Array.from({length:DIE_COUNT}, (_,i)=> makeDie(i)))
      if(!initial) setMessage('Nieuwe worp met 6 dobbelstenen.')
      return
    }
    setRollingFlags(true)
    setTimeout(()=>{
      setDice(prev => prev.map(d => {
        if(d.kept) return d
        return { ...d, value: rollDie(), rolling:false }
      }))
      setMessage('Geworpen. Selecteer je punten of gooi nog eens.')
      setTimeout(()=>{
        // Farkle check on available dice
        const availValues = availableDice.map(d => d.value)
        if(availValues.length>0 && !hasAnyScoringCombo(availValues)){
          setMessage('Farkle! Geen punten in de worp. Beurt voorbij.')
          setTurnPoints(0)
          // reset board for next turn
          setDice(Array.from({length:DIE_COUNT}, (_,i)=> makeDie(i)))
        }
      }, 10)
    }, initial ? 300 : 600)
  }

  function toggleSelect(id){
    setDice(prev => prev.map(d => {
      if(d.id !== id) return d
      if(d.kept) return d
      return { ...d, selected: !d.selected }
    }))
  }

  function keepSelected(){
    if(selectedPoints <= 0) {
      setMessage('Selecteer een geldige combinatie (1, 5, straat, drie gelijke, etc.).')
      return
    }
    setTurnPoints(tp => tp + selectedPoints)
    setDice(prev => prev.map(d => d.selected ? { ...d, selected:false, kept:true } : d))
    setMessage(`+${selectedPoints} punten toegevoegd. Gooi verder of "Bank".`)
    // Tutto check: all dice kept? award bonus + refresh for hot dice
    setTimeout(()=>{
      const allKept = dice.every(d => d.kept || d.selected) // selected will be kept by now visually
      if(allKept){
        setTurnPoints(tp => tp + scoring.tuttoBonus)
        setMessage(`TUTTO! Bonus +${scoring.tuttoBonus}. Je speelt door met 6 dobbelstenen.`)
        // refresh dice for hot dice
        setDice(Array.from({length:DIE_COUNT}, (_,i)=> makeDie(i)))
      }
    }, 0)
  }

  function bank(){
    setTotalPoints(tp => tp + turnPoints)
    setTurnPoints(0)
    setDice(Array.from({length:DIE_COUNT}, (_,i)=> makeDie(i)))
    setMessage('Beurt gebankt. Volgende beurt!')
  }

  function resetGame(){
    setTotalPoints(0)
    setTurnPoints(0)
    setMessage('Nieuw spel gestart. Veel plezier!')
    setDice(Array.from({length:DIE_COUNT}, (_,i)=> makeDie(i)))
  }

  const chanceSingle1or5 = (2/6)
  const chanceAtLeastOne1or5InSix = 1 - Math.pow(4/6, 6)

  return (
    <div className="wrapper">
      <div className="header">
        <h1>🎲 Tutto — dobbelspel</h1>
        <div className="controls">
          <button className="primary" onClick={()=>roll()} title="Gooi de niet-bewaarde dobbelstenen">Gooien</button>
          <button className="good" onClick={keepSelected} disabled={selectedPoints<=0} title="Tel de geselecteerde punten bij je beurt op">Geselecteerde punten nemen (+{selectedPoints || 0})</button>
          <button onClick={bank} title="Sla je beurtpunten op en geef de beurt door">Bank</button>
          <button className="warn" onClick={resetGame}>Reset spel</button>
        </div>
      </div>

      <div className="card">
        <div className="meta">
          <div className="pill">Totaal: <strong>{totalPoints}</strong></div>
          <div className="pill">Beurt: <strong>{turnPoints}</strong></div>
          <div className="pill">Geselecteerd nu: <strong>{selectedPoints}</strong></div>
          <div className="pill">Status: <strong>{message}</strong></div>
        </div>

        <div className="board">
          {dice.map(d => (
            <div
              key={d.id}
              className={["die", d.selected ? "selected":"", d.kept ? "kept":"", d.rolling ? "rolling":""].join(' ').trim()}
              onClick={()=>toggleSelect(d.id)}
              role="button"
              aria-pressed={d.selected}
              title={d.kept ? "Bewaard" : (d.selected ? "Geselecteerd":"Klik om te selecteren")}
            >
              {d.value}
            </div>
          ))}
        </div>

        <div className="footer">
          {selectionDetail.length>0 && (
            <span className="badge" aria-live="polite">🧮 {selectionDetail.join(' • ')}</span>
          )}
          <span className="note">Tip: geselecteerde dobbelstenen krijgen een blauwe rand en rollen niet mee.</span>
        </div>

        <hr />

        <details className="rules">
          <summary>Regels & kansen</summary>
          <p><strong>Scoren (standaard):</strong> 1 = 100, 5 = 50, drie 1en = 1000, drie gelijke 2..6 = waarde × 100, 4/5/6 gelijke verdubbelt/verdriedubbelt/verviervoudigt de triple. Straat (1–6) = 1500. Drie paren = 1500. TUTTO: scoor met alle 6 dobbelstenen ⇒ bonus {scoring.tuttoBonus} en je gooit door met 6 dobbelstenen.</p>
          <p><strong>Farkle:</strong> Gooi je met de overgebleven dobbelstenen geen enkele scorende steen, dan verlies je je beurtpunten.</p>
          <p><strong>Kansjes:</strong> 1 dobbelsteen is 1 of 5 met kans {(chanceSingle1or5*100).toFixed(2)}%. Met 6 dobbelstenen is de kans op <em>minstens</em> één 1 of 5 ≈ {(chanceAtLeastOne1or5InSix*100).toFixed(2)}%.</p>
          <p><em>Wil je andere puntenwaardes?</em> Laat het weten; dan maak ik een instellingenpaneel.</p>
        </details>
      </div>
    </div>
  )
}
