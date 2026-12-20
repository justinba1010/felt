import React from 'react'
import { defaultSession, paceByPlayers, ruinHandsAtPercentile, sessionOutcomes } from './session.js'

const dollars = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' })
const decimal = new Intl.NumberFormat('en-US', { maximumFractionDigits: 2, minimumFractionDigits: 2 })
const integer = new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 })
const percent = new Intl.NumberFormat('en-US', { style: 'percent', maximumFractionDigits: 1 })
const wholeDollars = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 })
const duration = new Intl.NumberFormat('en-US', { maximumFractionDigits: 1 })
const percentiles = [0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9, 0.99]

function formatTime(hours, percentile) {
  if (!Number.isFinite(hours)) return `Never reaches ${percent.format(percentile)}`
  if (hours === 0) return '0 min'
  if (hours < 1) return `${Math.max(1, Math.round(hours * 60))} min`
  return `${duration.format(hours)} hr`
}

function BankrollResult({ projection, percentile, index, wager, startingBankroll }) {
  if (!projection) return '—'
  if (percentile <= projection.bust) return <span className="net-loss">BUST</span>

  const change = projection.netResults[index]
  const description = change < 0 ? 'Below starting bankroll' : change > 0 ? 'Above starting bankroll' : 'Break even'
  return <span className={change < 0 ? 'net-loss' : 'net-nonnegative'}>
    <span className="visually-hidden">{description} </span>{wholeDollars.format(startingBankroll + change * wager)}
  </span>
}

export function HouseEdge({ statistics }) {
  const playerAdvantage = statistics?.mean > 0
  const color = statistics ? (playerAdvantage ? 'edge-player' : 'edge-house') : ''

  return (
    <div className={`house-edge ${color}`} aria-live="polite">
      <span>{playerAdvantage ? 'Player edge' : 'House edge'}</span>
      <strong>{statistics ? `${(Math.abs(statistics.mean) * 100).toFixed(2)}%` : '…'}</strong>
    </div>
  )
}

export function SessionPanel({ settings, setSettings, statistics }) {
  const { players, customPace, unit, bankroll, hours } = settings
  const defaultPace = paceByPlayers[Number(players) - 1]
  const handsPerHour = customPace ?? String(defaultPace)
  const rate = Number(handsPerHour)
  const wager = Number(unit)
  const startingBankroll = Number(bankroll)
  const startingUnits = startingBankroll / wager
  const validBet = unit !== '' && wager >= 0.01 && Number.isFinite(wager ** 2)
  const validBankroll = bankroll !== '' && startingUnits >= 0 && Number.isFinite(startingUnits)
  const validPace = Number.isSafeInteger(rate) && rate > 0
  const inputsValid = validBet && validBankroll && validPace
  const sessionHours = Number(hours)
  const validHours = sessionHours > 0 && Number.isFinite(sessionHours * rate)
  const playerAdvantage = statistics?.mean > 0
  const ready = statistics && inputsValid
  const variance = ready ? statistics.variance * rate * wager ** 2 : null
  const projection = ready && validHours
    ? sessionOutcomes(rate * sessionHours, startingUnits, statistics.mean, statistics.variance, percentiles)
    : null
  const hourlyRows = [
    [playerAdvantage ? 'Expected gain/hr' : 'Expected loss/hr', ready ? dollars.format(Math.abs(statistics.mean) * rate * wager) : '—'],
    ['Variance/hr ($²)', ready ? decimal.format(variance) : '—'],
    ['Hourly std. dev.', ready ? dollars.format(Math.sqrt(variance)) : '—'],
  ]
  const outcomeRows = [
    ['Chance of finishing ahead', projection ? percent.format(projection.ahead) : '—'],
    ['Chance of going bust', projection ? percent.format(projection.bust) : '—'],
  ]

  function update(field, value) {
    setSettings(current => ({ ...current, [field]: value }))
  }

  return (
    <div className="workbench session-workbench">
      <section className="panel" aria-labelledby="session-settings">
        <header className="panel-heading">
          <h2 id="session-settings">Session settings</h2>
          <button type="button" className="text-button" onClick={() => setSettings(defaultSession)}>Reset defaults</button>
        </header>
        <div className="session-fields">
          <label className="field">
            <span>Players at the table, including you</span>
            <span className="select-wrap">
              <select value={players} onChange={event => setSettings({
                ...settings, players: event.target.value, customPace: null,
              })}>
                {paceByPlayers.map((pace, index) => (
                  <option key={pace} value={index + 1}>
                    {index === 0 ? '1 player (heads-up)' : `${index + 1} players`}
                  </option>
                ))}
              </select>
            </span>
          </label>
          <label className="field">
            <span>Hands per hour</span>
            <input type="number" min="1" step="1" inputMode="numeric" value={handsPerHour}
              onChange={event => update('customPace', event.target.value)} aria-describedby="seat-default" />
          </label>
          <div className="pace-default" id="seat-default">
            <span>{defaultPace} hands/hr for this seat count</span>
            {customPace !== null && (
              <button type="button" className="text-button" onClick={() => update('customPace', null)}>Use default</button>
            )}
          </div>
          <label className="field">
            <span>Betting unit ($)</span>
            <input type="number" min="0.01" step="0.01" inputMode="decimal" value={unit}
              onChange={event => update('unit', event.target.value)} />
          </label>
          <label className="field">
            <span>Starting bankroll ($)</span>
            <input type="number" min="0" step="0.01" inputMode="decimal" value={bankroll}
              onChange={event => update('bankroll', event.target.value)} />
          </label>
          <label className="field">
            <span>Session length (hours)</span>
            <input type="number" min="0.01" step="any" inputMode="decimal" value={hours}
              onChange={event => update('hours', event.target.value)} />
          </label>
        </div>
      </section>

      <section className="panel" aria-labelledby="session-outlook">
        <header className="panel-heading chart-heading">
          <div>
            <h2 id="session-outlook">Session outlook</h2>
            <p>{players} {players === '1' ? 'player' : 'players'}{validPace && ` · ${integer.format(rate)} hands/hr`}</p>
          </div>
          <HouseEdge statistics={statistics} />
        </header>
        {!inputsValid && <p className="session-status" role="status">Enter a positive bet and a whole number of hands per hour. Bankroll can be zero.</p>}
        {inputsValid && !statistics && <p className="session-status" role="status">Calculating projections…</p>}
        {inputsValid && !validHours && <p className="session-status" role="status">Enter a positive session length.</p>}
        <table className="session-table" aria-label="Selected session figures">
          <tbody>
            <tr className="session-table-group"><th scope="rowgroup" colSpan="3">Hourly results</th></tr>
            {hourlyRows.map(([label, value]) => (
              <tr key={label}><th scope="row">{label}</th><td colSpan="2">{value}</td></tr>
            ))}
          </tbody>
          <tbody>
            <tr className="session-table-group">
              <th scope="rowgroup" colSpan="3">
                {validHours ? `After ${duration.format(sessionHours)} ${sessionHours === 1 ? 'hour' : 'hours'}` : 'Session outcomes'}
              </th>
            </tr>
            {outcomeRows.map(([label, value]) => (
              <tr key={label}><th scope="row">{label}</th><td colSpan="2">{value}</td></tr>
            ))}
          </tbody>
          <tbody>
            <tr className="session-table-group percentile-heading">
              <th scope="col">Percentile</th>
              <th scope="col">{validHours ? `Bankroll after ${duration.format(sessionHours)} hr` : 'Ending bankroll'}</th>
              <th scope="col">Time to go bust</th>
            </tr>
            {percentiles.map((percentile, index) => (
              <tr key={percentile} className={percentile === 0.5 ? 'session-median' : undefined}>
                <th scope="row">{percent.format(percentile)}</th>
                <td><BankrollResult projection={projection} percentile={percentile} index={index}
                  wager={wager} startingBankroll={startingBankroll} /></td>
                <td>{ready ? formatTime(ruinHandsAtPercentile(startingUnits, statistics.mean, statistics.variance, percentile) / rate, percentile) : '—'}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <p className="session-note">The 50th percentile shows the median ending bankroll and the time by which half of modeled sessions go bust. The model assumes independent rounds and stops at a zero bankroll.</p>
      </section>
    </div>
  )
}
