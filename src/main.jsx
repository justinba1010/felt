import React, { useEffect, useMemo, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { actions, cardRanks, chartRows, createStrategy, dealerRanks, defaultRules, handTotal, tableMomentsForUpcard } from './strategy.js'
import { HouseEdge, SessionPanel } from './SessionPanel.jsx'
import { defaultSession, paceByPlayers } from './session.js'
import { fallbackPresets, presetGroups, ruleFields, rulePresets } from './rules.js'
import './style.css'

const tabs = [['strategy', 'Strategy'], ['session', 'Session']]

const categories = [
  { key: 'hard', name: 'Hard totals', term: 'Total' },
  { key: 'soft', name: 'Soft totals', term: 'Total' },
  { key: 'pairs', name: 'Pairs', term: 'Pair' },
]

const playerSuits = ['♦', '♠', '♥', '♣']
const percentage = value => `${(value * 100).toFixed(1)}%`
const units = value => `${value < 0 ? '−' : '+'}${Math.abs(value).toFixed(3)} u`
const dollars = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', signDisplay: 'always' })
const normalized = rank => ['J', 'Q', 'K'].includes(rank) ? '10' : rank
const doubleCodes = {
  hit: { code: 'DH', name: 'Double or Hit' },
  stand: { code: 'DS', name: 'Double or Stand' },
}

const preferencesKey = 'felt-preferences'

function loadPreferences() {
  let saved
  try {
    saved = JSON.parse(window.localStorage.getItem(preferencesKey))
  } catch {
    // Settings stay usable if browser storage is unavailable.
  }

  const rules = { ...defaultRules }
  for (const { key, options } of ruleFields) {
    const value = saved?.rules?.[key]
    if (options.some(([option]) => option === value)) rules[key] = value
  }

  const session = { ...defaultSession }
  const players = saved?.session?.players
  if (paceByPlayers.some((_, index) => String(index + 1) === players)) session.players = players
  for (const key of ['customPace', 'unit', 'bankroll', 'hours']) {
    const value = saved?.session?.[key]
    if (typeof value === 'string' && Number.isFinite(Number(value))) session[key] = value
  }

  return {
    rules,
    preset: rulePresets.get(saved?.preset)?.label,
    session,
    tab: saved?.tab === 'session' ? 'session' : 'strategy',
    category: categories.some(item => item.key === saved?.category) ? saved.category : 'hard',
    evMode: saved?.evMode === 'dollars' ? 'dollars' : 'units',
  }
}

function PlayingCard({ rank, suit, position, picked, onClick }) {
  const red = suit === '♦' || suit === '♥'
  return (
    <button
      id={`card-${position}`}
      type="button"
      className={`playing-card ${rank ? (red ? 'red-card' : 'black-card') : 'empty-card'}`}
      aria-label={`${position === 'dealer' ? 'Dealer upcard' : `Player card ${position + 1}`}${rank ? `, ${rank}` : ', empty'}`}
      aria-expanded={picked}
      aria-controls={picked ? 'rank-picker' : undefined}
      onClick={onClick}
    >
      {rank ? (
        <span className="card-face" aria-hidden="true"><b>{rank}</b><span>{suit}</span></span>
      ) : <span aria-hidden="true">+</span>}
    </button>
  )
}

function Rules({ rules, preset, onChange, onPreset }) {
  const matchesRules = item => ruleFields.every(({ key }) => item.rules[key] === rules[key])
  const chosen = rulePresets.get(preset)
  const selected = chosen && matchesRules(chosen) ? chosen : fallbackPresets.find(matchesRules)

  return (
    <section className="rule-panel" aria-labelledby="rules-heading">
      <div className="rules-title">
        <h2 id="rules-heading">Table rules</h2>
        <label className="field preset-field">
          <span>Rules preset</span>
          <span className="select-wrap">
            <select value={selected?.label ?? ''} onChange={event => onPreset(rulePresets.get(event.target.value))}>
              <option value="" disabled>Custom</option>
              {presetGroups.map(([group, presets]) => (
                <optgroup key={group} label={group}>
                  {presets.map(({ label }) => <option key={label} value={label}>{label}</option>)}
                </optgroup>
              ))}
            </select>
          </span>
        </label>
      </div>
      <div className="rules-fields">
        {ruleFields.map(({ key, label, options }) => (
          <label key={key} className="field">
            <span>{label}</span>
            <span className="select-wrap">
              <select value={rules[key]} onChange={event => onChange(key, event.target.value)}>
                {options.map(([value, name]) => <option key={value} value={value}>{name}</option>)}
              </select>
            </span>
          </label>
        ))}
      </div>
    </section>
  )
}

function Results({ result, formatEv }) {
  if (!result) {
    return <div className="empty-results">Choose two or more player cards and one dealer upcard to see the odds.</div>
  }
  if (result.unavailable) {
    return <div className="empty-results">These cards cannot all be dealt from the selected shoe.</div>
  }

  const best = result.options[0]
  const terminal = best.action === 'blackjack' || best.action === 'bust' || result.total === 21
  return (
    <>
      <div className={`recommendation tone-${best.action}`}>
        <div className="recommendation-top">
          <span className="eyebrow">{terminal ? 'Hand result' : 'Recommended play'}</span>
          <span className="ev-label">Expected value</span>
        </div>
        <div className="recommendation-value">
          <strong>{actions[best.action].name}</strong>
          <span>{formatEv(best.ev)}</span>
        </div>
        <p>{actions[best.action].instruction}</p>
      </div>

      <div className="odds">
        <div className="result-heading">
          <h3>Net outcome</h3>
          <span>For {actions[best.action].name.toLowerCase()}</span>
        </div>
        <div className="odds-bar" aria-hidden="true">
          {['win', 'push', 'loss'].map(outcome => (
            <span key={outcome} className={outcome} style={{ flexGrow: best[outcome] }} />
          ))}
        </div>
        <dl className="odds-values">
          {['win', 'push', 'loss'].map(outcome => (
            <div key={outcome} className={outcome}>
              <dt><i aria-hidden="true" />{outcome}</dt>
              <dd>{percentage(best[outcome])}</dd>
            </div>
          ))}
        </dl>
        {result.dealerBust !== undefined && (
          <p className="dealer-odds">
            <span>Dealer bust <b>{percentage(result.dealerBust)}</b></span>
            {result.dealerBlackjack > 0 && <span>Dealer blackjack <b>{percentage(result.dealerBlackjack)}</b></span>}
          </p>
        )}
      </div>

      {result.options.length > 1 && (
        <div className="comparison">
          <div className="result-heading"><h3>Action comparison</h3><span>Expected value</span></div>
          <dl>
            {result.options.map(({ action, ev }, index) => (
              <div key={action} className={index === 0 ? 'best-action' : undefined}>
                <dt><span className={`legend-code tone-${action}`}>{actions[action].code}</span>{actions[action].name}</dt>
                <dd>{formatEv(ev)}</dd>
              </div>
            ))}
          </dl>
        </div>
      )}
    </>
  )
}

function EvControls({ mode, onMode, wager, onWager, validWager }) {
  return (
    <>
      <div className="ev-controls">
        <div className="field">
          <span id="ev-display-label">EV display</span>
          <div className="segments" role="group" aria-labelledby="ev-display-label">
            <button type="button" aria-pressed={mode === 'units'} onClick={() => onMode('units')}>Units</button>
            <button type="button" aria-pressed={mode === 'dollars'} onClick={() => onMode('dollars')}>Dollars</button>
          </div>
        </div>
        {mode === 'dollars' && (
          <label className="field">
            <span>Wager ($)</span>
            <input type="number" min="0.01" step="0.01" inputMode="decimal" value={wager}
              onChange={event => onWager(event.target.value)} />
          </label>
        )}
      </div>
      {mode === 'dollars' && !validWager && <p className="ev-status" role="status">Enter a positive wager to see dollar EV.</p>}
    </>
  )
}

function HandAnalyzer({ cards, dealer, result, target, setTarget, onPick, onRemove, onClear, ev }) {
  const hand = handTotal(cards.filter(Boolean))
  const activeRank = target === 'dealer' ? dealer : cards[target]

  function closePicker() {
    setTarget(null)
    document.getElementById(`card-${target}`)?.focus()
  }

  return (
    <section className="panel analyzer" aria-labelledby="analyzer-heading">
      <header className="panel-heading analyzer-heading">
        <h2 id="analyzer-heading" tabIndex={-1}>Hand analyzer</h2>
        <button type="button" className="text-button" onClick={onClear} disabled={!dealer && !cards.some(Boolean)}>
          <span aria-hidden="true">↺</span> Clear
        </button>
      </header>

      <div className="card-inputs">
        <div className="player-input">
          <div className="card-label">
            <h3>Your hand</h3>
            {cards.some(Boolean) && <span className="total-badge">{hand.soft ? 'Soft ' : ''}{hand.total}</span>}
          </div>
          <div className="card-row">
            {cards.map((rank, index) => (
              <PlayingCard key={index} position={index} rank={rank} suit={playerSuits[index % playerSuits.length]}
                picked={target === index} onClick={() => setTarget(target === index ? null : index)} />
            ))}
            {cards.every(Boolean) && (
              <button type="button" id={`card-${cards.length}`} className="playing-card add-card" aria-label="Add player card"
                aria-expanded={target === cards.length} aria-controls={target === cards.length ? 'rank-picker' : undefined}
                onClick={() => setTarget(target === cards.length ? null : cards.length)}>
                <span aria-hidden="true">+</span>
              </button>
            )}
          </div>
        </div>
        <div className="dealer-input">
          <div className="card-label"><h3>Dealer</h3></div>
          <PlayingCard position="dealer" rank={dealer} suit="♣"
            picked={target === 'dealer'} onClick={() => setTarget(target === 'dealer' ? null : 'dealer')} />
        </div>
      </div>

      {target !== null && (
        <div key={target} className="rank-picker" id="rank-picker" onKeyDown={event => {
          if (event.key === 'Escape') closePicker()
        }}>
          <div className="picker-heading">
            <h3>{target === 'dealer' ? 'Choose dealer upcard' : `Choose player card ${target + 1}`}</h3>
            <button className="text-button" type="button" onClick={closePicker} aria-label="Close rank picker">×</button>
          </div>
          <div className="ranks" aria-label="Card ranks">
            {cardRanks.map(rank => (
              <button key={rank} type="button" className="rank" autoFocus={rank === (activeRank ?? 'A')}
                aria-pressed={rank === activeRank} onClick={() => onPick(rank)}>{rank}</button>
            ))}
          </div>
          {activeRank && <button className="text-button remove" type="button" onClick={onRemove}>Remove card</button>}
        </div>
      )}
      <EvControls mode={ev.mode} onMode={ev.onMode} wager={ev.wager} onWager={ev.onWager} validWager={ev.validWager} />
      <div className="results" aria-live="polite"><Results result={result} formatEv={ev.format} /></div>
    </section>
  )
}

function useTableStatistics(analyze, decks) {
  const [result, setResult] = useState(null)

  useEffect(() => {
    let index = 0
    let mean = 0
    let secondMoment = 0
    let timer = window.setTimeout(calculateNext)

    function calculateNext() {
      const moments = tableMomentsForUpcard(analyze, decks, dealerRanks[index++])
      mean += moments.mean
      secondMoment += moments.secondMoment
      if (index === dealerRanks.length) setResult({ analyze, mean, variance: Math.max(0, secondMoment - mean ** 2) })
      else timer = window.setTimeout(calculateNext)
    }

    return () => window.clearTimeout(timer)
  }, [analyze, decks])

  return result?.analyze === analyze ? result : null
}

function StrategyChart({ analyze, statistics, category, setCategory, onSelect, cards, dealer, formatEv }) {
  const rows = useMemo(() => chartRows[category].map(row => ({
    ...row,
    plays: dealerRanks.map(upcard => {
      const { options } = analyze(row.cards, upcard, category === 'pairs')
      const best = options[0]
      const fallback = options.find(option => option.action === 'hit' || option.action === 'stand')
      return { ...best, display: best.action === 'double' ? doubleCodes[fallback.action] : actions[best.action] }
    }),
  })), [analyze, category])
  const hand = handTotal(cards)
  const activeCategory = cards.length === 2 && normalized(cards[0]) === normalized(cards[1])
    ? 'pairs' : hand.soft ? 'soft' : 'hard'

  function isCurrent(row, upcard) {
    if (cards.length < 2 || normalized(dealer) !== upcard) return false
    if (category === 'pairs') return activeCategory === 'pairs' && normalized(cards[0]) === row.cards[0]
    return activeCategory === category && handTotal(row.cards).total === hand.total
  }

  return (
    <section className="panel chart-panel" aria-labelledby="chart-heading">
      <header className="panel-heading chart-heading">
        <div>
          <h2 id="chart-heading">Basic strategy chart</h2>
          <p>Select a cell to analyze that matchup.</p>
        </div>
        <HouseEdge statistics={statistics} />
      </header>

      <div className="segments" role="group" aria-label="Chart hand type">
        {categories.map(({ key, name }) => (
          <button type="button" key={key} onClick={() => setCategory(key)} aria-pressed={category === key}>{name}</button>
        ))}
      </div>
      <div className="table-scroll" tabIndex={0} role="region" aria-label="Blackjack strategy table">
        <table>
          <thead>
            <tr>
              <th scope="col">{categories.find(item => item.key === category).term}</th>
              {dealerRanks.map(rank => <th key={rank} scope="col" aria-label={`Dealer upcard ${rank}`}>{rank}</th>)}
            </tr>
          </thead>
          <tbody>
            {rows.map(row => (
              <tr key={row.label}>
                <th scope="row">{row.label}</th>
                {row.plays.map(({ action, ev, display }, index) => {
                  const upcard = dealerRanks[index]
                  const selected = isCurrent(row, upcard)
                  const description = `${row.label} vs dealer ${upcard}: ${display.name}, ${formatEv(ev)}`
                  return (
                    <td key={upcard}>
                      <button type="button" className={`strategy-cell tone-${action}${selected ? ' selected-cell' : ''}`}
                        title={description} aria-label={description} aria-current={selected ? 'true' : undefined}
                        onClick={() => onSelect(row.cards, upcard)}>
                        {display.code}
                      </button>
                    </td>
                  )
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <ul className="legend" aria-label="Strategy abbreviations">
        {['hit', 'stand', 'split', 'surrender'].map(action => (
          <li key={action}><span className={`legend-code tone-${action}`}>{actions[action].code}</span>{actions[action].name}</li>
        ))}
        {Object.values(doubleCodes).map(({ code, name }) => (
          <li key={code}><span className="legend-code tone-double">{code}</span>{name}</li>
        ))}
      </ul>
    </section>
  )
}

function Methodology({ dialog }) {
  return (
    <dialog ref={dialog} className="methodology" aria-labelledby="method-heading">
      <div className="panel-heading">
        <h2 id="method-heading">How the model works</h2>
        <form method="dialog"><button className="text-button" aria-label="Close methodology">×</button></form>
      </div>
      <p>The model starts with a fresh shoe of the selected size and removes the player cards and dealer upcard. Stand, hit, and double account for subsequent draws without replacement. Split estimates use the remaining rank mix at the time of the split, held fixed for the split hands.</p>
      <p>The dealer checks for blackjack with an ace or ten-value upcard. Two-card forecasts include the chance of dealer blackjack before the check. Hands with three or more cards assume the check has already cleared.</p>
      <p>Aces can be split once. The Hit split aces rule allows further hits after the first card on each ace. Doubling split aces is unavailable. Other pairs can be re-split up to the chosen hand limit. A split round breaks even when the combined profit is zero. A 21 after a split pays as a regular win.</p>
      <p>Casino and cruise presets describe specific reported tables. Rules can vary by table and sailing. Check the posted rules and adjust the settings to match.</p>
      <p>The chart uses representative starting hands. When doubling is unavailable, use the fallback shown by DH or DS. The analyzer uses the cards you enter, so its recommendation can differ for another hand with the same total.</p>
      <p>EV measures expected profit per unit of original stake, including extra bets on doubles and splits. The estimated house edge averages the best action across all opening deals in a fresh shoe and includes the split approximation.</p>
      <p>Session variance uses the same opening-deal probabilities and includes the full payoff from doubles and splits. Bust time uses a continuous bankroll approximation. Preset table speeds are typical hands per hour for one occupied seat. <a href="https://wizardofodds.com/ask-the-wizard/blackjack/general/" target="_blank" rel="noreferrer">Table speed reference</a></p>
    </dialog>
  )
}

function App() {
  const [saved] = useState(loadPreferences)
  const [{ rules, preset }, setTable] = useState({ rules: saved.rules, preset: saved.preset })
  const [tab, setTab] = useState(saved.tab)
  const [session, setSession] = useState(saved.session)
  const [cards, setCards] = useState(['9', '2'])
  const [dealer, setDealer] = useState('6')
  const [target, setTarget] = useState(null)
  const [category, setCategory] = useState(saved.category)
  const [evMode, setEvMode] = useState(saved.evMode)
  const dialog = useRef(null)
  const analyze = useMemo(() => createStrategy(rules), [rules])
  const statistics = useTableStatistics(analyze, rules.decks)
  const actualCards = useMemo(() => cards.filter(Boolean), [cards])
  const result = useMemo(() => analyze(actualCards, dealer), [analyze, actualCards, dealer])
  const wager = Number(session.unit)
  const validWager = wager >= 0.01 && Number.isFinite(wager ** 2)

  useEffect(() => {
    try {
      window.localStorage.setItem(preferencesKey, JSON.stringify({ rules, preset, tab, session, category, evMode }))
    } catch {
      // The current settings still work without persistence.
    }
  }, [rules, preset, tab, session, category, evMode])

  function formatEv(value) {
    if (evMode === 'units') return units(value)
    return validWager ? dollars.format(value * wager).replace(/^-/, '−') : '—'
  }

  function pickRank(rank) {
    if (target === 'dealer') setDealer(rank)
    else {
      const next = [...cards]
      next[target] = rank
      setCards(next)
    }
    setTarget(null)
    requestAnimationFrame(() => document.getElementById(`card-${target}`)?.focus())
  }

  function removeCard() {
    if (target === 'dealer') setDealer(null)
    else {
      const next = [...cards]
      if (next.length <= 2) next[target] = null
      else {
        next.splice(target, 1)
        while (next.length > 2 && !next.at(-1)) next.pop()
      }
      setCards(next)
    }
    setTarget(null)
    requestAnimationFrame(() => {
      const cardId = target === 'dealer' ? target : Math.min(target, Math.max(1, cards.length - 2))
      document.getElementById(`card-${cardId}`)?.focus()
    })
  }

  function clearHand() {
    setCards([null, null])
    setDealer(null)
    setTarget(0)
  }

  function loadMatchup(nextCards, upcard) {
    setCards(nextCards)
    setDealer(upcard)
    setTarget(null)
    if (window.matchMedia('(max-width: 680px)').matches) {
      document.getElementById('analyzer-heading')?.focus()
    }
  }

  function changeTabWithKeyboard(event) {
    const index = tabs.findIndex(([key]) => key === tab)
    const destinations = { ArrowRight: (index + 1) % tabs.length,
      ArrowLeft: (index + tabs.length - 1) % tabs.length, Home: 0, End: tabs.length - 1 }
    const next = tabs[destinations[event.key]]?.[0]
    if (!next) return
    event.preventDefault()
    setTab(next)
    document.getElementById(`tab-${next}`)?.focus()
  }

  return (
    <>
      <header className="site-header">
        <div className="header-content wrap">
          <div className="brand"><span className="brand-mark" aria-hidden="true">♠</span> Felt<span className="brand-period">.</span></div>
          <button type="button" className="method-button" onClick={() => dialog.current.showModal()}>
            <span aria-hidden="true">ⓘ</span> Methodology
          </button>
        </div>
      </header>
      <main className="wrap">
        <div className="intro">
          <div>
            <h1>Blackjack <em>Strategy Lab</em></h1>
            <p>Analyze a hand, compare your options, and build a strategy chart for your table.</p>
          </div>
          <div className="hero-suits" aria-hidden="true"><span>♣</span><span>♦</span><span>♠</span></div>
        </div>

        <div className="app-tabs" role="tablist" aria-label="Blackjack tools" onKeyDown={changeTabWithKeyboard}>
          {tabs.map(([key, label]) => (
            <button key={key} type="button" role="tab" id={`tab-${key}`} aria-selected={tab === key}
              aria-controls={`view-${key}`} tabIndex={tab === key ? 0 : -1} onClick={() => setTab(key)}>{label}</button>
          ))}
        </div>
        <Rules rules={rules} preset={preset}
          onPreset={item => setTable({ rules: item.rules, preset: item.label })}
          onChange={(key, value) => setTable(current => ({ rules: { ...current.rules, [key]: value } }))} />

        <div id="view-strategy" role="tabpanel" aria-labelledby="tab-strategy" hidden={tab !== 'strategy'}>
          {tab === 'strategy' && (
            <div className="workbench">
              <HandAnalyzer cards={cards} dealer={dealer} result={result} target={target} setTarget={setTarget}
                onPick={pickRank} onRemove={removeCard} onClear={clearHand}
                ev={{
                  mode: evMode, onMode: setEvMode, wager: session.unit, validWager, format: formatEv,
                  onWager: unit => setSession(current => ({ ...current, unit })),
                }} />
              <StrategyChart analyze={analyze} statistics={statistics} category={category} setCategory={setCategory} cards={actualCards} dealer={dealer}
                onSelect={loadMatchup} formatEv={formatEv} />
            </div>
          )}
        </div>
        <div id="view-session" role="tabpanel" aria-labelledby="tab-session" hidden={tab !== 'session'}>
          {tab === 'session' && <SessionPanel settings={session} setSettings={setSession} statistics={statistics} />}
        </div>
        <footer><span aria-hidden="true">♠</span> {rules.decks}-deck shoe <span aria-hidden="true">·</span> U.S. dealer peek</footer>
      </main>
      <Methodology dialog={dialog} />
    </>
  )
}

createRoot(document.getElementById('root')).render(<App />)
