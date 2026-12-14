# fossefall.git

Fossefall Modulverksted v0.24 går fra norsk eiendom til modulært AI-datasenter i skala 1:1, med terrengtilpasning, logistikk, støy fra tørrkjølere og stedsanalyse.

- Åpne appen: `index.html` (GitHub Pages)
- Alt i én fil: `enkeltfil.html`
- 1:1-visning av én Armada-enhet: `datasenter-1til1.html`

Kart, adresse og matrikkel hentes fra Kartverket/Geonorge i nettleseren. Tidligfaseverktøy, ikke teknisk godkjenning.


## Ønsket effekt

I fane 2 kan du skrive MW med komma eller punktum. Antall enheter rundes opp, og appen viser faktisk kapasitet ved siden av målet. Tomteavvik vises uten å nullstille ønsket effekt. Vanlig flytting på tomten har fremdeles grensekontroll.

Over 60 enheter lagres målet først. Velg **Plasser … enheter i 3D** for å bygge den store modellen. Maksimalt 283 enheter kan vises. Høyere behov kan lagres og sammenlignes med dagens kapasitet. Store modeller kan ta tid, og lange kjøreruter kan overskride sporingsmodellens grense.

## Teknisk driftsbygg D1

I **Strukturer** og **Logistikk** kan du vise, flytte, rotere og tilbakestille et eget driftsbygg. Det er slått på som standard i brukergrensesnittet. Bygget får egen plass ved internveien. Automatisk vei tar hensyn til volumet. Kontroller tomtegrense, stigning, adkomst og avstand til andre bygg etter plassering. Administrasjon og besøk blir liggende som eget bygg ved inngangsparkeringen.

Geometrien er hentet fra volum 132 i `setesdal-ref.json`, som ligger over «technical building» i planbildet. Den er rotert tilbake til lokale akser. Målene er omtrent 34,5 × 13,2 × 7,9 m og utvendig fotavtrykk ca. 457 m². Port, dør, materialer og fasadedetaljer er skisseforslag. Størrelsen er fast og påvirker verken installert IT-effekt eller bemanning. Referansen har ikke vært brukt til å dimensjonere teknisk utstyr eller verifisere romprogram.

Under **Datasenter 1:1 → Produsenter → Referanse: Setesdal datasenter** er det opprinnelige volumet markert med blått. Referansemodellen er innebygd i `enkeltfil.html`.

## Automatisk vei og fiskeben

Under **Strukturer** og **Logistikk** viser **Vei i modellen** lengde, faktisk minste senterlinjeradius og bredde for gjeldende hovedsløyfe. Automatisk sporingskurve følger valgt kjøretøy og kjøreretning. Hjulbaner og røde konflikter vises i kart, plan og 3D. Forhåndskontrollen er en plansimulering med 0,5 m trinn. Velg **Beregn kjørespor** i Logistikk for detaljert kontroll med 0,25 m trinn og tilgjengelige høyder.

Ved **Fiskeben** foreslår modellen å flytte en utstikker til en ledig plass eller samle hele anlegget i to rekker med containerendene ut. Det samlede forslaget prøver nærliggende plasseringer og tar hensyn til registrerte hindringer, stigning og servicearealer. Blå omriss er en forhåndsvisning. Kontroller forslagets lengde og stigning og velg **Bruk foreslått plassering** for å oppdatere enhetene og veien. Hele forslaget erstatter lokale plasseringer for enheter og felt. Låste plategrupper og manuell plassering av administrasjonsbygg og parkering beholdes. Angre gjenoppretter forrige løsning.

## Flytt parkering og adminbygg

I **Strukturer** og **Logistikk** velger du **Flytt parkering** eller **Flytt adminbygg**. Velg ønsket parkeringsfelt i listen. Dra det blå håndtaket eller klikk på målet. Velg **Roter** og dra det oransje håndtaket for å endre retning. Piltastene flytter 50 cm eller roterer 15°. Hold Skift for 10 cm eller 1°. Du kan også skrive inn koordinater og vinkel.

Bygget og inngangsparkeringen flyttes hver for seg som standard. Kryss av for samlet flytting for å bevare avstanden og vinkelen mellom dem. Plasseringen lagres i tomtens koordinater. Kontroller varsler om overlapp og adkomst etter flytting. Bruk Angre eller åpne **Posisjon, vinkel og tilbakestilling** for å gå tilbake til automatisk plassering.

## Administrasjon og besøk

Under **Ønsket effekt** styrer installert MW IT antall ansatte. Standard er én person per MW IT, avrundet til nærmeste hele person med minst én ansatt. Velg 0 for manuelle driftsfaktorer. Skift og tilstedeværelse påvirker parkeringen. Skisseprogrammet regner med 25 m² per administrativt årsverk, 10 m² per samtidig driftsansatt og 25 m² fellesareal. Besøkssenteret har 50 m² pluss 5 m² per samtidig besøkende. Dette er prosjektantakelser.

Administrasjon og besøk deler et bygg ved et eksternt parkeringsfelt. Søket prøver først feltet tilknyttet kartlagt vei. Det reserverer en gangforbindelse og sjekker plass mot sikring, parkering, veier, teknikk, bygninger og tilgjengelig eiendomsgrense. Manglende plass gir et varsel. Kontroller adkomst, terreng, tilgjengelighet og lokale normer før videre bruk.

## Kapasitet og produsenter

I **Datasenter 1:1 → Produsenter** kan hvert av de 13 produsent- og referansedesignlagene økes eller reduseres separat. Setesdal er beholdt som fast sammenligningsmodell. Visningen gjentar enheter i opprinnelig målestokk. For mer enn fire kopier av de øvrige produsentene og for JCI vises gjentakelser med enkle volumer. Antall lagres i prosjektet. Armada Leviathan styrer selve tomteplanen.

**Sammenlign ved samme IT-behov** bruker installert Armada-kapasitet og runder opp til hele enheter. Produktkildene oppgir [1,77 MW for Leviathan](https://www.armada.ai/product/leviathan), [opptil 3,5 MW for Spark Liquid](https://www.crusoe.ai/resources/newsroom/crusoe-introduces-crusoe-spark-liquid) og [1,12 MW for valgt GADU-konfigurasjon](https://www.gigabyte.com/solutions/gadu). Verdiene er kapasitetsreferanser. Produsentene har ulike grensesnitt, redundans og arealbehov. Andre lag vises med egne enheter som kraft, kjølere og GPU-er. Kildelenker finnes i produsentvisningen.

Hver Leviathan har lokale trafoer. Lastmodellen bruker det største av antall kraft- og GPU-containere multiplisert med 0,885 MW og valgt PUE. Trafobehov regnes med antatt effektfaktor 0,92 og enhetsstørrelse på 3,15 MVA eller halv størrelse for halv enhet. Reserveaggregat har 2,4 MW antatt kapasitet i kompakt utførelse. Hele enheter rundes opp per bygg. Ingen fellestrafo er lagt til. Elektriske verdier er skisseanslag uten prosjektert nettgrensesnitt eller redundansanalyse.

Bygg `enkeltfil.html` med `node build-standalone.mjs` etter endringer i modulene.

## Terreng og svingradius

Velg **Strukturer → Rett ut veien rundt anlegget**. Kontroller kjøretøy, minste senterlinjeradius, bredde og ekstra klaring. **Tilpass til terreng og vei** sammenligner den nåværende plasseringen med nærliggende alternativer. Ved føringslinje eller eiendomsrand prøver søket ulike sideavstander. Frittstående oppsett kan flyttes og roteres. Søket vektlegger blant annet konflikter, stigning, skjæring, fylling og høydeforskjeller under platene.

Hovedsløyfen bruker tangentbuer rundt arbeids- og servicebeltene. Rette strekk forbinder hjørnene uten innbuktninger mellom hver enhet. Kjøretøyprofilen setter en nedre grense for radius. Målt minste radius gjelder hovedsløyfen. Velg **Logistikk** for å sjekke kjørespor og separate utbyttingsspor. Rødt viser mulige konflikter. Den fysiske utformingen av stikkveier, avkjørsel, port og utbyttingsareal må vurderes videre.

Kjøretøyene er arbeidsprofiler. Beregningene er skissekontroller og gir ingen godkjenning etter vegnormal eller leverandørkrav.

Kjør regresjonstestene med `node --test capacity.test.mjs drift.test.mjs fishbone.test.mjs entrance.test.mjs terrain-road.test.mjs` i Node 22 eller nyere.
