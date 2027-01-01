# LAMIERA: istruzioni per chi continua il lavoro

Gioco di sopravvivenza, costruzione e difesa dagli zombie. Regole di gioco, comandi, architettura e guida all'estensione stanno in [README.md](README.md): leggilo per primo. Qui c'è solo ciò che lì manca.

L'utente parla italiano: rispondi in italiano. I commenti nel codice e il README, invece, vanno scritti in inglese (chiesto il 26 dicembre 2026).

## Cosa vuole l'utente

- Tutto disegnato e renderizzato dal codice; HTML ridotto al minimo (due canvas, nessun elemento d'interfaccia).
- Codice scalabile, modulare, OOP, SOLID, guidato dalla configurazione.
- Un sopravvissuto costruisce ciò che vuole partendo da risorse base, fino a una fortezza. Difesa, sussistenza e svago devono restare in equilibrio tra un'orda e l'altra. Si fabbrica di tutto, dal martello al computer, in modo logico e divertente.
- Stile rugginoso e post-atomico, bello e professionale.
- Comandi come in Dota 2, tutti col mouse (chiesto il 25 dicembre 2026): il destro cammina, usa e attacca. WASD resta come scorciatoia. Si guarda dove si cammina, ci si volta solo per colpire, la visuale resta centrata sul personaggio: la prima versione, col personaggio sempre rivolto al cursore, gli era sembrata "non standard".

`C:\progetti\farm` ("Maggese") è un altro gioco: va lasciato com'è.

## Stato al 24 dicembre 2026

- Prototipo approvato dall'utente ("va alla grande"), comandi rifatti compresi. Si parte da questa base, non si rifà.
- Il repository git ha i primi commit, fatti dall'utente (ramo `main`). Non fare commit senza che lo chieda.
- Rotazione aggiunta: mappa con Z/X (tocco = 45°, tenuto = continuo) o rotella premuta (`app/ViewTurn.ts`); tutto ciò che è posato dal menu della struttura o con R (`Building.turn`).
- Orde annunciate aggiunte: piano deciso all'alba (`systems/hordePlan.ts`, `config/hordes.ts`), pannello con frecce (`ui/screens/HordePanel.ts`), sabotatore (`systems/SabotageField.ts`), gonfio, colosso. Il campo `horde` del salvataggio è facoltativo: le partite vecchie si caricano senza cambiare `SAVE.version`.
- Il mattino dopo aggiunto: conto della notte (`systems/NightLog.ts`), mucchi dei caduti (`scavenge.ts`, nodi `spoils` e `trove`), resoconto (`ui/screens/NightReportScreen.ts`), riparazione generale con T (`systems/Maintenance.ts`). Il campo `night` del salvataggio è facoltativo come `horde`. Le rovine sono escluse dalla riparazione generale perché nascono già rotte.
- Spostamento aggiunto: dal menu della struttura o con V (`Building.move`, `BuildMode.carried`); l'oggetto resta al suo posto finché non lo si posa altrove. Giro e spostamento passano entrambi da `World.relocateStructure`, evento `structureMoved`. Smontare c'era già: ora ha anche il tasto Canc e un avviso quando non si può.
- Mappa e segnaposto aggiunti: oggetti `map` e `marker`, regole in `systems/Cartography.ts`, disegno in `ui/map/` (foglio ridipinto solo quando cambia qualcosa), mappa grande in `ui/screens/MapScreen.ts`. Il campo `markers` del salvataggio è facoltativo. Gli zombie non compaiono sulla mappa per scelta.
- Attrezzi nelle casse aggiunti: `StorageBehavior.gears` (`stow`, `handBack`), sei posti per cassa e armadio (`gears` in `config/structures.ts`). Lo stato salvato delle casse ora è `{ items, gears }`; il formato vecchio si carica ancora. Smontare è vietato se gli attrezzi dentro non stanno al giocatore. L'utente non ha scelto, per ora, riordino delle caselle e conferma prima di buttare.
- L'utente vuole poter smontare, spostare e ruotare **qualsiasi cosa abbia costruito**. Fatto: `view/world/ScenePicker.ts` prende ciò che si vede, anche per il clic sugli oggetti da usare (raggio sul modello vero, saltando il varco attorno al personaggio); `BuildMode.chosen` è la struttura cliccata e `stack` ciò che c'è sulla sua casella (oggetto, pavimento, tetto); `systems/orientation.ts` dà il verso ai pezzi di muro, e `Structure.turned` segna quelli girati a mano (nono campo facoltativo delle strutture salvate). Un test lo controlla per ogni struttura costruibile. Le rovine si smontano soltanto.
- L'utente ha trovato i comandi poco intuitivi («uno non deve ricordare tutti sti tasti»): **tutto deve potersi fare col mouse**, i tasti sono scorciatoie facoltative. In costruzione niente più attrezzi da scegliere prima: si clicca la cosa costruita e si apre `ui/screens/StructureMenu.ts`. L'elenco dei comandi è diviso in `controls` (servono) e `shortcuts` (hanno un pulsante).
- Anche le azioni sugli oggetti vanno col mouse: voci cliccabili (`Hud.drawPrompt`) o clic sull'oggetto (`GameController.useTouched`), solo se `handsOn` (nessuno zombie entro `CLICK_DANGER`; con un'arma a distanza, nessuna minaccia vicina). `intent.keepTarget` tiene fermo l'oggetto mentre il mouse raggiunge le voci. Un clic su ciò che si può perquisire lo perquisisce prima di romperlo.
- Ordini col mouse aggiunti: `systems/Orders.ts` (cammina, usa, abbatti, attacca) scrive le stesse intenzioni dei tasti in `player.intent`; la strada la trova `systems/route.ts` (A* sulle caselle, porte comprese); `app/PointerOrders.ts` traduce il clic. Tasti e colpi a mano annullano l'ordine. La mira col destro tenuto non c'è più. In costruzione il destro cammina e non annulla: si annulla col pulsante o Q.
- Muri in rovina: si smontano con un clic anche fuori dalla costruzione (`salvagePrompt` in `systems/Interaction.ts`), perché l'utente non riusciva a ricavare macerie. `Prompt.problem` spiega perché un'azione è spenta. Nel menu della struttura il motivo in rosso dice a quale voce si riferisce.
- Personaggi rifatti il 25 dicembre 2026, su richiesta dell'utente («più professionali, realistici, strafighi»). Non sono più pezzi rigidi: in `view/figures/` ogni corpo è scolpito con volumi fusi (`sdf.ts`, `Clay.ts`), trasformato in triangoli (`surfaceNets.ts`), legato a 19 ossa (`Sculptor.ts`, `rig.ts`) e deformato sulla scheda video (`FigureMaterial.ts`; `FigureCrowd.ts` disegna tutti gli individui di un modello insieme). La scultura gira in Web Worker (`Workshop.ts`): i 14 corpi sono pronti circa 2,5 secondi dopo l'avvio e fino ad allora `FigureLibrary.pick` può dare nulla.
- Movimento: `gaits.ts` (andature), `Skeleton.ts` (passo con appoggio a terra), `arms.ts` (colpi, mira con le mani portate sull'arma), `falls.ts` (tre modi di cadere), `tasks.ts` (seduto, a letto, schivata, lavoro).
- Costo misurato sulla RTX 3060 con 84 personaggi: 2 ms a fotogramma (prima 0,5). Le ombre usano una sagoma semplificata (`SHADOW_MESH`).
- Ultime verifiche passate: 117 test, lint, build, partite automatiche in tutti gli scenari. Sul PC dell'utente, a 1600×900, 60 fotogrammi al secondo anche con 81 zombie in campo.
- Tre posti di salvataggio aggiunti il 25 dicembre 2026 (l'utente: «come nei classici giochi, si salva al checkpoint, solo da lì si può riprendere»). Subito dopo ha voluto anche la ripresa automatica: ricaricando o chiudendo la pagina si riprende da dove si era (`suspend`, ogni 10 secondi e quando la pagina si nasconde), ma morire o tornare al titolo cancella la partita sospesa e riporta al checkpoint. `systems/Checkpoint.ts` emette `checkpoint` all'alba, o a fine orda se all'alba è ancora in corso (scelta mia, per non salvare un istante senza scampo). `infra/SaveRepository.ts` tiene i posti (`lamiera.slot1`–`3`, più `.suspended`) e porta nel primo le vecchie `lamiera.dawn` e `lamiera.auto`.

- Lingua aggiunta il 26 dicembre 2026: italiano a chi ha il `locale` italiano, inglese a tutti gli altri, pulsante nel titolo e in pausa (`app/LanguageChoice.ts`, `infra/playerLocale.ts`, `infra/SettingsRepository.ts`). L'utente aveva chiesto «in Italia», poi ha voluto lo schema dei giochi già su CrazyGames, che per requisito usa il `locale` dell'SDK e non il Paese. `text` cambia contenuto quando cambia la lingua: va letto mentre si disegna, mai copiato in una costante di modulo.
- Preparato per CrazyGames il 26 dicembre 2026 (l'utente: «facessi tutto quanto per CG»): vedi README, sezione CrazyGames. Tolto Esc; aggiunti il pulsante pausa, l'ingresso diretto per chi non ha partite (`LoadingScreen`, `GameController.enter`) (i tre comandi del mouse scritti sono poi diventati il tutorial). Il distillato è diventato «Infuso calmante» per restare in PEGI 12, ma l'id `moonshine` resta perché è nei salvataggi. **Mancano**: la prova nel QA tool di CrazyGames, l'invio (riaprono il 10 gennaio 2027, un gioco alla volta: decide l'utente se prima questo o Candy Yoink) e, per il Full Launch, le pubblicità. Sangue e zombie potrebbero far discutere il PEGI 12: non toccati, decide l'utente.
- Testi mai sotto `size: 18`: alla scala minima (0,62) sono 11 px, il minimo di CrazyGames a 800×450. Le finestre si restringono con `dialog`; dopo ogni modifica all'interfaccia lanciare `node tools/audit.mjs`.

- Portatili sistemati il 26 dicembre 2026: `app/wheel.ts` distingue rotella, due dita e pizzico; le frecce accanto all'orologio girano la visuale (`Hud.drawTurns`), perché sul touchpad la rotella non si può premere. **Niente telefono**: l'utente ha scelto di lasciarlo stare. Sotto una finestra aperta l'interfaccia è inerte (`Ui.inert`): in finestra piccola un clic nella fabbrica mangiava il cibo della barra coperta.
- Elenchi più lunghi del loro spazio: usare `ui/kit/Shelf.ts` (rotella, due dita, frecce ai lati, barra da trascinare), mai solo la rotella. Per ora serve soltanto in Costruisci.
- Aree d'influenza aggiunte il 27 dicembre 2026 (l'utente non capiva da che distanza si usano i materiali di una cassa: «dovrebbe essere più chiara l'area di influenza quando si sceglie»): in costruzione l'oggetto in mano, indicato o cliccato mostra a terra fin dove arriva. I raggi si leggono da `systems/areas.ts`, che usa le stesse costanti delle regole (`tests/areas.test.ts` li confronta passo per passo): un oggetto nuovo con un raggio va aggiunto lì. Disegno in `view/world/AreaView.ts`. Proposto e non ancora deciso dall'utente: usare da vicino anche cibo, munizioni e semi che stanno nelle casse.
- Con «quando si sceglie» l'utente intendeva altro: scegliendo cosa costruire o fabbricare si deve capire **da dove arrivano i materiali** (i cerchi li ha voluti tenere). `Crafting.sources/suppliers/outOfReach` lo calcolano, `sourceLine` e `costRow` (`ui/kit/widgets.ts`) lo scrivono sotto ogni costo, `ui/screens/storeTags.ts` mette le targhette sui contenitori in costruzione.
- Tutorial aggiunto il 26 dicembre 2026 («in game come piace a CG»): vedi README. Le linee guida di CrazyGames lo vogliono dentro il gioco, saltabile, con più immagini che testo. `stage()` negli strumenti lo salta, salvo `tutorial: true`. Se si sposta o si rinomina un controllo usato dalla guida va aggiornato il suo `ui.mark`: lo scenario `tutorial` se ne accorge.
- GitHub Pages: ogni push su `main` pubblica la versione normale (`.github/workflows/pages.yml`, vedi README).

- Scavi, carretto e betoniera aggiunti il 26 dicembre 2026 («la terra scavata può essere riempita con il fuoco o con l'acqua»), vedi README. Regole in `systems/Digging.ts` (caselle segnate = nodi `digdirt`/`diggrass` che diventano `trench`), `behaviors/pit.ts` (acqua, benzina, fuoco), `systems/Towing.ts` (il carretto agganciato esce dalla griglia: `World.detach/attach`). `StructureDef.dug` distingue i fossati: non si girano né si spostano, si riempiono. Il campo `cart` del salvataggio è facoltativo. Grafica: `view/world/pits.ts` (sponde e profondità), `PitView.ts` (superficie), foro nel terreno in `GroundView.pierce`, modelli in `assets/earthModels.ts`.
- `concretewall` ora è il «Muro di macerie», più debole (560 invece di 950); il muro migliore è `reinforced`, con la betoniera. L'id resta perché è nei salvataggi, e i muri già costruiti vengono portati al nuovo massimo.
- **Difetto trovato e non corretto, decide l'utente**: macchie di sangue e ombre di contatto (`fx/Decals.ts`) non si sono mai viste, perché `instancedClone` in `InstanceBatch.ts` perde l'indice della geometria. Basta passare `plane.toNonIndexed()`, ma comparirebbe sangue a terra: tocca la questione del PEGI 12.

- Missioni aggiunte il 27 dicembre 2026 (l'utente: «dare un motivo per tornare il giorno dopo»), vedi README. CrazyGames valuta il ritorno al giorno dopo: con Stormcoil era il 4,85%. Scelte: giorni veri e non di gioco; saltare un giorno non fa perdere nulla; la settimanale non scade; premi piccoli. `MissionBoard` sta fuori dal mondo, perché vale per tutte le partite. Obiettivi lunghi in fondo a `config/objectives.ts` (21 → 29). L'evento `hordeFlawless` vuole almeno `HORDES.shelter` pezzi solidi in piedi, altrimenti basterebbe scappare.
- Missioni rese più da gioco il 27 dicembre 2026 (l'utente: «dovrebbero essere + gamificanti»): punti e dieci gradi, medaglie (`domain/missions/Career.ts`), avvisi in partita (`MissionFeed`), apertura della cassa, un cambio di missione al giorno. Le casse sono a sorpresa per volere dell'utente («non si deve sapere cosa ci sarà dentro»): il contenuto non va mai mostrato prima di aprirle, nemmeno nei suggerimenti. Mai a pagamento. I valori di `XP` e `RANKS` sono una prima stima.
- Orda infinita corretta il 27 dicembre 2026 (l'utente era bloccato alle 13 del giorno dopo per un solo zombie incastrato, senza poter dormire): si nasce solo dove il giocatore è raggiungibile (`ZombieAI.reaches`), chi resta fermo lontano riparte da un altro punto (`HordeDirector.regroup`), a un varco chi è davanti smette di cedere il passo (`ZombieAI.elbows`), e quando ne restano cinque o meno il pannello indica il più vicino (`HordeDirector.last`). Prove in `tests/stragglers.test.ts`.
- Grafica a livelli aggiunta il 29 dicembre 2026 (l'utente: «ho visto altri giochi che hanno nei settings la qualità grafica»), vedi README: pulsante nel titolo e in pausa, automatica di partenza. Misure su una scheda simulata via software (`--use-angle=swiftshader`), 800×450: alta circa 800 ms a fotogramma, bassa 173; metà del costo dell'alta sono i campioni. Gli strumenti partono sempre da «alta» (`openGame` in `tools/lib.mjs`), altrimenti un PC carico cambierebbe immagini e misure.
- Copertine rifatte due volte il 29 dicembre 2026 (l'utente: «usare più colori», poi «è poco da marketing»: la prima sembrava un'inquadratura del gioco). Ora sono una locandina: il sopravvissuto spara in primo piano, il colosso contro il sole, l'orda a sinistra, il rifugio a destra. Corpi riscolpiti più fini, luci, cielo, sparo e titolo stanno in `tools/covers/poster.js`; bozze veloci con `node tools/covers/covers.mjs <cartella> 0.6`. Vanno giudicate anche a 280 px di larghezza. Niente insegne al neon: contengono lettere, e CrazyGames ammette solo il titolo. Per l'utente **il sangue non è un problema**: non riproporre di attenuarlo.
- Il nome resta **Lamiera** (deciso dall'utente il 29 dicembre 2026): non riproporre di cambiarlo.
- Scatti corretti il 30 dicembre 2026 (l'utente: «ogni tanto si blocca per qualche frazione di secondo anche in modalità bassa»), vedi README, sezione «No stutter». Tre cause: percorsi degli zombie lenti, icone lette dalla scheda video a gioco fermo, shader e corpi preparati alla prima comparsa. Ora si prepara tutto dietro il caricamento (0,3 secondi in più). Misurato in Chrome senza finestra, grafica bassa: il 99,9% dei fotogrammi entro 17,1 ms (prima 23,6, con punte di 380). L'utente li sentiva «all'inizio»: c'era anche un fermo di 200 ms appena entrati, il primo disegno dell'interfaccia, ora fatto sotto il caricamento. Anche il cambio di livello grafico fermava il gioco per 0,7-1 secondi: ora gli shader nuovi si preparano in sottofondo (`Stage.buildShaders`) e il cambio costa al massimo circa 25 ms; l'automatica arriva al livello giusto in 5 secondi invece di 9 su una scheda lenta simulata (l'utente: «la grafica automatica non deve dare problemi»).
- Primo clic su Costruisci corretto l'1 gennaio 2027 (l'utente, nel QA tool di CrazyGames: «3 secondi di freeze»). **I 3 secondi non si sono mai riprodotti**: in Chrome pulito, con shader mai visti e SDK vero, il fermo era di 50-120 ms. Tolte tutte le cause trovate: audio aperto al primo clic (ora nel caricamento, `AudioEngine.prepare`; è la sola che può durare secondi, perché dipende dal dispositivo), shader del contorno fuori inquadratura, shader mai usati dopo un cambio di livello, pannello mai disegnato davvero. Se ricapita serve una registrazione di Chrome (F12, Performance): `stalls.log` non esiste nelle build pubblicate.
- Registro dei blocchi (30 dicembre 2026): giocando con `npm run dev` ogni fermo oltre 40 ms finisce in `stalls.log`. Se l'utente segnala uno scatto, leggere prima quello. Non inseguire i PC debolissimi: «non è che deve girare su un commodore 64».
- Le missioni non devono dipendere da cose che finiscono: le auto sono 18 in tutto e non si riformano.
- Verso delle porte corretto il 31 dicembre 2026 (l'utente: «ogni tanto si orientano male, spesso se ce ne sono 2 parallele»): bastava un pezzo accanto sull'asse orizzontale per metterle in orizzontale. Ora vince l'asse chiuso da tutti e due i lati, poi i muri contano più degli altri pannelli (`lineScore` in `systems/orientation.ts`). Anteprima e posa chiedono entrambe a `layOrientations`; R con la porta in mano la gira davvero (`BuildMode.byHand`). Prove in `tests/doors.test.ts`.
- I nomi delle armi arrivano a 48 caratteri: `Ui.tooltip` manda a capo anche il titolo. `tools/audit.mjs` ora segnala i testi che escono dal loro riquadro (scene `long…`).
- Primi minuti rifatti il 31 dicembre 2026, guardando il gioco con gli occhi di CrazyGames (l'utente ha approvato tre dei sei punti proposti: prima orda, morte, dettagli). La prima orda arrivava dopo 15,8 minuti, quanto l'intera partita media di Stormcoil: ora c'è l'avanguardia la notte 1 (`HORDES.opening`) e un vagante che viene a cercarti finito il falò (`HORDES.visitor`, `Zombie.hunting`), con cui la guida insegna a colpire. In più: salvataggio al tramonto del giorno 1 (`Checkpoint`), schermata della morte con causa, consiglio e ora da cui si riparte. Un bot col solo martello e senza muri, su 16 mappe: primo inseguimento entro 1,1 minuti (prima da 0,8 a 14,6), avanguardia superata 16 volte su 16 con 28-93 di salute (con cinque zombie scendeva fino a 5). La seconda notte resta com'era: il bot senza rifugio muore quasi sempre.
- **Proposti e non scelti dall'utente**: obiettivi che chiedano muri e porta prima dell'orda, video che apra con l'orda, musica di sottofondo.
- I bot sono rimandati a dopo l'uscita: l'utente ha detto che il gioco «forse è già abbastanza complesso».

### Mai verificato
- Se le missioni fanno davvero tornare: si saprà solo dai dati di CrazyGames.
- Gesti su un touchpad vero (provati solo simulati) e il pizzico su Safari.
- Audio all'ascolto.
- Equilibrio su molti giorni di fila.
- Prestazioni su PC meno potenti veri (la grafica automatica è provata solo su una scheda simulata).
- Schermi oltre i 60 Hz e browser diversi da Chrome.

### Limiti attuali
Un piano solo, solo tastiera e mouse. I due minigiochi si giocano ancora con WASD.

## Prossimi passi proposti

**Niente secondo piano**: il 24 dicembre 2026 l'utente l'ha scartato. Il gioco resta su un piano solo e si migliora lavorando sulle meccaniche che ci sono già.

L'utente ha approvato i punti 1 e 2, ora fatti. Gli altri sono stati proposti in quest'ordine ma non ancora avviati. L'utente dice di non essere bravo a giocare: la difficoltà va misurata con partite simulate, non chiesta a lui.

1. ~~Orde diverse tra loro~~: fatto.
2. ~~Il mattino dopo~~: fatto.
3. **Equilibrio su molti giorni** (l'utente ha detto di aspettare: non iniziarlo senza il suo via): simulare partite lunghe nel dominio e regolare fame, costi e orde. I valori dei nuovi zombie, delle orde e del bottino sono una prima stima.
4. ~~Obiettivi lunghi~~: fatto.
5. **Bot programmati al computer**, dopo l'uscita (idea dell'utente del 26 dicembre 2026, ordine concordato): prima lo studio dei programmi e un bot raccoglitore; poi manutentore, guardia ed esploratore, uno alla volta; infine regole «quando… fai…» per bot e casa, e armi nuove (bombe, lanciafiamme, torretta pesante). Il primo passo, scavi e betoniera, è fatto.
6. Più avanti: **sopravvissuti** via radio e **luoghi da esplorare** (ospedale, caserma, supermercato).

## Come verificare

Prima di dichiarare finito un lavoro:

```
npm run check                                              # lint, test, build
npm run dev                                                # in un altro terminale, serve ai due comandi sotto
node tools/playtest.mjs giorno costruzione svago mouse ordini comandi portatile tutorial vigilia mattino mappa fabbrica cassa tutto partite lingua scavo missioni grafica scatti   # tastiera e mouse simulati, in parallelo
node tools/audit.mjs                                       # testi e riquadri a ogni misura di finestra, in due lingue
npm run build:crazygames; node tools/crazygames.mjs --real # la versione per CrazyGames
node tools/playtest.mjs orda                               # da solo: misura i fotogrammi
npm run shots                                              # poi guarda le immagini in shots/
node tools/figures.mjs shots hero walkers giants           # personaggi da vicino, fronte e retro; senza nomi li fa tutti
```

- Per ogni regola nuova aggiungi un test in `tests/domain.test.ts`; per ogni comando nuovo, un passo in `tools/playtest.mjs`.
- Ogni modifica grafica va guardata negli screenshot, non solo compilata.
- ESLint non controlla la cartella `tools/`.
- Tutti gli scenari insieme sovraccaricano il PC e danno falsi errori: lanciarne al massimo otto alla volta. A volte «a mappa girata W» falliva perché, a PC carico, la visuale stava ancora girando: ora il test aspetta che si fermi. «due clic: di corsa» può ancora fallire sotto carico: ripeterlo da solo.
- Gli script usano il Chrome installato e l'oggetto globale `window.lamiera` (`game`, `view`).
- `tools/stage.mjs` prepara scene già avviate. Con `gear: true` lo zaino è sovraccarico e il personaggio va al 55% della velocità: svuotalo se misuri il movimento.

## Trappole già incontrate

- `InstanceBatch` ignora l'indice della geometria: i piani vanno passati con `toNonIndexed()`, altrimenti non si vedono e non c'è nessun errore.
- Se tutti i test falliscono con `Cannot read properties of undefined (reading 'config')`, il terminale è aperto su `c:\` minuscolo: Vitest si carica due volte. Rientra con `cd C:\progetti\lamiera` (maiuscolo) da PowerShell e rilancia. Da Git Bash succede sempre.
- In `ModelBuilder.at` le rotazioni sono in ordine `YXZ`: con l'ordine predefinito alberi ed erba crescono da un lato solo.
- Il passo della simulazione varia per riempire esattamente il fotogramma: nelle regole usa sempre `dt`, mai "per fotogramma".
- Nei corpi scolpiti `relief` su una stoffa sottile la assottiglia e la buca: le onde di una falda vanno nella sua forma (`drape` in `flare`). Una stoffa più sottile di una cella della maglia sparisce.
- Un arto più sottile di una cella della maglia sparisce: ai corridori mancavano i polsi e le mani volavano staccate. Le parti fini vanno nello strato delle mani (`wrist` in `anatomy.ts`); `tests/figures.test.ts` controlla gli avambracci di tutti i corpi.
- Un corpo nuovo cambia il numero atteso da `FIGURE_COUNT` in `tools/lib.mjs`.
- In costruzione la visuale non deve muoversi da sola, e un trascinamento parte da dove è stato premuto il mouse (`pressX/pressY`), altrimenti si perde il primo muro.
- Un clic colpisce solo se è iniziato sul mondo (`worldPress` in `GameController`), non su un pulsante.
- Due controlli che si danno il cambio nello stesso punto non vanno mai disegnati nello stesso fotogramma: il clic che toglie il primo preme anche il secondo («Salta il tutorial» apriva le missioni).
- Durante l'orda i pulsanti in basso a destra spariscono apposta: mirando lì si aprivano i menu.
- L'orda blocca sonno, svaghi, riparazioni e salvataggio dell'alba finché vive l'ultimo zombie: ogni modifica a movimento, ostacoli o nascita deve garantire che arrivino tutti.
- `Ui` reimposta `globalAlpha` a ogni elemento: una dissolvenza su tutto un gruppo non funziona, va usata una scala o uno spostamento (`MissionFeed.drawPromotion`).
- Nelle schermate, dopo `tabs(...)` rileggi ciò che dipende dalla scheda: un clic può averla appena cambiata. In Invenzioni i pezzi vecchi col tipo nuovo cercavano un modello inesistente e il gioco si bloccava.
- In `main.ts` il fotogramma successivo si prenota prima di `game.frame`: così un errore resta in console ma non ferma il gioco.
- `Ui.covered` confronta la posizione attuale del mouse coi pannelli dell'ultimo fotogramma: quando usava anche la posizione vecchia, a fotogrammi lenti un clic su un pulsante finiva sul mondo.
- `Orders.cancel` azzera le intenzioni: in `steer` va chiamato prima di scriverle, altrimenti si perde un clic durato un solo fotogramma.
- Nel dominio il caso passa sempre da `world.rng`, mai da `Math.random()`: altrimenti i test falliscono ogni tanto senza motivo.
- Per simulare la morte usa `world.combat.hurtPlayer(world, 999)`; azzerare la salute a mano salta le regole.
