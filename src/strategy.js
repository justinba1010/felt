import { addCard, createShoe, valueOf } from './shoe.js'
export const dealerRanks = ['2', '3', '4', '5', '6', '7', '8', '9', '10', 'A']
export const cardRanks = ['A', ...dealerRanks.slice(0, -1), 'J', 'Q', 'K']

export const defaultRules = {
  decks: '8',
  soft17: 'stand',
  double: 'any',
  doubleAfterSplit: 'yes',
  hitSplitAces: 'no',
  surrender: 'no',
  splitHands: '4',
  payout: '1.5',
}

export const actions = {
  stand: { name: 'Stand', code: 'S', instruction: 'Keep your current total and let the dealer play.' },
  hit: { name: 'Hit', code: 'H', instruction: 'Take another card, then reassess your hand.' },
  double: { name: 'Double', code: 'D', instruction: 'Double your stake and take exactly one more card.' },
  split: { name: 'Split', code: 'P', instruction: 'Play the two cards as separate hands with equal stakes.' },
  surrender: { name: 'Surrender', code: 'R', instruction: 'End the hand and forfeit half your original stake.' },
  blackjack: { name: 'Blackjack', code: 'BJ', instruction: 'A two-card 21 wins the blackjack payout unless the dealer also has blackjack.' },
  bust: { name: 'Bust', code: '—', instruction: 'Your total exceeds 21, so the original stake is lost.' },
}

const dealerFinishes = ['bust', 17, 18, 19, 20, 21]

export function handTotal(cards) {
  return cards.reduce((hand, rank) => addCard(hand, valueOf(rank)), { total: 0, soft: false })
}

function accumulate(destination, source, weight) {
  for (const [outcome, probability] of source) {
    destination.set(outcome, (destination.get(outcome) ?? 0) + weight * probability)
  }
}

function emptyDistribution() {
  return dealerFinishes.map(() => new Map())
}

function addDistribution(destination, source, weight) {
  destination.forEach((lane, index) => accumulate(lane, source[index], weight))
}

function joinHands(first, second) {
  return first.map((lane, index) => {
    const joined = new Map()
    for (const [profit, probability] of lane) {
      for (const [otherProfit, otherProbability] of second[index]) {
        const sum = profit + otherProfit
        joined.set(sum, (joined.get(sum) ?? 0) + probability * otherProbability)
      }
    }
    return joined
  })
}

function rankOptions(options) {
  return options.sort((a, b) => b.ev - a.ev)
}

function splitOption(pair, dealer, draws, rules) {
  const standCache = new Map()
  const hitCache = new Map()

  function expectedValue(distribution) {
    return distribution.reduce((total, lane, index) => {
      let laneEV = 0
      for (const [profit, probability] of lane) laneEV += profit * probability
      return total + laneEV * dealer[index]
    }, 0)
  }

  function option(action, distribution) {
    return { action, distribution, ev: expectedValue(distribution) }
  }

  function fixed(profit) {
    return dealerFinishes.map(() => new Map([[profit, 1]]))
  }

  function stand(total, stake = 1) {
    const key = total * 3 + stake
    if (!standCache.has(key)) {
      const distribution = dealerFinishes.map(finish => {
        let result = 0
        if (total > 21) result = -stake
        else if (finish === 'bust' || total > finish) result = stake
        else if (total < finish) result = -stake
        return new Map([[result, 1]])
      })
      standCache.set(key, option('stand', distribution))
    }
    return standCache.get(key)
  }

  function hit(hand) {
    const key = hand.total * 2 + Number(hand.soft)
    if (!hitCache.has(key)) {
      const result = emptyDistribution()
      for (const { value, weight } of draws) {
        const next = addCard(hand, value)
        const standing = stand(next.total)
        const best = next.total >= 21 ? standing : rankOptions([standing, hit(next)])[0]
        addDistribution(result, best.distribution, weight)
      }
      hitCache.set(key, option('hit', result))
    }
    return hitCache.get(key)
  }

  function double(hand) {
    const result = emptyDistribution()
    for (const { value, weight } of draws) {
      addDistribution(result, stand(addCard(hand, value).total, 2).distribution, weight)
    }
    return option('double', result)
  }

  const seed = addCard({ total: 0, soft: false }, pair)
  const hands = new Map()
  const queues = new Map()

  function playDraw(value) {
    if (!hands.has(value)) {
      const hand = addCard(seed, value)
      const standing = stand(hand.total)
      const options = [standing]
      if (hand.total < 21 && (pair !== 1 || rules.hitSplitAces === 'yes')) {
        options.push(hit(hand))
        if (pair !== 1 && rules.doubleAfterSplit === 'yes' && canDouble(hand, rules)) options.push(double(hand))
      }
      hands.set(value, rankOptions(options)[0])
    }
    return hands.get(value)
  }

  function playQueue(pending, extraSplits) {
    if (pending === 0) return option('split', fixed(0))
    const key = pending * 3 + extraSplits
    if (!queues.has(key)) {
      const result = emptyDistribution()
      const remaining = playQueue(pending - 1, extraSplits)
      for (const { value, weight } of draws) {
        const hand = playDraw(value)
        let round = joinHands(hand.distribution, remaining.distribution)
        if (value === pair && extraSplits > 0) {
          const resplit = playQueue(pending + 1, extraSplits - 1)
          if (resplit.ev > hand.ev + remaining.ev) round = resplit.distribution
        }
        addDistribution(result, round, weight)
      }
      queues.set(key, option('split', result))
    }
    return queues.get(key)
  }

  const result = playQueue(2, pair === 1 ? 0 : Number(rules.splitHands) - 2)
  const output = outcome('split')
  result.distribution.forEach((lane, index) => {
    for (const [profit, probability] of lane) addOutcome(output, profit, dealer[index] * probability)
  })
  return output
}

function outcome(action) {
  return { action, ev: 0, secondMoment: 0, win: 0, push: 0, loss: 0 }
}

function addOutcome(result, profit, probability = 1) {
  result.ev += profit * probability
  result.secondMoment += profit ** 2 * probability
  result[profit > 0 ? 'win' : profit < 0 ? 'loss' : 'push'] += probability
  return result
}

function combine(result, source, weight) {
  for (const field of ['ev', 'secondMoment', 'win', 'push', 'loss']) result[field] += weight * source[field]
}

function canDouble({ total, soft }, rules) {
  if (rules.double === 'any') return true
  const minimum = rules.double === '9' ? 9 : 10
  return !soft && total >= minimum && total <= 11
}

function createMatchup(upcard, rules) {
  const shoe = createShoe(valueOf(upcard), rules)

  return function analyze(cards, allowPair = true) {
    const hand = handTotal(cards)
    const values = cards.map(valueOf)
    const deal = shoe.deal(values)
    const { remaining, code, dealer, visitDraws, splitDraws } = deal
    const opening = cards.length === 2
    const dealerBlackjack = opening ? deal.dealerBlackjack : 0
    const initialDealer = dealer(remaining, code)
    const hits = new Map()
    const stands = new Map()

    function stand(total, size, key, stake = 1) {
      const result = outcome('stand')
      if (total > 21) return addOutcome(result, -stake)

      if (stake === 1 && stands.has(key)) return stands.get(key)
      const finishes = dealer(size, key)
      finishes.forEach((probability, index) => {
        const dealerTotal = index ? index + 16 : 0
        addOutcome(result, Math.sign(total - dealerTotal) * stake, probability)
      })
      if (stake === 1) stands.set(key, result)
      return result
    }

    function draw(action, current, size, key) {
      const doubling = action === 'double'
      if (!doubling && hits.has(key)) return hits.get(key)
      const result = outcome(action)
      visitDraws(size, key, (rank, weight, nextSize, nextKey) => {
        const next = addCard(current, rank)
        const standing = stand(next.total, nextSize, nextKey, doubling ? 2 : 1)
        const best = doubling || next.total >= 21 ? standing : rankOptions([standing, draw('hit', next, nextSize, nextKey)])[0]
        combine(result, best, weight)
      })
      if (!doubling) hits.set(key, result)
      return result
    }

    const options = []
    if (hand.total === 21 && opening) options.push(addOutcome(outcome('blackjack'), Number(rules.payout)))
    else {
      options.push(stand(hand.total, remaining, code))
      if (hand.total < 21) {
        options.push(draw('hit', hand, remaining, code))
        if (opening && canDouble(hand, rules)) options.push(draw('double', hand, remaining, code))
        if (opening && rules.surrender === 'yes') options.push(addOutcome(outcome('surrender'), -0.5))
        if (opening && allowPair && values[0] === values[1]) {
          options.push(splitOption(values[0], initialDealer, splitDraws, rules))
        }
      }
    }
    return {
      ...hand,
      dealerBust: initialDealer[0] * (1 - dealerBlackjack),
      dealerBlackjack,
      options: rankOptions(options).map(option => {
        if (!dealerBlackjack) return option
        const result = outcome(option.action)
        combine(result, option, 1 - dealerBlackjack)
        return addOutcome(result, option.action === 'blackjack' ? 0 : -1, dealerBlackjack)
      }),
    }
  }
}

export function createStrategy(rules) {
  const matchups = new Map()
  return (cards, upcard, allowPair) => {
    if (cards.length < 2 || !upcard) return null
    // Face cards share a value in the solver, but each displayed rank has
    // only four copies per deck.
    const limit = Number(rules.decks) * 4
    if (cards.length + 1 > limit) {
      const ranks = [upcard, ...cards]
      if (cardRanks.some(rank => ranks.filter(card => card === rank).length > limit) || ranks.length >= limit * 13) {
        return { unavailable: true }
      }
    }
    const hand = handTotal(cards)
    if (hand.total > 21) return { ...hand, options: [addOutcome(outcome('bust'), -1)] }
    const dealer = valueOf(upcard)
    if (!matchups.has(dealer)) matchups.set(dealer, createMatchup(upcard, rules))
    return matchups.get(dealer)(cards, allowPair)
  }
}

export function tableMomentsForUpcard(analyze, deckCount, upcard) {
  const size = Number(deckCount) * 52
  const counts = dealerRanks.map(rank => Number(deckCount) * (rank === '10' ? 16 : 4))
  const dealerIndex = dealerRanks.indexOf(upcard)
  const upcardProbability = counts[dealerIndex] / size
  counts[dealerIndex]--
  let mean = 0
  let secondMoment = 0

  for (const [first, firstRank] of dealerRanks.entries()) {
    const firstProbability = counts[first] / (size - 1)
    for (let second = first; second < dealerRanks.length; second++) {
      const secondProbability = (counts[second] - Number(first === second)) / (size - 2)
      const combinations = first === second ? 1 : 2
      const { options } = analyze([firstRank, dealerRanks[second]], upcard)
      const probability = upcardProbability * firstProbability * secondProbability * combinations
      mean += probability * options[0].ev
      secondMoment += probability * options[0].secondMoment
    }
  }
  return { mean, secondMoment }
}

export const chartRows = {
  hard: [
    ...[20, 19, 18, 17, 16, 15, 14, 13, 12, 11, 10, 9, 8, 7, 6].map(total => {
      const high = Math.min(total - 2, 10)
      return { label: String(total), cards: [String(high), String(total - high)] }
    }),
    { label: '5', cards: ['2', '3'] },
  ],
  soft: [9, 8, 7, 6, 5, 4, 3, 2].map(rank => ({
    label: String(rank + 11),
    cards: ['A', String(rank)],
  })),
  pairs: ['A', '10', '9', '8', '7', '6', '5', '4', '3', '2'].map(rank => ({
    label: `${rank},${rank}`,
    cards: [rank, rank],
  })),
}
