import React, { useEffect, useMemo, useState } from 'react'
import { ActivityIndicator, Image, KeyboardAvoidingView, Linking, Platform, ScrollView, StatusBar, Text, View } from 'react-native'
import AsyncStorage from '@react-native-async-storage/async-storage'
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context'
import { createStrategy, defaultRules, dealerRanks, tableMomentsForUpcard } from '../src/strategy'
import { fallbackPresets, presetGroups, ruleFields, rulePresets } from '../src/rules'
import { defaultSession, paceByPlayers } from '../src/session'
import { Button, Panel, Sheet } from './components'
import { Hand, Strategy, Session } from './screens'
import { colors, styles } from './ui'

const preferencesKey = 'felt-mobile-preferences'
const tabs = ['Hand', 'Strategy', 'Session']
const chartTypes = ['hard', 'soft', 'pairs']

function restorePreferences(saved) {
  const rules = { ...defaultRules }
  for (const { key, options } of ruleFields) {
    const value = saved?.rules?.[key]
    if (options.some(([option]) => option === value)) rules[key] = value
  }
  const session = { ...defaultSession }
  if (paceByPlayers.some((_, index) => String(index + 1) === saved?.session?.players)) {
    session.players = saved.session.players
  }
  for (const field of ['customPace', 'unit', 'bankroll', 'hours']) {
    if (typeof saved?.session?.[field] === 'string') session[field] = saved.session[field]
  }
  return {
    rules,
    preset: rulePresets.get(saved?.preset)?.label,
    session,
    tab: tabs.includes(saved?.tab) ? saved.tab : 'Hand',
    chartType: chartTypes.includes(saved?.chartType) ? saved.chartType : 'hard',
    evMode: saved?.evMode === 'dollars' ? 'dollars' : 'units',
  }
}

function useTableStatistics(analyze, decks, active) {
  const [result, setResult] = useState(null)
  useEffect(() => {
    if (!active || result?.analyze === analyze) return
    let index = 0
    let mean = 0
    let secondMoment = 0
    let timer = setTimeout(calculateNext, 0)
    function calculateNext() {
      const moments = tableMomentsForUpcard(analyze, decks, dealerRanks[index++])
      mean += moments.mean
      secondMoment += moments.secondMoment
      if (index === dealerRanks.length) {
        setResult({ analyze, mean, variance: Math.max(0, secondMoment - mean ** 2) })
      } else {
        timer = setTimeout(calculateNext, 0)
      }
    }
    return () => clearTimeout(timer)
  }, [active, analyze, decks, result])
  return result?.analyze === analyze ? result : null
}

function RuleEditor({ rules, preset, applyPreset, changeRule, close }) {
  const [pickingPreset, setPickingPreset] = useState(false)
  const selected = rulePresets.get(preset) ?? fallbackPresets.find(item =>
    ruleFields.every(({ key }) => item.rules[key] === rules[key]))
  return pickingPreset ? (
    <Sheet title="Rules presets" close={() => setPickingPreset(false)}>
      {presetGroups.map(([group, presets]) => (
        <Panel key={group} title={group}>
          {presets.map(item => (
            <Button key={item.label} label={item.label} selected={selected === item}
              onPress={() => { applyPreset(item); setPickingPreset(false) }} />
          ))}
        </Panel>
      ))}
    </Sheet>
  ) : (
    <Sheet title="Table rules" close={close}>
      <Panel title="Rules preset">
        <Button label={selected?.label ?? 'Custom'} onPress={() => setPickingPreset(true)} />
        <Text style={styles.muted}>Casino and cruise presets describe individual reported tables.</Text>
      </Panel>
      {ruleFields.map(({ key, label, options }) => (
        <Panel key={key} title={label}>
          <View style={styles.choices}>
            {options.map(([value, name]) => (
              <Button key={value} label={name} selected={rules[key] === value} onPress={() => changeRule(key, value)} />
            ))}
          </View>
        </Panel>
      ))}
    </Sheet>
  )
}

function Methodology({ close }) {
  return (
    <Sheet title="How Felt works" close={close}>
      <Text style={styles.text}>Felt is an offline blackjack calculator. Enter a hand to compare plays, explore the strategy chart or estimate how a session might unfold.</Text>
      <Panel title="Strategy">
        <Text style={styles.text}>Felt starts with a fresh shoe and removes the cards in the hand and the dealer upcard. The dealer checks for blackjack before play. Aces can be split once. Split estimates hold the remaining rank mix fixed across the split hands.</Text>
        <Text style={styles.text}>Expected value measures profit per unit of the original bet, including extra bets for doubles and splits. The strategy chart shows representative hands. The hand analyzer uses the exact ranks you enter.</Text>
      </Panel>
      <Panel title="Session estimates">
        <Text style={styles.text}>Session estimates use independent rounds and a continuous bankroll model. A session stops when its bankroll reaches zero.</Text>
      </Panel>
      <Panel title="Privacy">
        <Text style={styles.text}>The calculations and saved settings stay on your device.</Text>
        <Button label="Privacy policy"
          onPress={() => Linking.openURL('https://blackjack.jbaum.dev/privacy.html').catch(() => {})} />
      </Panel>
    </Sheet>
  )
}

function Felt() {
  const [settings, setSettings] = useState(() => restorePreferences(null))
  const [ready, setReady] = useState(false)
  const [cards, setCards] = useState(['9', '2'])
  const [dealer, setDealer] = useState('6')
  const [sheet, setSheet] = useState(null)
  const { rules, preset, tab, chartType, evMode, session } = settings
  const analyze = useMemo(() => createStrategy(rules), [rules])
  const statistics = useTableStatistics(analyze, rules.decks, ready && tab !== 'Hand' && !sheet)

  useEffect(() => {
    let mounted = true
    async function load() {
      try {
        const stored = await AsyncStorage.getItem(preferencesKey)
        if (mounted && stored) setSettings(restorePreferences(JSON.parse(stored)))
      } catch {
        // The app can run with default settings when storage is unavailable.
      } finally {
        if (mounted) setReady(true)
      }
    }
    load()
    return () => { mounted = false }
  }, [])

  useEffect(() => {
    if (ready) AsyncStorage.setItem(preferencesKey, JSON.stringify(settings)).catch(() => {})
  }, [ready, settings])

  function change(key, value) {
    setSettings(current => ({ ...current, [key]: value }))
  }

  function openMatchup(nextCards, upcard) {
    setCards(nextCards)
    setDealer(upcard)
    change('tab', 'Hand')
  }

  if (!ready) return <View style={[styles.screen, styles.center]}><ActivityIndicator color={colors.gold} /></View>

  return (
    <SafeAreaView style={styles.screen}>
      <StatusBar barStyle="light-content" />
      <KeyboardAvoidingView style={styles.shell} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <View style={[styles.header, styles.row]}>
          <View style={styles.wordmark}>
            <Image source={require('./assets/icon.png')} style={styles.logo} accessible={false} />
            <Text accessibilityRole="header" style={styles.brand}>Felt</Text>
          </View>
          <View style={styles.choices}>
            <Button label="Method" accessibilityLabel="How Felt works" onPress={() => setSheet('method')} />
            <Button label="Rules" accessibilityLabel="Table rules" onPress={() => setSheet('rules')} />
          </View>
        </View>
        <ScrollView key={tab} keyboardShouldPersistTaps="handled" contentContainerStyle={styles.content}>
          {tab === 'Hand' && (
            <Hand cards={cards} setCards={setCards} dealer={dealer} setDealer={setDealer}
              analyze={analyze} evMode={evMode} changeEvMode={value => change('evMode', value)}
              unit={session.unit} changeUnit={value => change('session', { ...session, unit: value })} />
          )}
          {tab === 'Strategy' && (
            <Strategy analyze={analyze} statistics={statistics} category={chartType}
              changeCategory={value => change('chartType', value)} openMatchup={openMatchup} />
          )}
          {tab === 'Session' && (
            <Session settings={session} statistics={statistics} changeSettings={value => change('session', value)} />
          )}
        </ScrollView>
        <View accessibilityRole="tablist" style={styles.bar}>
          {tabs.map(label => (
            <Button key={label} role="tab" label={label} style={styles.tab}
              selected={tab === label} onPress={() => change('tab', label)} />
          ))}
        </View>
      </KeyboardAvoidingView>
      {sheet === 'rules' && (
        <RuleEditor rules={rules} preset={preset} close={() => setSheet(null)}
          applyPreset={item => setSettings(current => ({ ...current, rules: item.rules, preset: item.label }))}
          changeRule={(key, value) => setSettings(current => ({
            ...current, preset: undefined, rules: { ...current.rules, [key]: value },
          }))} />
      )}
      {sheet === 'method' && <Methodology close={() => setSheet(null)} />}
    </SafeAreaView>
  )
}

export default function App() {
  return <SafeAreaProvider><Felt /></SafeAreaProvider>
}
