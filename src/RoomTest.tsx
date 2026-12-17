import { useEffect, useRef, useState } from 'react'
import { ArrowRight, Check, ClipboardCheck, Download, Maximize2, Minimize2, Projector, RotateCcw, X } from 'lucide-react'
import { asCount, makeRounds, scoreRounds, testCsv } from './roomTestLogic'
import { rows, targetFor, type Room, type Row } from './room'
import './room-test.css'

interface RoomTestProps {
  onClose: () => void
  room: Room
  startRow: Row
  basePercent: number
}

// The hand-drawn digits span exactly 100 units including the round stroke.
// This avoids depending on a platform font's em square or baseline.
const digits: Record<string, string> = {
  '2': 'M7 26 C7 15 18 7 34 7 C50 7 61 15 61 28 Q61 42 47 56 L7 93 H61',
  '3': 'M8 18 Q18 7 34 7 C50 7 60 16 60 28 Q60 49 30 49 Q62 49 62 71 C62 84 52 93 34 93 Q16 93 7 82',
  '4': 'M48 93 V7 L6 67 H63',
  '5': 'M58 7 H13 L10 47 C36 33 62 44 62 67 C62 82 51 93 34 93 Q18 93 7 84',
  '6': 'M54 7 C22 22 7 45 7 66 A27 27 0 1 0 61 66 A27 27 0 1 0 7 66',
  '7': 'M6 7 H63 L18 93',
  '8': 'M34 47 C-1 47 1 7 34 7 C67 7 69 47 34 47 C-3 47 -3 93 34 93 C71 93 71 47 34 47 Z',
  '9': 'M14 93 C46 78 61 55 61 34 A27 27 0 1 0 7 34 A27 27 0 1 0 61 34',
}

const conditions = ['Original', 'Target'] as const
const percent = (value: number) => Number(value.toFixed(2)) + '%'

function ProjectedCode({ code, size }: { code: string; size: number }) {
  const scale = 9 * size / 100
  return (
    <svg className="rt-code" viewBox="0 0 1600 900" role="img" aria-label={'Code ' + code.split('').join(' ')}>
      <g transform={'translate(800 450) scale(' + scale + ') translate(-172 -50)'}
        fill="none" stroke="white" strokeWidth="14" strokeLinecap="round" strokeLinejoin="round">
        {code.split('').map((digit, i) => (
          <path key={i} d={digits[digit]} transform={'translate(' + i * 92 + ' 0)'} />
        ))}
      </g>
    </svg>
  )
}

function saveResults(csv: string) {
  const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }))
  const a = document.createElement('a')
  a.href = url
  a.download = 'rowproof-room-test.csv'
  a.click()
  window.setTimeout(() => URL.revokeObjectURL(url), 1000)
}

export function RoomTest({ room, startRow, basePercent, onClose }: RoomTestProps) {
  const [rounds, setRounds] = useState(() => makeRounds())
  const [step, setStep] = useState<'setup' | 'project' | 'score'>('setup')
  const [index, setIndex] = useState(0)
  const [row, setRow] = useState(rows[startRow])
  const roomName = room.name
  const targetPercent = targetFor(room.distances[rows.indexOf(row)],room.height)!
  const [people, setPeople] = useState('')
  const [entries, setEntries] = useState<string[]>(() => rounds.map(() => ''))
  const [full, setFull] = useState(Boolean(document.fullscreenElement))
  const [fullError, setFullError] = useState(false)
  const ownFullscreen = useRef(false)
  const frame = useRef<HTMLDivElement>(null)
  const sizes = { Original: basePercent, Target: targetPercent }
  const round = rounds[index]
  const score = scoreRounds(rounds, people, entries)
  const peopleCount = asCount(people, 1, 9999)
  const validSizes = Object.values(sizes).every(size => size > 0 && size <= 40)

  useEffect(() => {
    function sync() {
      if (!document.fullscreenElement) ownFullscreen.current = false
      setFull(Boolean(document.fullscreenElement))
    }
    document.addEventListener('fullscreenchange', sync)
    return () => {
      document.removeEventListener('fullscreenchange', sync)
      if (ownFullscreen.current && document.fullscreenElement) {
        void document.exitFullscreen().catch(() => {})
      }
    }
  }, [])

  useEffect(() => {
    if (step === 'project') frame.current?.focus()
  }, [step])

  async function toggleFull() {
    setFullError(false)
    try {
      if (document.fullscreenElement) await document.exitFullscreen()
      else {
        await document.documentElement.requestFullscreen()
        ownFullscreen.current = true
      }
    } catch {
      setFullError(true)
    }
    frame.current?.focus()
  }

  function next() {
    if (index < rounds.length) setIndex(index + 1)
    else {
      if (ownFullscreen.current) void toggleFull()
      setStep('score')
    }
  }

  function reset() {
    setRounds(makeRounds())
    setIndex(0)
    setPeople('')
    setEntries(rounds.map(() => ''))
    setStep('setup')
  }

  const closeButton = <button type="button" className="rt-icon" aria-label="Close room test" onClick={onClose}><X size={18} /></button>

  if (step === 'project') {
    return (
      <div className="rt-stage" ref={frame} tabIndex={-1} onKeyDown={event => {
        if (event.key === 'ArrowRight' || (event.key === ' ' && event.target === frame.current)) {
          event.preventDefault()
          if (!event.repeat) next()
        }
      }}>
        {round ? (
          <>
            <ProjectedCode code={round.code} size={sizes[round.condition]} />
            <div className="rt-round" aria-live="polite">Round {index + 1} / {rounds.length}</div>
            <h2>Write the four digits you see</h2>
          </>
        ) : (
          <div className="rt-collected">
            <ClipboardCheck size={44} />
            <h2>That’s all eight rounds</h2>
            <p>Collect the answer sheets before revealing the codes.</p>
          </div>
        )}
        <div className="rt-stage-actions">
          {document.fullscreenEnabled && (
            <button type="button" className="rt-icon" aria-label={full ? 'Exit fullscreen' : 'Enter fullscreen'} onClick={toggleFull}>
              {full ? <Minimize2 size={18} /> : <Maximize2 size={18} />}
            </button>
          )}
          {closeButton}
        </div>
        <div className="rt-controls">
          {fullError && <span role="alert">Fullscreen unavailable. Use your browser’s fullscreen control.</span>}
          <button type="button" className="rt-btn" onClick={next}>
            {!round ? 'Show answer key' : index === rounds.length - 1 ? 'Finish rounds' : 'Next round'}
            <ArrowRight size={17} />
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className="rt-content">
      <div className="rt-top">
        <span className="rt-symbol"><Projector size={20} /></span>
        <div>
          <h2 id="room-test-title">{step === 'score' ? 'Score the room' : 'Room test'}</h2>
          <p>{roomName}{step === 'score' && ' · ' + row + ' row'}</p>
        </div>
        {closeButton}
      </div>
      {step === 'setup' ? (
        <>
          <p className="rt-lead">Can your audience read the digits? Compare the original and target sizes with eight short rounds.</p>
          <div className="rt-sizes">
            {conditions.map(key => (
              <div key={key}><span>{key} height</span><strong>{percent(sizes[key])}</strong></div>
            ))}
          </div>
          <fieldset className="rt-rows">
            <legend>Which row are you testing?</legend>
            {rows.map(r => (
              <button key={r} type="button" aria-pressed={r === row} onClick={() => setRow(r)}>
                {r === row && <Check size={14} />} {r}
              </button>
            ))}
          </fieldset>
          <ol className="rt-guide">
            <li>Project at the same 16:9 size as your slides. Keep seats and lighting fixed.</li>
            <li>Ask everyone to write one code per round on paper. Use a dash for a missed code.</li>
            <li>Allow eight seconds each. Click Next or press the right arrow to advance, then tally exact matches.</li>
          </ol>
          {!validSizes && <p role="alert" className="rt-warning">For four digits to fit, choose a letter height above zero and up to 40% of your slide.</p>}
          {basePercent === targetPercent && <p className="rt-note">The two sizes match. Both sets will test the same height.</p>}
          <div className="rt-footer">
            <span>One row per test. Results stay on this device.</span>
            <button className="rt-btn rt-primary" type="button" disabled={!validSizes} onClick={() => setStep('project')}>Start test <ArrowRight size={17} /></button>
          </div>
        </>
      ) : (
        <>
          <label className="rt-people">
            People who completed all eight rounds
            <input type="text" inputMode="numeric" maxLength={4} placeholder="0" value={people}
              aria-invalid={people !== '' && peopleCount === null} onChange={e => setPeople(e.target.value)} />
          </label>
          <p className="rt-note">Enter the number of exact matches per round. Count a dash as a miss. Exclude interrupted sheets.</p>
          <div className="rt-grid">
            {rounds.map(({ code }, i) => (
              <label className="rt-entry" key={code}>
                <span>{String(i + 1).padStart(2, '0')}</span>
                <b>{code}</b>
                <input type="text" inputMode="numeric" maxLength={4} value={entries[i]} placeholder="–"
                  aria-label={'Round ' + (i + 1) + ' correct answers'}
                  aria-invalid={entries[i] !== '' && asCount(entries[i], 0, peopleCount ?? 9999) === null}
                  onChange={e => setEntries(entries.map((v, j) => j === i ? e.target.value : v))} />
              </label>
            ))}
          </div>
          <div aria-live="polite">
            {score ? (
              <div className="rt-result">
                {conditions.map(key => (
                  <div key={key}>
                    <span>{key} · {percent(sizes[key])}</span>
                    <b>{score.totals[key]} / {score.attempts}</b>
                  </div>
                ))}
                <div><span>Change in accuracy</span><b>{score.delta > 0 ? '+' : ''}{Number(score.delta.toFixed(1))} pp</b></div>
              </div>
            ) : (
              <p className="rt-hint">Enter a group size from 1 to 9,999 and a count from 0 to {peopleCount ?? 'the group size'} for every round.</p>
            )}
          </div>
          <p className="rt-note">Each person makes four attempts per size. Change is in percentage points. Results describe this group and projector only.</p>
          <div className="rt-footer">
            <button type="button" className="rt-btn" onClick={reset}><RotateCcw size={15} /> New test</button>
            <button type="button" className="rt-btn rt-primary" disabled={!score}
              onClick={() => score && saveResults(testCsv(roomName, row, rounds, sizes, score))}>
              <Download size={16} /> Save CSV
            </button>
          </div>
        </>
      )}
    </div>
  )
}
