#let vol="II    /    THE SESSION"
#set document(title:"Felt II • The mathematics of a session")
#let ink=rgb("#183c34")
#let green=rgb("#135342")
#let sand=rgb("#f9f6ed")
#let mint=rgb("#e4eee6")
#let rust=rgb("#9d4329")
#let sans=("Avenir Next","Libertinus Serif")
#let tag(t)=text(font:sans,size:8.5pt,weight:"bold",tracking:1pt,fill:green,t)
#set page(paper:"us-letter",margin:(x:46pt,y:49pt),fill:sand,header:[#tag[FELT   /   THE RECKONING] #h(1fr) #tag(vol)],footer:[#line(length:100%,stroke:0.5pt+green)
#tag[TWO DECKS     /     H17     /     3:2] #h(1fr) #context tag[PAGE   #counter(page).display("1")]])
#set text(font:("Baskerville","Libertinus Serif"),size:13pt,fill:ink)
#set par(leading:6pt)
#let head(t)=block(above:0pt,below:12pt)[#text(size:31pt,t)]
#let sub(t)=block(above:14pt,below:5pt)[#text(font:sans,size:13pt,weight:"bold",fill:green,t)]
#let note(t)=block(width:100%,above:12pt,inset:12pt,fill:mint,t)
#let hero(t)=block(width:100%,fill:green,inset:17pt)[#text(fill:white,size:20pt,t)]
#let tab(n,items,sz:10pt,pad:5pt)={
  set text(font:sans,size:sz)
  table(columns:(1fr,)+(auto,)*(n - 1),align:(x,y)=>if x==0 {left} else {right},stroke:none,inset:(x:5pt,y:pad),fill:(x,y)=>if y==0 {green} else if calc.odd(y) {mint},..items.enumerate().map(((i,c))=>if i < n {text(fill:white,weight:"bold",c)} else {c}))
}
#let fmt(x,n:6)={
 let k=calc.round(calc.abs(x)*calc.pow(10,n))
 let s=str(k)
 let a="0"*calc.max(0,n+1-s.len())+s
 (if x < 0 {"−"} else {""})+a.slice(0,-n)+"."+a.slice(-n)
}

#let mu=-0.003913123509472989
#let v=1.3492281405749729
// Integrate the normal density by its power series for the modest z scores below.
#let phi(z)={
 let term=z
 let total=z
 for j in range(1,48) {
  term=term*(-z*z)/(2*j)
  total+=term/(2*j+1)
 }
 0.5+total/calc.sqrt(2*calc.pi)
}
#let above(y,h,b:20)={
 let d=70*h*mu
 let s=calc.sqrt(v*70*h)
 phi((b+d - y)/s)-calc.exp(-2*mu*b/v)*phi((-b+d - y)/s)
}
#let bust(h,b:20)=1-above(0,h,b:b)
#let pct(x)=fmt(x*100,n:2)+"%"
#assert(calc.abs(bust(4)-0.32133909) < 1e-6)
#head[Four hours at the table]
#hero[The expected loss over 280 rounds is \$27.39. How can the chance of losing \$500 be 32.13%?]
The house edge tells us which way the average moves. To answer the question above we also need the size of the swings, how long we play, and what happens when the money runs out.
#sub[Set up the worksheet]
#tab(3,([Quantity],[Symbol],[Example],[Starting funds],[Bankroll],[\$500],[Original wager per round],[$w$],[\$25],[Funds in betting units],[$B$],[$500/25=20$],[Five players at the table],[Pace],[70 rounds per hour],[Time at the table],[Hours],[4],[Planned rounds],[$t$],[$70 times 4=280$]))
These are Felt’s session defaults. The example uses the two-deck game from Volume I. The dealer hits soft 17 and checks for blackjack. Naturals pay 3:2. Double on any two opening cards and after splits. Split to four hands, with aces split once and given one card each. No surrender.
#sub[Count rounds, including all their bets]
A round begins with one original wager. A double or split can add wagers to that round. If the two split hands return +1 and −2 units, record one result of −1. Counting them as separate rounds would distort the pace and the size of the swings.
#sub[Where the clock comes from]
Felt supplies a pace estimate for each table size. You can replace it with an observed rate. Count how many times you place an opening wager in half an hour and double it.
#tab(8,([Players],[1],[2],[3],[4],[5],[6],[7],[Rounds per hour],[209],[139],[105],[84],[70],[60],[52]))
#note[*Two questions, two calculations.* Pages 2–3 price a fixed number of rounds. Pages 4–6 stop the session the instant its balance reaches zero. The second calculation needs the path of the bankroll as well as its final value.]
#pagebreak()
#head[What one round contributes]
Write $X$ for the net profit in units. The first moment $E[X]$ averages profits. The second moment $E[X^2]$ averages squared profits. Keep both as you add the deals from Volume I.
#sub[Two tens against a dealer 2]
Standing wins 0.750625 of the time, pushes 0.127307 and loses 0.122069, rounded. Wins and losses pull the mean in opposite directions. Both add to the second moment.
$ E[X | "deal"] approx 0.750625 - 0.122069 = 0.628556 $
$ E[X^2 | "deal"] approx 0.750625 + 0.122069 = 0.872694 $
For a winning natural the squared profit is 2.25. For a double win or loss it is 4. Square the combined result of split hands because both face the same dealer.
#sub[Add the weighted entries]
For every opening, multiply both moments of the selected play by the number of ways divided by 1,092,624. The columns below already include the upcard probabilities.
#tab(3,([Dealer],[Contribution to mean],[Contribution to second moment],
[2],[+0.00736772],[0.11701475],
[3],[+0.01006827],[0.12052382],
[4],[+0.01321450],[0.13016906],
[5],[+0.01669505],[0.13644375],
[6],[+0.01859918],[0.13942472],
[7],[+0.01119256],[0.09771119],
[8],[+0.00433303],[0.09508243],
[9],[−0.00325034],[0.09512208],
[10],[−0.05298204],[0.33680334],
[A],[−0.02915103],[0.08094831],
[*Total*],[*−0.00391312*],[*1.34924345*]),pad:4pt)
#sub[Subtract the squared mean]
$ sigma^2 = E[X^2] - mu^2 = 1.34924345 - (-0.00391312)^2 approx 1.34922814 $
This is the variance per round. Its square root, $sigma = 1.161563$ units, is the standard deviation. At \$25 per unit the mean is −9.78 cents and the standard deviation is about \$29.04.
#pagebreak()
#head[How the swings grow]
Suppose there is enough money to play every scheduled round. The profit in dollars is $G = w(X_1 + dots + X_t)$. Its mean is the sum of the means. Under Felt’s independence assumption, the variances also add.
$ E[G] = w t mu quad quad "Var"(G) = w^2 t sigma^2 $
Why the square on the wager? Doubling each outcome doubles its distance from the mean. Squaring those distances multiplies variance by four. Taking the square root restores dollar units.
#sub[An hour on paper]
$ 25 dot 70 dot (-0.00391312) approx -6.85 " dollars" $
$ 25^2 dot 70 dot 1.34922814 approx 59028.73 " dollars squared" $
$ sqrt(59028.73) approx 242.96 " dollars" $
#sub[The same game at different durations]
#tab(4,([Hours],[Rounds],[Mean profit],[Standard deviation])+(1,2,3,4,6,8,12,16).map(h=>(str(h),str(h*70),"−$"+fmt(-1750*mu*h,n:2),"$"+fmt(25*calc.sqrt(70*h*v),n:2))).flatten())
#note[Four hours produces four times the hourly expected loss but only twice the hourly standard deviation. For the full 280 rounds the mean ending balance is \$472.61 and the standard deviation is \$485.92, assuming unlimited credit.]
#sub[Read a standard normal table]
Felt approximates the unrestricted profit by a normal variable. To finish ahead you need a result above zero, about $27.39/485.92 = 0.0564$ standard deviations above the mean. A normal table gives $1-Phi(0.0564) approx 47.75%$. This calculation includes players who ran out of money and played on. The next page removes them.
#pagebreak()
#head[The first visit to zero]
Measure money in units again. Felt models the balance as $B + mu t + sigma W_t$, where $W_t$ is Brownian motion. Over $t$ rounds the random part has mean zero and variance $sigma^2 t$. The continuous path stops at zero.
#sub[Why the endpoint misses some losses]
A player who finishes below zero on credit must have crossed zero. A player who finishes above zero could also have crossed zero earlier. We need both groups. The reflection principle accounts for the second group by reflecting the part of each crossing path before its first visit to zero.
#note[With no drift, reflecting the starting point from $B$ to $-B$ preserves path weights. With drift, the ratio of the original to reflected crossing weights is $k=exp(-2 mu B/sigma^2)$. The factor is independent of the ending balance.]
#sub[Put the numbers on one line]
Let $d=mu t$ and $s=sigma sqrt(t)$. Here $B=20$, $d=-1.095675$, $s=19.436663$ and $k=1.123008$. The function $Phi(z)$ gives the area to the left of $z$ in a standard normal table.
$ P("bust by "t)=Phi((-B-d)/s)+k Phi((-B+d)/s) $
#tab(2,([Contribution],[Probability],[Ends at or below zero on credit],[$Phi(-0.97261) = 0.16537$],[Crosses zero and recovers],[$1.123008 Phi(-1.08535) = 0.15597$],[*Total*],[*0.32134*]))
#sub[The balance remaining above any threshold]
For $y >= 0$, take the chance of ending above $y$ on credit and subtract the crossing paths that would have finished there. Write this survival probability as $S(y,t)$.
$ S(y,t)=Phi((B+d-y)/s)-k Phi((-B+d-y)/s) $
Set $y=20$ to finish ahead. We get $0.477523-0.019364=0.458159$. Set $y=0$ to have anything left. We get $0.678661$.
#hero[45.82% ahead    ·    22.05% behind with funds    ·    32.13% bust]
#pagebreak()
#head[Two different medians]
The session screen pairs an ending balance with a time to bust. Each column answers a separate question. Start by solving just the middle row.
#sub[Balance after four hours]
The probability of finishing at or below $y$ is $1-S(y,280)$. To find its median, try a balance, look up the probability and adjust. Convert dollars to units before using the formula.
#tab(3,([Trial balance],[At or below],[For a 50% target],
[\$250.00],[38.50%],[Raise the trial],
[\$375.00],[45.59%],[Raise the trial],
[\$437.50],[49.76%],[Raise the trial],
[\$450.00],[50.63%],[Lower the trial],
[\$440.93],[50.00%],[Median]))
#sub[Time until half the sessions have stopped]
Now set the threshold to zero and vary the duration. The probability is $1-S(0,70h)$ for $h$ hours. Eight hours gives 49.41% and nine gives 52.14%. Repeatedly halve this interval, keeping the half that contains 50%. The result is about 8 hours 12 minutes.
#tab(3,([Percentile],[Four-hour balance],[Time to bust],
[10th],[\$0],[1 h 31 min],[20th],[\$0],[2 h 27 min],[30th],[\$0],[3 h 41 min],[40th],[\$279.71],[5 h 27 min],[*50th*],[*\$440.93*],[*8 h 12 min*],[60th],[\$579.75],[12 h 56 min],[70th],[\$719.38],[22 h 12 min],[80th],[\$877.85],[44 h 32 min],[90th],[\$1,094.02],[126 h 50 min],[99th],[\$1,602.90],[1,278 h 43 min]),pad:4pt)
#note[The first three balances are zero because 32.13% of sessions have stopped by four hours. The time column assumes play continues as long as funds last. The 99th percentile is especially sensitive to the model assumptions.]
#pagebreak()
#head[What moves the risk?]
#sub[Change only the duration]
Each bar shows the chance of having reached zero by the stated hour with \$500 to start. The horizontal scale runs from 0% to 100%.
#grid(columns:(55pt,325pt,1fr),row-gutter:8pt,align:horizon,..(1,2,3,4,6,8,12,16).map(h=>([#h h],box(width:310pt,fill:mint,height:10pt)[#box(width:310pt*bust(h),height:10pt,fill:if h==4 {rust} else {green})],pct(bust(h)))).flatten())
#sub[Change only the starting funds]
Keep the same \$25 wager and four-hour window. The mean per round remains unchanged. Starting with more units reduces the share of paths that run out and increases the share able to recover before time expires.
#tab(4,([Funds],[Units],[Chance of bust],[Finish ahead])+(10,20,30,40).map(b=>("$"+str(25*b),str(b),pct(bust(4,b:b)),pct(above(b,4,b:b)))).flatten())
#sub[Where the approximation matters]
Actual wagers move in steps. A bankroll of \$15 cannot cover a \$25 opening wager. A bankroll of \$25 cannot fund a double. Felt checks the starting funds, then uses a continuous zero boundary. Real rounds may finish exactly even. The continuous model gives that event zero probability.
The estimates also assume independent fresh-shoe rounds, fixed stakes, a steady pace and the recommended decisions. Split play inherits the fixed card mix described in Volume I. Long sessions amplify small differences in the assumptions.
#note[*Do we need Monte Carlo?* The equations give probabilities directly for this model. Random trials are useful for testing a different model. For example, deal from a shrinking shoe and enforce cash limits on extra wagers. Comparing that experiment with these tables would measure the effect of those changes.]
