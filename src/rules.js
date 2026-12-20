import { defaultRules } from './strategy.js'

const ruleFields = [
  { key: 'decks', label: 'Decks', options: ['2', '4', '6', '8'].map(count => [count, count]) },
  { key: 'soft17', label: 'Dealer on soft 17', options: [['stand', 'Stand (S17)'], ['hit', 'Hit (H17)']] },
  { key: 'double', label: 'Double allowed on', options: [['any', 'Any two cards'], ['9', 'Hard 9–11'], ['10', 'Hard 10–11']] },
  { key: 'doubleAfterSplit', label: 'Double after split', options: [['yes', 'Allowed'], ['no', 'Disallowed']] },
  { key: 'hitSplitAces', label: 'Hit split aces', options: [['no', 'Disallowed'], ['yes', 'Allowed']] },
  { key: 'surrender', label: 'Late surrender', options: [['no', 'Disallowed'], ['yes', 'Allowed']] },
  { key: 'splitHands', label: 'Max split hands', options: [['4', '4 hands'], ['3', '3 hands'], ['2', '2 hands']] },
  { key: 'payout', label: 'Blackjack payout', options: [['1.5', '3:2'], ['1.2', '6:5'], ['2', '2:1']] },
]

const norwegianCruiseRules = {
  ...defaultRules,
  decks: '8',
  soft17: 'hit',
  hitSplitAces: 'no',
  surrender: 'no',
  splitHands: '4',
}

const generalPresets = [
  { label: '8 decks · S17 (default)', rules: defaultRules },
  { label: '2 decks · S17', rules: { ...defaultRules, decks: '2' } },
  { label: '2 decks · H17', rules: { ...defaultRules, decks: '2', soft17: 'hit' } },
  {
    label: '2 decks · H17 · No double after split',
    rules: { ...defaultRules, decks: '2', soft17: 'hit', doubleAfterSplit: 'no' },
  },
  { label: '4 decks · S17', rules: { ...defaultRules, decks: '4' } },
  { label: '6 decks · S17', rules: { ...defaultRules, decks: '6' } },
  {
    label: '6 decks · S17 · Late surrender',
    rules: { ...defaultRules, decks: '6', surrender: 'yes' },
  },
  { label: '6 decks · H17', rules: { ...defaultRules, decks: '6', soft17: 'hit' } },
  {
    label: '6 decks · H17 · 6:5',
    rules: { ...defaultRules, decks: '6', soft17: 'hit', payout: '1.2' },
  },
]

// Table variants from https://wizardofvegas.com/guides/blackjack-survey/
const casinoPresets = [
  { label: 'Bellagio · Double deck S17', rules: { ...defaultRules, decks: '2' } },
  {
    label: 'Caesars Palace · 6-deck H17',
    rules: { ...defaultRules, decks: '6', soft17: 'hit', surrender: 'yes' },
  },
  { label: 'Circa · 6-deck S17', rules: { ...defaultRules, decks: '6' } },
  { label: 'MGM Grand · Double deck S17', rules: { ...defaultRules, decks: '2' } },
  { label: 'The Venetian · Double deck H17', rules: { ...defaultRules, decks: '2', soft17: 'hit' } },
  { label: 'Wynn Las Vegas · Double deck H17', rules: { ...defaultRules, decks: '2', soft17: 'hit' } },
  // https://atlanticcityadvantage.com/casinos/hard-rock/
  { label: 'Hard Rock Atlantic City · 6-deck S17', rules: { ...defaultRules, decks: '6' } },
]

const norwegianPresets = [
  { label: 'Norwegian Cruise · High Stakes (3:2)', rules: { ...norwegianCruiseRules, payout: '1.5' } },
  { label: 'Norwegian Cruise · Low Stakes (6:5)', rules: { ...norwegianCruiseRules, payout: '1.2' } },
]

const cruisePresets = [
  // https://wizardofodds.com/newsletter/march-23-2023/
  { label: 'Carnival Radiance · 3:2', rules: { ...defaultRules, soft17: 'hit' } },
  { label: 'Carnival Radiance · 6:5', rules: { ...defaultRules, soft17: 'hit', payout: '1.2' } },
  ...norwegianPresets,
  // Allure of the Seas table report: https://www.reddit.com/r/blackjack/comments/rgawau/
  { label: 'Royal Caribbean Allure · 3:2', rules: { ...defaultRules, soft17: 'hit' } },
]

const otherPresets = [
  { label: 'Chad Black Jack (2:1)', rules: { ...norwegianCruiseRules, payout: '2' } },
]

const presetGroups = [
  ['General', generalPresets],
  ['Casinos', casinoPresets],
  ['Cruise ships', cruisePresets],
  ['Other', otherPresets],
]
const rulePresets = new Map(presetGroups.flatMap(([, presets]) => presets.map(item => [item.label, item])))
const fallbackPresets = [...generalPresets, ...norwegianPresets, ...otherPresets]

export { ruleFields, presetGroups, rulePresets, fallbackPresets }
