#set document(title: "Felt • The mathematics\ of blackjack", author: "Felt")
#let green = rgb("#104b3c")
#let dark = rgb("#09382f")
#let gold = rgb("#edbe78")
#let red = rgb("#a23f30")
#let ink = rgb("#193a34")
#let pale = rgb("#e3eee6")
#let paper = rgb("#fcfaf4")
#let sans = ("Avenir Next", "Libertinus Serif")
#let serif = ("Baskerville", "Libertinus Serif")
#let tag(body, c: green) = text(font: sans, size: 8.5pt, weight: "bold", tracking: 1pt, fill: c, body)
#set page(paper: "us-letter", margin: (x: 53pt, y: 56pt), fill: dark)
#set text(font: serif, size: 13pt, fill: ink)
#set par(leading: 6.6pt)
#let card(n,s,c) = box(width: 94pt, height: 131pt, fill: paper, radius: 7pt, inset: 9pt)[
  #set text(font: "Georgia", fill: c, size: 21pt)
  #n
  #align(center, text(font: "Apple Symbols", size: 48pt,s))
]
#tag[ ]
#text(font: serif, size: 54pt, fill: paper)[Felt] #h(1fr) #tag(c: gold)[A GUIDE TO THE NUMBERS]
#v(6pt)
#line(length: 100%,stroke: .6pt+gold)
#v(32pt)
#text(size: 49pt,fill: paper)[The mathematics\ of blackjack]
#v(34pt)
#grid(columns: (1fr, 110pt), [
  #card("10","♦",red) #h(3pt) #card("10","♠",dark)
  #v(12pt)
  #tag(c: gold)[YOUR HAND  /  HARD 20]
],[
  #card("2","♣",dark)
  #v(12pt)
  #tag(c: gold)[DEALER]
])
#v(1fr)
#text(fill: paper,size: 20pt)[Why is standing worth 0.633 units? And how can a four-hour game with an expected loss of \$45 put a \$500 bankroll at risk?]
#v(27pt)
#line(length: 100%,stroke: .6pt+gold)
#tag(c: gold)[02  HANDS     /     03  DECISIONS     /     04  SESSIONS     /     05  RISK     /     06  RESULTS]
#pagebreak()
#set page(fill: paper, header: [#tag[FELT   /   BLACKJACK] #h(1fr) #tag[THE MATHEMATICS OF PLAY]],footer: [
#line(length: 100%,stroke: .5pt+green)
#tag[EIGHT DECKS    /    H17    /    3:2] #h(1fr) #context tag[0#counter(page).display()   /   06]
])
#let title(t) = block(above: 0pt,below: 14pt)[#text(size: 32pt,fill: green,t)]
#let sub(t) = block(above: 19pt,below: 5pt)[#text(font: sans,weight: "bold", size: 13pt,fill: green,t)]
#let note(body) = block(width:100%,fill:pale,inset:13pt,above:14pt)[#set text(size:12pt);#body]
#let tab(n,..cells) = block(above:10pt,below:10pt)[
#set text(font:sans,size:10.5pt)
#table(columns: (1fr,)+(auto,)*(n - 1),align: (x,y)=>if x==0 {left} else {right},stroke:none, inset:(x:10pt,y:7pt),fill:(x,y)=>if y==0 {green} else if calc.odd(y) {pale},..cells.pos().enumerate().map(((i,c))=>if i < n {text(fill:white,weight:"bold",c)} else {c}))]
#let bar(p, c:green) = box(width:195pt,height:8pt,fill:rgb("#d6e2da"))[#box(width:p*195pt,height:8pt,fill:c)]
#title[Where does 75.4% come from?]
You hold two tens against a dealer 2. Stand, and you win whenever the dealer busts or finishes with 17, 18 or 19. The trick is finding the probability of each finish.
#sub[Start with 413 unseen cards]
Eight decks contain 416 cards. Remove your two tens and the dealer’s 2. That leaves 126 ten-value cards (including face cards), 31 twos and 32 of every other value. The hidden dealer card is one of those 413 unknowns.
#sub[Follow one route to a bust]
Suppose the hidden card is worth ten. The dealer now has 12 and must draw. Another ten makes 22. The second draw has one fewer ten available.
$ P("2 → 12 → 22") = 126/413 times 125/412 = 9.256% $
Felt adds the probabilities of every legal route to each finish. It counts an ace as 1 or 11 and makes the dealer hit soft 17 (H17). A soft 17 includes an ace counted as 11.
#sub[Dealer’s final hand]
#grid(columns:(60pt,210pt,85pt,1fr),row-gutter:10pt,align:horizon,
..(("Bust",35.441,"Win"),("17",13.056,"Win"),("18",13.669,"Win"),("19",13.203,"Win"),("20",12.607,"Push"),("21",12.024,"Loss")).map(((k,p,r))=> ([#k],bar(p/40,c:if r=="Loss" {red} else if r=="Push" {rgb("#bb8537")} else {green}),[#p%],[#r])).flatten())
#note[*Win 75.369%* #h(1fr) *Push 12.607%* #h(1fr) *Loss 12.024%* \
The dealer busts 35.441% of the time. The other 39.928 percentage points of wins come from beating a dealer who finishes with 17, 18 or 19.]
#sub[From probability to profit]
One unit is the original wager. A win pays one unit of profit, a push returns the wager and a loss costs one unit. Expected value (EV) averages these net profits over repeated deals in the same position.
$ "EV"( "stand" ) = 0.75369(1) + 0.12607(0) + 0.12024(-1) = +0.63345 $
#pagebreak()
#title[The price of breaking up a 20]
With a \$100 wager, standing is worth about \$63.35 in average profit. Splitting also has positive expectation, but it gives up \$27.92 of that value.
#tab(4,[Play],[EV in units],[Mean profit],[Cost vs. stand],
[*Stand*],[+0.63345],[+\$63.35],[—],
[Split],[+0.35426],[+\$35.43],[\$27.92],
[Hit],[−0.85434],[−\$85.43],[\$148.78],
[Double],[−1.70868],[−\$170.87],[\$234.21])
#sub[Hit  /  Only an ace keeps you alive]
Of the 413 unknown cards, 381 bust a hard 20. The other 32 make 21. After removing an ace, Felt recalculates the dealer’s chances. The dealer can still tie you. Across all draws, you win 6.818%, push 0.930% and lose 92.252%.
$ "EV"("hit") approx 0.06818 - 0.92252 = -0.85434 $
#sub[Double  /  Same finish, twice the stake]
Doubling commits you to exactly one card. Here a normal hit also ends the hand with either 21 or a bust. Doubling therefore doubles the expected loss. On a smaller total, the option to hit again can change that comparison.
#sub[Split  /  Two new hands]
Put up another \$100. Each ten now gets a new card. A 2 gives you 12, a 9 gives you 19, and an ace makes 21 at ordinary odds. Felt weighs the possible draws and subsequent choices. Each hand contributes about 0.17713 units on average.
$ "EV"("split") approx 2 times 0.17713 = +0.35426 $
Both hands face the same dealer. Their profits add even though their outcomes are correlated. Felt keeps the remaining card mix fixed for split draws and uses a common dealer distribution. This is an approximation.
#note[*How the solver looks ahead* \
For a hit, Felt averages the value of the best legal continuation after each possible card. At every decision it chooses the action with the highest EV, even when all choices lose money on average. It saves previous calculations so it can reuse them.]
#pagebreak()
#title[From one hand to four hours]
A pair of tens is an unusually good start. To estimate a session, Felt has to average over the hands you’ll actually receive, including the difficult ones.
#sub[Weight the 550 starting situations]
Ten card values yield 55 unordered two-card hands, including pairs. Each can face ten dealer values. Felt weights each matchup by its probability in a fresh shoe, accounting for both card orders when the values differ. It uses the highest-EV play in each matchup.
#note[*Rules used throughout* \
Eight decks, dealer hits soft 17 and checks for blackjack, 3:2 blackjack, double on any first two cards and after splitting, up to four hands, split aces once with one card each, no surrender.]
#sub[Measure the average and the swings]
Let $X$ be the net profit on a round in original betting units. For each outcome, Felt weights both the profit and its square by the probability of that outcome. A double loss contributes −2 to profit and 4 to squared profit before weighting.
$ mu = E[X] = -0.00647494 quad quad sigma^2 = E[X^2] - mu^2 = 1.347797 $
The house edge is 0.6475%. The standard deviation is $sqrt(1.347797) approx 1.161$ units per round. At \$25 a hand that’s about 16 cents of expected loss and \$29.02 of standard deviation.
#sub[Scale up to a session]
Five players give Felt’s preset pace of 70 hands per hour. Four hours means 280 planned rounds. For $n$ independent rounds at a fixed original wager $w$, mean profit is $n w mu$ and standard deviation is $w sigma sqrt(n)$.
#tab(4,[Time],[Rounds],[Mean profit],[Standard deviation],
[1 hour],[70],[−\$11.33],[\$242.83],
[2 hours],[140],[−\$22.66],[\$343.41],
[4 hours],[280],[−\$45.32],[\$485.66])
Hourly variance is $70 times 25^2 times 1.347797 approx 58966.12$ in squared dollars. Its square root gives the dollar figure above.
#note[*The four-hour figures assume you play every round.* The expected loss grows in proportion to time. The spread grows with the square root of time. A \$500 bankroll is only slightly larger than one four-hour standard deviation.]
#pagebreak()
#title[Why a \$500 bankroll can run out]
Imagine two sessions that both end above zero on paper. One stayed positive the whole time. The other hit zero in hour two and needed more money to keep playing. Felt stops that second session at zero.
#sub[Chance of reaching zero by each hour]
#grid(columns:(48pt,215pt,1fr),align:horizon,row-gutter:8pt,
..((1,4.34),(2,15.98),(3,25.77),(4,33.30),(6,43.96),(8,51.18),(12,60.50),(16,66.41)).map(((t,p))=>([#t h],bar(p/70,c:if t==4 {red} else {green}),[#p%])).flatten())
#sub[The model behind the chart]
Felt approximates the bankroll with Brownian motion, a continuous random path. It starts at $B = 500/25 = 20$ units. After $t$ rounds the unrestricted change has mean $d = mu t$ and standard deviation $s = sigma sqrt(t)$. Let $Phi$ denote the standard normal cumulative distribution and $k = exp(-2 mu B / sigma^2)$.
$ P("bust by " t) = Phi((-B-d)/s) + k Phi((-B+d)/s) $
The first term counts paths ending at or below zero without a stopping rule. The second adds paths that touched zero and later recovered. Together they give a *33.30%* chance of going bust by round 280.
#sub[What about finishing ahead?]
For an ending balance above $y >= 0$ units, subtract the paths that would already have stopped. Set $y=B$ to find the chance of a profit.
$ P("balance" > y) = Phi((B+d-y)/s) - k Phi((-B+d-y)/s) $
#note[*Out of 1,000 four-hour sessions* \
About *444* finish ahead, *223* finish behind with money left and *333* run out of funds. The continuous model assigns zero probability to finishing exactly even after playing. Real sessions can break even.]
#pagebreak()
#title[How to read the percentiles]
The Session screen places two questions side by side. The first asks how much money remains after four hours. The second asks how long you could keep playing before reaching zero, with no four-hour cutoff.
#tab(3,[Percentile],[Balance after 4 hours],[Time to bust],
[10th],[Bust],[1 h 29 min],
[20th],[Bust],[2 h 23 min],
[30th],[Bust],[3 h 32 min],
[40th],[\$253.60],[5 h 09 min],
[*50th*],[*\$420.11*],[*7 h 37 min*],
[60th],[\$560.42],[11 h 43 min],
[70th],[\$700.68],[19 h 23 min],
[80th],[\$859.41],[36 h 34 min],
[90th],[\$1,075.66],[92 h 14 min],
[99th],[\$1,584.36],[656 h 17 min])
#sub[Read each column separately]
Half of sessions finish four hours with \$420.11 or less. If play continues at the same pace, half reach zero within about 7 hours 37 minutes. The two medians describe different distributions. They do not predict the course of a single session.
#sub[How Felt finds those numbers]
Felt searches for the balance or duration that gives the requested probability. It repeatedly halves the search interval. Since 33.30% of sessions have already stopped by four hours, the first three balance percentiles all land at zero.
#sub[Do we need Monte Carlo?]
The formulas already give these estimates directly. Repeating random trials would add sampling noise. Simulation could test how much the answers change with a depleting shoe, discrete bets or too little cash to double or split. Those details matter most near zero. Treat long time estimates as sensitive to the assumptions.
#note[*Reproducing the example* \
Use five players at 70 hands per hour, \$25 per round, \$500 to start and four hours. The pace is a preset. The calculations follow Felt’s #raw("src/shoe.js"), #raw("src/strategy.js") and #raw("src/session.js"). All figures are rounded for display.]
