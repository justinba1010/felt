export const paceByPlayers = [209, 139, 105, 84, 70, 60, 52]

export const defaultSession = {
  players: '5',
  customPace: null,
  unit: '25',
  bankroll: '500',
  hours: '4',
}

const tailCoefficients = [1.00002368, 0.37409196, 0.09678418, -0.18628806, 0.27886807,
  -1.13520398, 1.48851587, -0.82215223, 0.17087277]

function logNormalCdf(z) {
  // Evaluate the complementary error function in log space so the
  // exponentially scaled tail in the first-passage formula stays finite.
  const x = Math.abs(z) / Math.SQRT2
  const t = 1 / (1 + x / 2)
  const polynomial = tailCoefficients.reduceRight((sum, coefficient) => coefficient + t * sum, 0)
  const logTail = Math.log(t / 2) - x * x - 1.26551223 + t * polynomial
  return z <= 0 ? logTail : Math.log1p(-Math.exp(logTail))
}

export function ruinProbability(time, startingUnits, mean, variance) {
  if (startingUnits <= 0) return 1
  if (time <= 0) return 0
  const spread = Math.sqrt(variance * time)
  const drift = mean * time
  const first = Math.exp(logNormalCdf((-startingUnits - drift) / spread))
  const second = Math.exp(-2 * mean * startingUnits / variance + logNormalCdf((-startingUnits + drift) / spread))
  return Math.min(1, first + second)
}

export function ruinHandsAtPercentile(startingUnits, mean, variance, percentile) {
  if (startingUnits < 1) return 0
  if (variance <= 0) return mean < 0 ? startingUnits / -mean : Infinity
  if (mean > 0 && -2 * mean * startingUnits / variance <= Math.log(percentile)) return Infinity

  let low = 0
  let high = 1
  while (Number.isFinite(high) && ruinProbability(high, startingUnits, mean, variance) < percentile) high *= 2
  if (!Number.isFinite(high)) return Infinity

  for (let iteration = 0; iteration < 55; iteration++) {
    const midpoint = low + (high - low) / 2
    if (ruinProbability(midpoint, startingUnits, mean, variance) < percentile) low = midpoint
    else high = midpoint
  }
  return high
}

export function sessionOutcomes(hands, startingUnits, mean, variance, percentiles) {
  if (startingUnits < 1) return { ahead: 0, bust: 1, netResults: percentiles.map(() => 0) }
  const drift = mean * hands
  if (variance <= 0) {
    const change = Math.max(-startingUnits, drift)
    return { ahead: Number(change > 0), bust: Number(change === -startingUnits), netResults: percentiles.map(() => change) }
  }

  const spread = Math.sqrt(variance * hands)
  const logReflectionWeight = -2 * mean * startingUnits / variance

  // Subtract reflected paths that hit zero before the end of the session.
  function probabilityAbove(finalBankroll) {
    const forward = logNormalCdf((startingUnits + drift - finalBankroll) / spread)
    if (forward === -Infinity) return 0
    const reflected = logReflectionWeight + logNormalCdf((-startingUnits + drift - finalBankroll) / spread)
    return Math.exp(forward) * -Math.expm1(Math.min(0, reflected - forward))
  }

  const bust = ruinProbability(hands, startingUnits, mean, variance)

  function changeAt(percentile) {
    if (bust >= percentile) return -startingUnits
    let low = 0
    let high = Math.max(startingUnits, startingUnits + drift) + 8 * spread
    for (let i = 0; i < 52; i++) {
      const middle = low + (high - low) / 2
      if (probabilityAbove(middle) > 1 - percentile) low = middle
      else high = middle
    }
    return high - startingUnits
  }

  return {
    ahead: probabilityAbove(startingUnits),
    bust,
    netResults: percentiles.map(changeAt),
  }
}
