import React, { useMemo, useState } from 'react'
import { Pressable, ScrollView, Text, View } from 'react-native'
import { actions, cardRanks, chartRows, dealerRanks, handTotal } from '../src/strategy'
import { defaultSession, paceByPlayers, ruinHandsAtPercentile, sessionOutcomes } from '../src/session'
import { Button, NumberField, Panel, Sheet, Stat } from './components'
import { colors, styles } from './ui'

const money = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' })
const percent = new Intl.NumberFormat('en-US', { style: 'percent', maximumFractionDigits: 1 })
const number = new Intl.NumberFormat('en-US', { maximumFractionDigits: 2 })
const percentiles = [0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9, 0.99]
const handTypes = [['hard', 'Hard totals'], ['soft', 'Soft totals'], ['pairs', 'Pairs']]
const actionColors = { hit: '#284934', stand: '#672d34', double: '#31466d', split: '#514272', surrender: '#654b2d' }
const suits = ['♦', '♠', '♥', '♣']

function Card({ rank, suit, onPress, label }) {
  return (
    <Button style={[styles.card, !rank && styles.cardPlaceholder]} accessibilityLabel={label} onPress={onPress}>
      <Text style={[styles.cardText, { color: !rank ? colors.ink : '♦♥'.includes(suit) ? '#9c303a' : '#17271e' }]}>
        {rank ? rank + suit : '+'}
      </Text>
    </Button>
  )
}

export function Hand({ cards, setCards, dealer, setDealer, analyze, evMode, changeEvMode, unit, changeUnit }) {
  const [target, setTarget] = useState(null)
  const actualCards = useMemo(() => cards.filter(Boolean), [cards])
  const result = useMemo(() => analyze(actualCards, dealer), [analyze, actualCards, dealer])
  const total = handTotal(actualCards)
  const selectedRank = target === 'dealer' ? dealer : cards[target]
  const bet = Number(unit)
  const validBet = bet >= 0.01 && Number.isFinite(bet ** 2)

  function pick(rank) {
    if (target === 'dealer') setDealer(rank)
    else setCards(cards.map((card, index) => index === target ? rank : card).concat(target === cards.length ? [rank] : []))
    setTarget(null)
  }

  function remove() {
    if (target === 'dealer' || cards.length === 2) pick(null)
    else {
      setCards(cards.filter((_, index) => index !== target))
      setTarget(null)
    }
  }

  function formatEv(ev) {
    const sign = ev > 0 ? '+' : ''
    if (evMode === 'units') return sign + ev.toFixed(3) + ' u'
    return validBet ? sign + money.format(ev * bet) : '—'
  }

  return (
    <>
      <Panel title="Hand analyzer">
        <View style={styles.row}>
          <Text style={styles.label}>Your hand{actualCards.length > 0 && ` · ${total.soft ? 'Soft ' : ''}${total.total}`}</Text>
          <Button label="Clear" onPress={() => { setCards([null, null]); setDealer(null) }} />
        </View>
        <View style={styles.choices}>
          {cards.map((rank, index) => (
            <Card key={index} rank={rank} suit={suits[index % suits.length]} onPress={() => setTarget(index)}
              label={`Player card ${index + 1}, ${rank ?? 'empty'}`} />
          ))}
          {cards.every(Boolean) && <Card label="Add player card" onPress={() => setTarget(cards.length)} />}
        </View>
        <View style={styles.row}>
          <Text style={styles.label}>Dealer upcard</Text>
          <Card rank={dealer} suit="♣" label={`Dealer upcard, ${dealer ?? 'empty'}`} onPress={() => setTarget('dealer')} />
        </View>
      </Panel>
      <Panel title="Expected value">
        <View style={styles.choices}>
          <Button label="Units" selected={evMode === 'units'} onPress={() => changeEvMode('units')} />
          <Button label="Dollars" selected={evMode === 'dollars'} onPress={() => changeEvMode('dollars')} />
        </View>
        {evMode === 'dollars' && <NumberField label="Betting unit ($)" value={unit} change={changeUnit} />}
        {!result && <Text style={styles.muted}>Choose at least two player cards and one dealer upcard.</Text>}
        {result?.unavailable && <Text style={styles.muted}>These cards cannot all be dealt from the selected shoe.</Text>}
        {result?.options && (
          <>
            <View style={styles.divider}>
              <Stat label={actions[result.options[0].action].name} value={formatEv(result.options[0].ev)} />
              <Text style={styles.muted}>{actions[result.options[0].action].instruction}</Text>
            </View>
            {result.options.slice(1).map(option => (
              <Stat key={option.action} label={actions[option.action].name} value={formatEv(option.ev)} />
            ))}
            {result.dealerBust !== undefined && <Stat label="Dealer bust" value={percent.format(result.dealerBust)} />}
            {result.dealerBlackjack > 0 && <Stat label="Dealer blackjack" value={percent.format(result.dealerBlackjack)} />}
          </>
        )}
      </Panel>
      {target !== null && (
        <Sheet title={target === 'dealer' ? 'Dealer upcard' : `Player card ${target + 1}`} close={() => setTarget(null)}>
          <View style={styles.choices}>
            {cardRanks.map(rank => <Button key={rank} label={rank} selected={rank === selectedRank} onPress={() => pick(rank)} />)}
          </View>
          {selectedRank && <Button label="Remove card" onPress={remove} />}
        </Sheet>
      )}
    </>
  )
}

function Edge({ statistics }) {
  const value = statistics ? percent.format(Math.abs(statistics.mean)) : 'Calculating…'
  return <Stat label={statistics?.mean > 0 ? 'Player edge' : 'House edge'} value={value} />
}

export function Strategy({ analyze, statistics, category, changeCategory, openMatchup }) {
  const grid = useMemo(() => chartRows[category].map(row => (
    dealerRanks.map(upcard => {
      const { options } = analyze(row.cards, upcard, category === 'pairs')
      const best = options[0]
      const fallback = options.find(option => option.action === 'stand' || option.action === 'hit')
      return {
        action: best.action,
        code: best.action === 'double' ? 'D' + actions[fallback.action].code : actions[best.action].code,
      }
    })
  )), [analyze, category])

  return (
    <Panel title="Basic strategy chart">
      <Edge statistics={statistics} />
      <View style={styles.choices}>
        {handTypes.map(([key, label]) => (
          <Button key={key} label={label} selected={key === category} onPress={() => changeCategory(key)} />
        ))}
      </View>
      <Text style={styles.muted}>Scroll across dealer upcards. Tap a cell to open the matchup.</Text>
      <ScrollView horizontal>
        <View>
          <View style={styles.chartRow}>
            <View style={[styles.chartCell, styles.chartLabel]}><Text style={styles.chartText}>Hand</Text></View>
            {dealerRanks.map(rank => (
              <View key={rank} style={styles.chartCell}><Text style={styles.chartText}>{rank}</Text></View>
            ))}
          </View>
          {chartRows[category].map((row, index) => (
            <View key={row.label} style={styles.chartRow}>
              <View style={[styles.chartCell, styles.chartLabel]}><Text style={styles.chartText}>{row.label}</Text></View>
              {grid[index].map(({ action, code }, column) => (
                <Pressable key={dealerRanks[column]} accessibilityRole="button"
                  accessibilityLabel={`${row.label} versus ${dealerRanks[column]}, ${actions[action].name}`}
                  onPress={() => openMatchup(row.cards, dealerRanks[column])}
                  style={({ pressed }) => [styles.chartCell, { backgroundColor: actionColors[action] ?? colors.raised }, pressed && styles.pressed]}>
                  <Text style={styles.chartText}>{code}</Text>
                </Pressable>
              ))}
            </View>
          ))}
        </View>
      </ScrollView>
      <Text style={styles.muted}>H Hit · S Stand · DH Double or hit · DS Double or stand · P Split · R Surrender</Text>
    </Panel>
  )
}

function formatDuration(hours) {
  if (!Number.isFinite(hours)) return 'Not reached'
  if (hours === 0) return '0 min'
  if (hours < 1) return `${Math.max(1, Math.round(hours * 60))} min`
  return `${number.format(hours)} hr`
}

export function Session({ settings, statistics, changeSettings }) {
  const { players, customPace, unit, bankroll, hours } = settings
  const pace = customPace ?? String(paceByPlayers[Number(players) - 1])
  const rate = Number(pace)
  const wager = Number(unit)
  const funds = Number(bankroll)
  const startingUnits = funds / wager
  const hands = Number(hours) * rate
  const inputsValid = Number.isSafeInteger(rate) && rate > 0 && wager >= 0.01 && Number.isFinite(wager ** 2) &&
    bankroll !== '' && startingUnits >= 0 && Number.isFinite(startingUnits) && hands > 0 && Number.isFinite(hands)
  const ready = statistics && inputsValid
  const hourlyVariance = ready ? statistics.variance * rate * wager ** 2 : null
  const projection = useMemo(() => ready
    ? sessionOutcomes(hands, startingUnits, statistics.mean, statistics.variance, percentiles)
    : null, [ready, hands, startingUnits, statistics])

  function change(field, value) {
    changeSettings({ ...settings, [field]: value })
  }

  return (
    <>
      <Panel title="Session settings">
        <Text style={styles.label}>Players at the table</Text>
        <View style={styles.choices}>
          {paceByPlayers.map((_, index) => {
            const count = String(index + 1)
            return <Button key={count} label={count} accessibilityLabel={`${count} players`} selected={players === count}
              onPress={() => changeSettings({ ...settings, players: count, customPace: null })} />
          })}
        </View>
        <NumberField label="Hands per hour" value={pace} change={value => change('customPace', value)} whole />
        <NumberField label="Betting unit ($)" value={unit} change={value => change('unit', value)} />
        <NumberField label="Starting bankroll ($)" value={bankroll} change={value => change('bankroll', value)} />
        <NumberField label="Session length (hours)" value={hours} change={value => change('hours', value)} />
        <Button label="Reset defaults" onPress={() => changeSettings(defaultSession)} />
      </Panel>
      <Panel title="Session outlook">
        <Edge statistics={statistics} />
        {!inputsValid && <Text style={styles.muted}>Enter a positive bet and session length, a whole number of hands per hour, and a bankroll of zero or more.</Text>}
        {projection && (
          <>
            <Stat label={statistics.mean > 0 ? 'Expected gain per hour' : 'Expected loss per hour'}
              value={money.format(Math.abs(statistics.mean) * rate * wager)} />
            <Stat label="Hourly variance ($²)" value={number.format(hourlyVariance)} />
            <Stat label="Hourly standard deviation" value={money.format(Math.sqrt(hourlyVariance))} />
            <Stat label="Chance of finishing ahead" value={percent.format(projection.ahead)} />
            <Stat label="Chance of going bust" value={percent.format(projection.bust)} />
            <Text style={[styles.label, styles.divider]}>Ending bankroll and time to bust</Text>
            {percentiles.map((value, index) => (
              <Stat key={value} label={percent.format(value)}
                value={`${value <= projection.bust ? 'Bust' : money.format(funds + projection.netResults[index] * wager)} · ${formatDuration(ruinHandsAtPercentile(startingUnits, statistics.mean, statistics.variance, value) / rate)}`} />
            ))}
          </>
        )}
      </Panel>
    </>
  )
}
