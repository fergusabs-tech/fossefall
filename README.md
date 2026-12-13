# fossefall.git

Fossefall Modulverksted v0.19: fra norsk eiendom til modulært AI-datasenter i skala 1:1, med terrengtilpasning, logistikk, støy fra tørrkjølere og stedsanalyse.

- Åpne appen: `index.html` (GitHub Pages)
- Alt i én fil: `enkeltfil.html`
- 1:1-visning av én Armada-enhet: `datasenter-1til1.html`

Kart, adresse og matrikkel hentes fra Kartverket/Geonorge i nettleseren. Tidligfaseverktøy, ikke teknisk godkjenning.


## Terreng og svingradius

Velg **Strukturer → Følg strukturen tett**. Kontroller kjøretøy, minste senterlinjeradius, bredde og ekstra klaring. **Tilpass til terreng og vei** sammenligner den nåværende plasseringen med nærliggende alternativer. Ved føringslinje eller eiendomsrand prøver søket ulike sideavstander. Frittstående oppsett kan flyttes og roteres. Søket vektlegger blant annet konflikter, stigning, skjæring, fylling og høydeforskjeller under platene.

Hovedsløyfen bruker tangentbuer rundt arbeids- og servicebeltene. Ved store mellomrom kan veien trekkes inn med motkurver. Målt minste radius gjelder hovedsløyfen. Velg **Logistikk** for å sjekke kjørespor og separate utbyttingsspor. Rødt viser mulige konflikter. Den fysiske utformingen av stikkveier, avkjørsel, port og utbyttingsareal må vurderes videre.

Kjøretøyene er arbeidsprofiler. Beregningene er skissekontroller og gir ingen godkjenning etter vegnormal eller leverandørkrav.

Kjør regresjonstestene med `node --test terrain-road.test.mjs` i Node 22 eller nyere.
