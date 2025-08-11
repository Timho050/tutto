
export function rollDie(){
  return Math.floor(Math.random()*6)+1
}

export function isStraight(counts){
  // expects counts[1..6]
  for(let i=1;i<=6;i++){
    if(counts[i] !== 1) return false
  }
  return true
}

export function isThreePairs(counts){
  let pairs = 0
  for(let i=1;i<=6;i++){
    if(counts[i] === 2) pairs++
  }
  return pairs === 3
}

export function countValues(values){
  const counts = Array(7).fill(0)
  values.forEach(v => counts[v]++)
  return counts
}

export function hasAnyScoringCombo(values){
  const c = countValues(values)
  // singles 1 or 5
  if(c[1] > 0 || c[5] > 0) return true
  // any triple+
  for(let v=1; v<=6; v++){
    if(c[v] >= 3) return true
  }
  // straight
  if(isStraight(c)) return true
  // three pairs
  if(isThreePairs(c)) return true
  return false
}

// Returns {points, detail: string[]}
export function scoreValues(values, scoring = defaultScoring()){
  const counts = countValues(values)
  let points = 0
  const detail = []
  // straight
  if(values.length === 6 && isStraight(counts)){
    points += scoring.straight
    detail.push(`straat 1-6 = ${scoring.straight}`)
    return { points, detail }
  }
  // three pairs
  if(values.length === 6 && isThreePairs(counts)){
    points += scoring.threePairs
    detail.push(`drie paren = ${scoring.threePairs}`)
    return { points, detail }
  }
  // triples and above
  for(let face=1; face<=6; face++){
    if(counts[face] >= 3){
      let base = (face === 1) ? scoring.triple1 : scoring.tripleN * face
      let qty = counts[face]
      if(qty === 3){
        points += base
        detail.push(`drie ${face} = ${base}`)
      } else if(qty === 4){
        points += base * 2
        detail.push(`vier ${face} = ${base*2}`)
      } else if(qty === 5){
        points += base * 3
        detail.push(`vijf ${face} = ${base*3}`)
      } else if(qty >= 6){
        points += base * 4
        detail.push(`zes ${face} = ${base*4}`)
      }
      counts[face] -= Math.min(qty,6) // consume all for simplicity
    }
  }
  // singles 1s and 5s
  if(counts[1] > 0){
    const s = counts[1]*scoring.single1
    points += s
    detail.push(`${counts[1]}×1 = ${s}`)
  }
  if(counts[5] > 0){
    const s = counts[5]*scoring.single5
    points += s
    detail.push(`${counts[5]}×5 = ${s}`)
  }
  return { points, detail }
}

export function defaultScoring(){
  return {
    single1: 100,
    single5: 50,
    triple1: 1000,
    tripleN: 100,  // face * tripleN for 2..6
    straight: 1500,
    threePairs: 1500,
    tuttoBonus: 1000
  }
}
