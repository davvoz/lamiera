# LAMIERA

Sopravvivenza, costruzione e difesa in un mondo arrugginito. TypeScript, Three.js, Vite. Tutto è disegnato via codice: nessuna immagine, nessun modello e nessun suono da file. La pagina contiene solo due canvas (mondo WebGL e interfaccia 2D).

## Avvio

```
npm install
npm run dev        # http://localhost:5180
npm run check      # lint, test, build in dist/
npm run test:play  # partita di prova con tastiera e mouse veri, con `npm run dev` attivo
npm run shots      # screenshot delle scene principali in shots/, con `npm run dev` attivo
```

## Come si gioca

Un giorno dura 10 minuti. Dalla seconda notte, ogni due giorni alle 22 arriva un'orda sempre più grande. All'alba si sa già da che lato e di che carattere sarà; una radio accesa rivela anche chi arriva.

| Orda | Dalla notte | Cosa cambia |
| --- | --- | --- |
| Normale | 2 | un po' di tutto |
| Branco di corridori | 4 | meno, ma tutti veloci |
| Nella nebbia | 4 | le torrette vedono al 60% |
| Tenaglia | 6 | da due lati opposti |
| Colosso | 10 | pochi, più un bestione corazzato che teme fuoco, mine e colpi pesanti |

Il **sabotatore** (dalla notte 6) punta generatori in moto e luci accese: spegnerli li nasconde. Il **gonfio** (dalla notte 8) scoppia contro i muri: meglio colpirlo da lontano, in mezzo ai suoi.

Dopo l'orda i caduti lasciano mucchi da raccogliere con un clic: più è grande l'orda, più ce ne sono, e i grossi lasciano una cassetta di pezzi pregiati. L'orda successiva spazza via ciò che resta. La mattina si apre il **resoconto**: chi ha abbattuto chi, cosa ha retto, cosa è andato distrutto. Da lì, o con T, si **ripara tutto** ciò che si è costruito pagando i materiali; se non bastano si comincia da muri e difese. Durante l'orda si ripara solo pezzo per pezzo.

- **Muoviti col mouse**: il clic destro manda il personaggio dove si indica, girando attorno agli ostacoli; tenuto, lo fa seguire il cursore; due clic, di corsa. Su un oggetto ci va e lo usa, lo raccoglie o lo abbatte fino in fondo; su uno zombie lo insegue e lo attacca, poi passa a chi ha addosso. Anche il clic sinistro su una cosa lontana ci va, finché non ci sono morti vicini. Un anello a terra segna l'ordine in corso.
- **Usa**: vicino a un oggetto compaiono le sue azioni, da cliccare; un clic sull'oggetto fa la prima. Con i morti addosso il clic torna a colpire e restano E e G.
- **Raccogli**: rami e rottami a mano, alberi e carcasse a colpi, armadi e furgoni da perquisire. Un muro in rovina, cliccato, si smonta e dà macerie (serve il martello).
- **Inventa**: attrezzi e armi si compongono a pezzi (testa + manico + modifica, oppure meccanismo + calcio + modifica).
- **Costruisci**: 65 strutture su griglia, a strati (pavimento, muri e oggetti, tetto). Trascinando si posano file e superfici.
- **Sposta, ruota, smonta**: in costruzione si clicca una cosa già costruita e accanto si apre un menu con tutto ciò che se ne può fare; se sulla casella ci sono anche pavimento o tetto, si passa dall'uno all'altro lì. Spostare è gratis, anche lontano, e tiene contenuto, danni e carica; non durante l'orda, e le rovine si smontano soltanto. Smontare rende parte dei materiali. Un muro girato a mano non segue più i vicini finché non lo si gira di nuovo o lo si sposta. Serve il martello. V, R e Canc sono scorciatoie facoltative per ciò che sta sotto il cursore.
- **Riponi**: con una cassa o un armadio aperto, un clic passa oggetti e attrezzi da una parte all'altra. Ogni contenitore tiene sei attrezzi, che conservano l'usura.
- **Orientati**: la mappa si fabbrica a mano (3 stoffa, 1 legno) e, tenuta nello zaino, accende la minimappa, girata come la visuale. M la apre grande: lì si piantano i segnaposto (1 rottame e 1 stoffa ne fanno 3), con quattro simboli. Quelli lontani restano sul bordo della minimappa e indicano la direzione.
- **Alimenta**: generatori, sole e vento; i pali allungano la rete. Se la corrente non basta, le difese hanno la precedenza.
- **Vivi**: fame, sete, energia e morale. Il morale alto velocizza il lavoro e i colpi; ripetere sempre lo stesso svago rende meno. Computer e cabinato contengono minigiochi veri.
- **Fai silenzio**: rumore di spari, generatori e lavori attira i vaganti.

| Tasto | Azione | Tasto | Azione |
| --- | --- | --- | --- |
| Clic destro, due volte per correre | vai lì, usa o attacca ciò che clicchi | B | costruisci |
| Clic sinistro | usa ciò che clicchi, o colpisci verso il cursore | C | fabbrica e inventa |
| WASD, Maiusc | cammina, corri (facoltativi) | I | zaino |
| Spazio | schiva | R | ruota il pezzo in mano o l'oggetto indicato (in costruzione) |
| E / G | usa (facoltativi) | F | torcia |
| 1–6 | attrezzo in mano | Z / X, rotella premuta | ruota la visuale; la rotella girata fa lo zoom |
| 7 / 8 / 9 | mangia, bevi, curati | T | ripara tutto il rifugio |
| Esc / P | pausa | V / Canc | in costruzione: sposta / smonta ciò che si indica |
| M | mappa e segnaposto | | |

## Salvataggi

Tre partite, una per posto, scelte dal titolo. Si salva da sola **all'alba**, e all'inizio di una partita nuova; se all'alba l'orda è ancora in corso, si salva appena è respinta. Morire o tornare al titolo riporta a quel punto. Chiudere o ricaricare la pagina no: la partita è messa da parte ogni pochi secondi (`SAVE.suspendEvery`) e quando la pagina si nasconde, e si riprende da dove era. Il momento lo decide `domain/systems/Checkpoint.ts`, i posti sono `SAVE.slots` in `config/balance.ts`.

## Architettura

Le dipendenze vanno solo verso il dominio. ESLint blocca gli import nel verso opposto.

```
src/config/    dati: oggetti, ricette, pezzi, strutture, zombie, bilanciamento, tasti
src/domain/    regole pure, senza grafica: girano e si testano da sole
  model/       giocatore, zombie, strutture, inventario, attrezzi
  behaviors/   capacità componibili delle strutture (luce, generatore, letto, torretta, orto…)
  systems/     orologio, meteo, energia, percorsi, combattimento, orde, costruzione, svago…
  World.ts     aggregato: avanza a piccoli passi (al massimo circa 1/60 s) ed emette eventi
src/view/      scena 3D: legge il mondo e reagisce agli eventi
  figures/     personaggi scolpiti dal codice: creta, scheletro, andature, vestiti, folla
src/ui/        interfaccia su canvas, schermate e minigiochi
src/audio/     effetti e radio sintetizzati
src/infra/     salvataggi dietro l'interfaccia SaveRepository
src/app/       Input, modalità costruzione, GameController che collega tutto
```

## Come si estende

| Per aggiungere | Si tocca |
| --- | --- |
| una struttura | una voce in `config/structures.ts` (componendo behavior esistenti), i testi, un modello in `view/assets/structureModels.ts` |
| una capacità nuova | una classe `Behavior`, il suo tipo in `config/types.ts`, la registrazione in `behaviors/registry.ts` |
| un oggetto o una ricetta | `config/items.ts`, i testi, un modello in `view/assets/itemModels.ts` |
| un pezzo d'arma | `config/gear.ts`, i testi, un modello del pezzo: le combinazioni nascono da sole |
| uno zombie | `config/zombies.ts` (`spoils` per un mucchio speciale), la sua comparsa in `HORDES.mix`, i testi, il suo corpo in `view/figures/` registrato in `catalogue.ts`, la sua andatura in `wardrobe.ts` |
| una variante di un morto | una funzione di scultura nel suo file di `view/figures/` (per i vaganti `walkers.ts`): basta aggiungerla all'elenco in fondo |
| un simbolo per i segnaposto | `config/markers.ts`, i testi, il suo aspetto in `MARKER_LOOK` (`ui/map/mapView.ts`) |
| un carattere d'orda | una voce in `config/hordes.ts` e i testi |
| un edificio da esplorare | una mappa ASCII in `config/prefabs.ts` |
