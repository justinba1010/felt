const ranks = Array.from({ length: 10 }, (_, index) => index + 1)
const positions = ranks.map(value => 32 ** ((value + 8) % 10))
const dealerTerms = new Map()

export function addCard({ total, soft }, value) {
  total += value
  if (value === 1 && !soft && total <= 11) {
    total += 10
    soft = true
  }
  if (soft && total > 21) {
    total -= 10
    soft = false
  }
  return { total, soft }
}

export function valueOf(rank) {
  if (rank === 'A') return 1
  if (['J', 'Q', 'K'].includes(rank)) return 10
  return Number(rank)
}

function blockedHole(upcard) {
  if (upcard === 1) return 10
  if (upcard === 10) return 1
  return 0
}

// Group all legal dealer paths by the multiset of ranks they consume. Each
// ordering of a multiset has the same probability in a shuffled finite shoe.
function compileDealer(upcard, soft17) {
  const key = upcard * 2 + Number(soft17)
  if (dealerTerms.has(key)) return dealerTerms.get(key)

  const start = addCard({ total: 0, soft: false }, upcard)
  let pending = new Map([[0, { ...start, ways: 1 }]])
  const terms = []
  for (let length = 1; pending.size; length++) {
    const next = new Map()
    const terminal = new Map()
    for (const [used, state] of pending) {
      for (const value of ranks) {
        if (length === 1 && value === blockedHole(upcard)) continue
        const hand = addCard(state, value)
        const code = used + positions[value - 1]
        const stillDrawing = hand.total < 17 || (hand.total === 17 && hand.soft && soft17)
        const destination = stillDrawing ? next : terminal
        const prior = destination.get(code)
        if (prior) prior.ways += state.ways
        else destination.set(code, { ...hand, ways: state.ways })
      }
    }
    for (const [code, { total, ways }] of terminal) {
      const factors = positions.flatMap((position, index) => {
        const count = Math.floor(code / position) % 32
        return count ? [index * 16 + count] : []
      })
      terms.push({ factors, length, ways, outcome: total > 21 ? 0 : total - 16 })
    }
    pending = next
  }
  dealerTerms.set(key, terms)
  return terms
}

export function createShoe(upcard, rules) {
  const terms = compileDealer(upcard, rules.soft17 === 'hit')
  const blocked = blockedHole(upcard)
  const cache = new Map()
  const decks = Number(rules.decks)

  function deal(cards) {
    const counts = ranks.map(value => decks * (value === 10 ? 16 : 4))
    counts[upcard - 1]--
    for (const value of cards) counts[value - 1]--
    const remaining = decks * 52 - cards.length - 1
    // The encoding puts aces in the highest digit. A live player hand cannot
    // consume 32 cards of any other rank.
    const code = cards.reduce((key, value) => key + positions[value - 1], 0)

    function dealer(size, key) {
      if (cache.has(key)) return cache.get(key)
      const eligible = size - (blocked ? counts[blocked - 1] : 0)
      const factors = new Float64Array(160)
      for (let index = 0; index < 10; index++) {
        factors[index * 16] = 1
        for (let count = 1; count < 16; count++) {
          factors[index * 16 + count] = factors[index * 16 + count - 1] * Math.max(0, counts[index] - count + 1)
        }
      }
      const inverse = [size / eligible]
      for (let length = 1; length <= terms.at(-1).length; length++) {
        inverse.push(inverse[length - 1] / (size - length + 1))
      }
      const finishes = [0, 0, 0, 0, 0, 0]
      for (const term of terms) {
        let probability = term.ways * inverse[term.length]
        for (const factor of term.factors) probability *= factors[factor]
        finishes[term.outcome] += probability
      }
      cache.set(key, finishes)
      return finishes
    }

    function playerWeight(index, size, eligible) {
      // The hidden hole card is uniformly distributed among eligible ranks.
      const available = eligible - Number(index + 1 !== blocked)
      return counts[index] * available / (eligible * (size - 1))
    }

    function visitDraws(size, key, visit) {
      const eligible = size - (blocked ? counts[blocked - 1] : 0)
      for (let index = 0; index < counts.length; index++) {
        const weight = playerWeight(index, size, eligible)
        if (weight <= 0) continue
        counts[index]--
        visit(index + 1, weight, size - 1, key + positions[index])
        counts[index]++
      }
    }

    const dealerBlackjack = blocked ? counts[blocked - 1] / remaining : 0
    const splitDraws = ranks.map((value, index) => ({
      value,
      weight: playerWeight(index, remaining, remaining * (1 - dealerBlackjack)),
    }))

    return { remaining, code, dealer, dealerBlackjack, splitDraws, visitDraws }
  }

  return { deal }
}
