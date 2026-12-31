/** All the texts of the game. The keys follow the identifiers of the configuration. */
export const it = {
  item: {
    wood: 'Legno', scrap: 'Rottame', rubble: 'Macerie', soil: 'Terra', sand: 'Sabbia', clay: 'Argilla', stone: 'Pietra', ore: 'Minerale di ferro', cloth: 'Stoffa', plastic: 'Plastica', glass: 'Vetro', electronics: 'Elettronica', chem: 'Reagenti', fuel: 'Benzina', seeds: 'Semi',
    nails: 'Chiodi', rope: 'Corda', brick: 'Mattoni', concrete: 'Calcestruzzo', sheet: 'Lamiera', pipe: 'Tubo', gear: 'Ingranaggio', circuit: 'Circuito', battery: 'Batteria',
    dirtywater: 'Acqua sporca', water: 'Acqua pulita', can: 'Scatoletta', veg: 'Verdura', stew: 'Zuppa calda', coffee: 'Caffè', beans: 'Chicchi di caffè', moonshine: 'Infuso calmante',
    bandage: 'Benda', medkit: 'Kit medico', bolt: 'Dardi', shell: 'Cartucce', map: 'Mappa', marker: 'Segnaposto',
  },
  /** What things that are not consumed are for. */
  itemNote: { rubble: 'Clicca un muro in rovina o un mucchio di pietre.', soil: 'Alza terrapieni e riempie i fossati.', sand: 'Per sacchi, vetro e calcestruzzo.', clay: 'Nella fornace diventa mattoni.', stone: 'Nella betoniera diventa calcestruzzo.', ore: 'Nella fornace diventa rottame.', concrete: 'Per i muri in cemento armato.', map: 'Tienila nello zaino per vedere la minimappa. M la apre grande.', marker: 'Si pianta sulla mappa grande (M).' } as Record<string, string>,
  marker: { flag: 'Punto', home: 'Casa', loot: 'Bottino', danger: 'Pericolo' },
  map: {
    title: 'Mappa', open: 'Apri la mappa (M)', north: 'N', missing: 'Ti serve una mappa: la trovi in Fabbrica', spare: 'Segnaposto: {n}',
    place: 'Clic: pianta un segnaposto', change: 'Clic su un segnaposto: cambia simbolo', remove: 'Clic destro: riprendilo', none: 'Finiti: ne trovi altri in Fabbrica',
    legend: { mine: 'Costruito da te', ruin: 'Rovine', tree: 'Alberi', wreck: 'Auto, casse, rottami', road: 'Strada' },
  },
  recipe: { glassand: 'Vetro dalla sabbia', smelt: 'Ferro dal minerale', concretex: 'Calcestruzzo grezzo', soup: 'Zuppa di scatoletta', sheetx: 'Lamiera in serie', pyrolysis: 'Benzina dalla plastica', biofuel: 'Biocarburante', moonshine: 'Infuso calmante' },
  station: { campfire: 'Fuoco', workbench: 'Banco da lavoro', forge: 'Fornace', ebench: 'Banco elettronico', chem: 'Banco chimico', mixer: 'Betoniera' },
  category: { build: 'Struttura', defense: 'Difesa', power: 'Energia', living: 'Vita', work: 'Officina', leisure: 'Svago', decor: 'Arredo' },
  structure: {
    woodwall: ['Muro di assi', 'Costa poco e si alza in fretta. Il fuoco di mille rifugi.'], scrapwall: ['Muro di lamiera', 'Ondulata, bullonata, rumorosa sotto i pugni. Regge.'],
    earthwall: ['Terrapieno', 'Terra battuta tra due file di pali. Costa solo fatica.'], sandbags: ['Sacchi di sabbia', 'Bassi: ci si spara sopra. Non chiudono una stanza.'], newbrick: ['Muro di mattoni', 'Argilla cotta e pazienza. Sembra una casa.'],
    concretewall: ['Muro di macerie', 'Sassi e malta. Robusto, se le macerie bastano.'], reinforced: ['Cemento armato', 'Il muro definitivo. Serve la betoniera.'], tirewall: ['Muro di pneumatici', 'Gomma e terra: i colpi rimbalzano.'], carwall: ['Muro di carcasse', 'Auto pressate una sull’altra.'],
    glasswall: ['Vetrata di recupero', 'Bella luce, poca difesa. Fa bene all’umore.'], loophole: ['Feritoia', 'Un muro da cui si può sparare.'], railing: ['Staccionata', 'Bassa: ci si spara sopra. Non chiude una stanza.'],
    wooddoor: ['Porta di legno', 'Si apre da sola quando arrivi, solo a te.'], metaldoor: ['Porta blindata', 'Il punto debole che non è più debole.'],
    woodfloor: ['Pavimento di assi', 'Finalmente non più fango.'], metalfloor: ['Pavimento di metallo', 'Freddo e indistruttibile.'], tilefloor: ['Piastrelle', 'Quasi una casa vera.'], rug: ['Tappeto', 'Tiene insieme la stanza.'],
    scraproof: ['Tetto di lamiera', 'Al coperto la pioggia diventa un bel suono.'], woodroof: ['Tetto di assi', 'Va posato vicino a un muro.'],
    trench: ['Fossato', 'Rallenta chi lo attraversa. Riempilo d’acqua, o di benzina e poi dagli fuoco. Un pavimento sopra fa da ponte.'],
    spikes: ['Pali appuntiti', 'Feriscono e rallentano. Si consumano.'], barbedwire: ['Filo spinato', 'Ferisce poco, trattiene molto.'], mine: ['Mina artigianale', 'Una volta sola, ma indimenticabile.'],
    sawtrap: ['Lama a scomparsa', 'Serve corrente. Non serve altro.'], shockfence: ['Recinto elettrico', 'Paralizza chi lo attraversa.'], turret: ['Torretta sparachiodi', 'Va alimentata e caricata di chiodi. Rumorosa.'],
    ballista: ['Balestra da postazione', 'Automatica, silenziosa, senza corrente. Usa dardi.'], spotlight: ['Faro', 'Illumina a giorno il cortile.'], lure: ['Esca sonora', 'Urla per te. Mettila lontano da casa.'],
    generator: ['Generatore', '120 W a benzina. Il rumore attira i morti.'], solar: ['Pannello solare', '45 W, solo di giorno, in silenzio.'], windmill: ['Pala eolica', '28 W finché tira vento.'], batterybank: ['Batterie', 'Mettono da parte la corrente per la notte.'], pole: ['Palo elettrico', 'Porta la corrente più lontano.'],
    campfire: ['Falò', 'Scalda, cuoce, tiene compagnia. Va nutrito a legna.'], stove: ['Stufa', 'Cucina al chiuso e brucia lentamente.'], bedroll: ['Sacco a pelo', 'Meglio della terra nuda.'], bed: ['Letto', 'Dormirci è quasi un ricordo.'],
    raincollector: ['Raccogli pioggia', 'Si riempie quando piove, se sta all’aperto.'], well: ['Pozzo a pompa', 'Acqua sporca, ma sempre.'], purifier: ['Depuratore', 'Versa acqua sporca, raccogli acqua pulita.'], planter: ['Orto', 'Semi, acqua e pazienza.'],
    crate: ['Cassa', 'Costruisci e fabbrichi con ciò che contiene, finché resti nella sua area.'], locker: ['Armadio blindato', 'Il doppio dello spazio, il triplo della pace.'], cart: ['Carretto', 'Trainalo: ciò che pesa ci finisce dentro. Schivando lo molli.'],
    workbench: ['Banco da lavoro', 'Lamiere, tubi, dardi e pezzi d’arma migliori.'], forge: ['Fornace', 'Ingranaggi, vetro, lamiera in serie.'], ebench: ['Banco elettronico', 'Circuiti e batterie.'], chembench: ['Banco chimico', 'Cartucce, medicine, benzina. E un infuso per i nervi.'], mixer: ['Betoniera', 'Sabbia, pietra, acqua e corrente: calcestruzzo.'],
    radio: ['Radio', 'Musica finché c’è corrente. Annuncia anche le orde.'], computer: ['Computer', 'C’è ancora un gioco installato.'], arcade: ['Cabinato', 'Un gettone eterno. Attira sguardi e non solo.'], guitar: ['Chitarra', 'Tre accordi e la verità.'],
    couch: ['Divano', 'Sedersi senza guardare la porta.'], bookshelf: ['Libreria', 'Storie di quando il mondo era intero.'], punchbag: ['Sacco da boxe', 'Loro non restituiscono i colpi.'], dartboard: ['Freccette', 'Sempre centro, a memoria.'],
    bbq: ['Griglia', 'Domenica, se fosse ancora domenica.'], telescope: ['Telescopio', 'Di notte, le stelle non sono cambiate.'], hottub: ['Vasca idromassaggio', 'Pneumatici, telo e una pompa. Lusso assoluto.'],
    lamp: ['Lampada', 'Luce calda dove serve.'], firebarrel: ['Bidone acceso', 'Luce e calore da cortile.'], stringlights: ['Lucine', 'Non servono a niente. Servono moltissimo.'], neon: ['Insegna al neon', 'Il rifugio ha un nome.'], table: ['Tavolo', 'Per mangiare seduti.'], chair: ['Sedia', 'Una in più, non si sa mai.'],
    pottedplant: ['Pianta in vaso', 'Qualcosa che cresce.'], flag: ['Bandiera', 'Qui ci sta qualcuno.'], gnome: ['Nano da giardino', 'Sopravvissuto anche lui.'], trophy: ['Trofeo', 'Di pessimo gusto. Funziona.'],
    throne: ['Trono di lamiera', 'Chi resiste comanda. Almeno qui dentro.'], discoball: ['Palla da discoteca', 'Dopo l’orda si balla.'], aquarium: ['Acquario', 'Due pesci rossi. Nessuno sa come.'], phoenix: ['Fenice di rottami', 'Bruciata, piegata, ancora in piedi.'],
    brickwall: ['Muro in rovina', ''], ruinwindow: ['Finestra sbarrata', ''], olddoor: ['Vecchia porta', ''], ruinfloor: ['Vecchio pavimento', ''],
  } as Record<string, [string, string]>,
  slot: { head: 'Testa', handle: 'Manico', mod: 'Modifica', core: 'Meccanismo', stock: 'Calcio' },
  blueprint: { melee: 'Da mischia e attrezzi', ranged: 'A distanza' },
  part: {
    hammer: 'Martello', axe: 'Ascia', crowbar: 'Piede di porco', pick: 'Piccone', shovel: 'Pala', machete: 'Machete', spikes: 'Mazza chiodata', mace: 'Maglio', sawblade: 'Sega circolare', sign: 'Cartello stradale',
    stick: 'Bastone', bat: 'Mazza da baseball', longpole: 'Pertica', rebar: 'Tondino', pipegrip: 'Tubo impugnato',
    none: 'Niente', tape: 'Nastro', barbs: 'Filo spinato', ballast: 'Zavorra', torch: 'Straccio infuocato', tesla: 'Bobina elettrica', engine: 'Motorino',
    crossbow: 'Balestra', nailer: 'Sparachiodi', scattergun: 'Doppietta di tubi', coilgun: 'Fucile a bobine', woodstock: 'Legno', frame: 'Telaio', padded: 'Imbottito',
    bare: 'Niente', scope: 'Mirino', silencer: 'Silenziatore', drum: 'Caricatore a tamburo', incendiary: 'Innesco incendiario',
  } as Record<string, string>,
  /** Tail of the name: "Axe" + "long" + "flaming". In Italian they do not vary with gender. */
  suffix: {
    stick: '', bat: ' da battaglia', longpole: ' su pertica', rebar: ' in tondino', pipegrip: ' su tubo', none: '', tape: ' con nastro', barbs: ' con filo spinato', ballast: ' con zavorra', torch: ' di fuoco', tesla: ' ad alta tensione', engine: ' a motore',
    woodstock: '', frame: ' col telaio', padded: ' di precisione', bare: '', scope: ' con mirino', silencer: ' col silenziatore', drum: ' a tamburo', incendiary: ' di fuoco',
  } as Record<string, string>,
  stat: { damage: 'Danno', speed: 'Velocità', reach: 'Portata', knockback: 'Spinta', durability: 'Durata', chop: 'Legno', smash: 'Pietra', salvage: 'Metallo', accuracy: 'Precisione', noise: 'Rumore', burn: 'Brucia', shock: 'Folgora', build: 'Permette di costruire', dig: 'Permette di scavare', ammo: 'Munizioni' },
  vital: { health: 'Salute', hunger: 'Fame', thirst: 'Sete', energy: 'Energia', morale: 'Morale' },
  tier: { inspired: 'Ispirato', steady: 'Lucido', shaken: 'Scosso', broken: 'A pezzi' },
  prompt: {
    open: 'Apri', cook: 'Cucina', craft: 'Fabbrica', sleep: 'Dormi', refuel: 'Aggiungi benzina', addwood: 'Aggiungi legna', turnon: 'Accendi', turnoff: 'Spegni', collect: 'Raccogli', pour: 'Versa acqua sporca',
    harvest: 'Raccogli verdura', sow: 'Semina', water: 'Annaffia', load: 'Carica munizioni', pick: 'Raccogli', search: 'Perquisisci', salvage: 'Smonta', tow: 'Traina', flood: 'Versa acqua sporca', soak: 'Versa benzina', ignite: 'Dai fuoco',
    'do.computer': 'Gioca al computer', 'do.arcade': 'Gioca al cabinato', 'do.guitar': 'Suona', 'do.couch': 'Rilassati', 'do.book': 'Leggi', 'do.punchbag': 'Allenati', 'do.darts': 'Tira a freccette', 'do.bbq': 'Griglia qualcosa', 'do.stars': 'Guarda le stelle', 'do.hottub': 'Fai il bagno',
  } as Record<string, string>,
  status: { burning: 'Acceso, ancora {n} s', out: 'Spento: serve legna', fuel: 'Benzina per {n} s', nofuel: 'Senza benzina', charge: 'Carica {n}%', stored: '{n} di {max}', fallow: 'Da seminare', growing: 'Cresce: {n}%', dry: 'Ha sete: {n}%', ammo: 'Munizioni {n} di {max}', nopower: 'Corrente insufficiente', flooded: 'Acqua {n}%', primed: 'Benzina {n}%: pronto', nogrid: 'Fuori portata: serve un palo elettrico' } as Record<string, string>,
  node: { tree: 'Albero secco', pine: 'Pino', stump: 'Ceppo', branches: 'Rami', scrapheap: 'Rottami', shrub: 'Bacche', rubble: 'Macerie', slab: 'Lastra crollata', car: 'Auto', van: 'Furgone', barrel: 'Bidone', tires: 'Pneumatici', trash: 'Spazzatura', crate: 'Cassa', pallet: 'Pallet', cabinet: 'Mobile', oldfridge: 'Frigorifero', locker: 'Armadietto', medcabinet: 'Armadio medico', vending: 'Distributore', oldtv: 'Televisore', pump: 'Pompa di benzina', lamppost: 'Lampione', roadsign: 'Cartello', digdirt: 'Scavo segnato', diggrass: 'Scavo segnato', spoils: 'Zaino dei caduti', trove: 'Cassetta di ferro' } as Record<string, string>,
  /** What the area drawn on the ground means. */
  area: {
    store: 'Qui usi i materiali che contiene', craft: 'Qui dentro puoi usarlo', shoot: 'Spara a chi entra qui', blast: 'Colpisce tutto ciò che è qui', power: 'Dà corrente a ciò che è qui', mood: 'Qui il morale sale',
    noise: 'Attira gli zombie fin da qui', light: 'Fin qui arriva la luce', beauty: 'Qui il morale cala più piano',
  },
  problem: { far: 'Troppo lontano', occupied: 'Spazio occupato', cost: 'Mancano materiali', hammer: 'Serve un martello', shovel: 'Serve una pala: si fa in Fabbrica, Invenzioni', hard: 'Terreno troppo duro: niente asfalto o cemento', dug: 'Un fossato non si sposta: riempilo', tired: 'Troppo stanco per scavare: riposati', support: 'Serve un muro vicino', you: 'C’è qualcuno in mezzo', ruin: 'Le rovine non si spostano: smontale', horde: 'Non durante un’orda', gears: 'Dentro ci sono attrezzi che non ti stanno: prima fai posto' },
  objective: {
    wood: ['Raccogli legno', 'Clicca i rami, poi gli alberi: ci va da solo'], scrap: ['Raccogli rottame', 'Cumuli di ferro lungo la strada'], hammer: ['Inventa un martello', 'Fabbrica, poi Invenzioni: testa più manico'], campfire: ['Accendi un falò', 'Costruisci, scheda Vita'],
    bed: ['Stendi un sacco a pelo', 'Serve stoffa: cerca nella spazzatura e nei mobili'], loot: ['Perquisisci tre contenitori', 'Clicca auto, mobili e casse'], workbench: ['Costruisci un banco da lavoro', 'Scheda Officina'], spikes: ['Pianta quattro pali appuntiti', 'Mettili dove i morti devono passare'],
    crossbow: ['Costruisci un’arma a distanza', 'Fabbrica, Invenzioni, A distanza'], horde: ['Sopravvivi a un’orda', 'Arrivano alle 22. Ripara, chiudi, resisti'], fun: ['Concediti uno svago', 'Chitarra, freccette, un libro: scheda Svago'], water: ['Raccogli la pioggia', 'Scheda Vita'],
    garden: ['Coltiva due orti', 'I semi si trovano nei cespugli'], generator: ['Porta la corrente', 'Ingranaggi dalla fornace o dai furgoni'], radio: ['Costruisci una radio', 'La casa torna a suonare'], computer: ['Costruisci un computer', 'Circuiti dal banco elettronico'], turret: ['Monta una torretta', 'Corrente più chiodi'], jacuzzi: ['Il lusso supremo', 'Una vasca idromassaggio nell’apocalisse'],
    trench: ['Scava otto fossati', 'Serve una pala. Poi Costruisci, scheda Difesa'], cart: ['Costruisci un carretto', 'Scheda Vita. Porta ciò che pesa'], bunker: ['Otto muri in cemento armato', 'Betoniera, sabbia, pietra e acqua'],
    feast: ['Cucina otto zuppe', 'Verdura o scatolette, più acqua pulita'], arsenal: ['Quattro torrette in batteria', 'Corrente per tutte e casse di chiodi'], hunter: ['Duecento morti abbattuti', 'Contano anche trappole e torrette'], flawless: ['Un’orda senza perdite', 'Difendi il rifugio: niente deve cadere'],
    lights: ['Dodici luci di festa', 'Scheda Arredo. La casa se lo merita'], colossus: ['Abbatti il colosso', 'Dalla notte 10. Fuoco, mine, colpi pesanti'], veteran: ['Arriva al giorno 20', 'Un’alba dopo l’altra'], fortress: ['La fortezza', 'Altre tre orde senza perdere un pezzo'],
  } as Record<string, [string, string]>,
  /** The missions of the real day and week. `{n}`: how many times. */
  mission: {
    search: ['Perquisisci {n} contenitori', 'Cliccali: auto, casse, mobili, bidoni'], trees: ['Abbatti {n} alberi', 'Clic destro su un albero: fa tutto da solo'], scrap: ['Raccogli {n} rottami', 'Da cumuli di ferro, bidoni e auto'], forage: ['Raccogli {n} cespugli di bacche', 'Cliccali: danno verdura e semi'],
    craft: ['Fabbrica qualcosa {n} volte', 'Qualsiasi ricetta va bene: ingranaggio in basso a destra'], eat: ['Mangia, bevi o curati {n} volte', 'Dalla barra in basso o dallo zaino'], relax: ['Svagati {n} volte', 'Clicca una chitarra, un divano, una libreria'],
    hunt: ['Uccidi {n} zombie con le tue armi', 'Quelli uccisi da trappole e torrette non contano'], cook: ['Cucina {n} zuppe o caffè', 'Al falò o alla stufa'], build: ['Costruisci {n} pezzi', 'Muri, pavimenti, mobili: vale tutto'], wrecker: ['Smonta {n} cose abbandonate', 'Bidoni, pneumatici, spazzatura, bancali, auto'],
    fortify: ['Costruisci {n} muri o porte', 'Martello in basso a destra, scheda Struttura'], loot: ['Raccogli {n} mucchi degli zombie', 'Restano a terra dopo un’orda: cliccali'], dig: ['Scava {n} caselle di fossato', 'Serve una pala. Poi Costruisci, scheda Difesa'], harvest: ['Raccogli {n} verdure', 'Dagli orti o dai cespugli'],
    days: ['Sopravvivi a {n} notti', 'Conta ogni alba. Dormendo arriva prima'], slaughter: ['Uccidi {n} zombie', 'Con armi, trappole o torrette: vale tutto'], horde: ['Respingi un’orda', 'Arriva ogni due notti, alle 22: uccidili tutti'], traps: ['Uccidi {n} zombie con le trappole', 'Pali, filo spinato, mine, seghe, fossati in fiamme'],
    turrets: ['Uccidi {n} zombie con le torrette', 'Tienile cariche di munizioni'], fire: ['Brucia {n} zombie nei fossati', 'Versa la benzina, poi dai fuoco'], flawless: ['Respingi un’orda senza perdite', 'Niente distrutto, con almeno una dozzina di muri in piedi'],
    sets: ['Completa le missioni di {n} giorni', 'Tutte e tre in un giorno; anche non di fila'], weekHordes: ['Respingi {n} orde', 'Ne arriva una ogni due notti di gioco'], weekKills: ['Uccidi {n} zombie', 'Con armi, trappole o torrette'], weekSearch: ['Perquisisci {n} contenitori', 'Più lontano vai, più ne trovi'], weekBuild: ['Costruisci {n} pezzi', 'Muri, pavimenti, mobili: vale tutto'], weekDays: ['Sopravvivi a {n} notti', 'Conta ogni alba, in qualsiasi partita'],
  } as Record<string, [string, string]>,
  rank: { stray: 'Randagio', rummager: 'Rovistatore', scrapper: 'Rottamaio', carpenter: 'Carpentiere', sentinel: 'Sentinella', veteran: 'Veterano', foreman: 'Capomastro', commander: 'Comandante', legend: 'Leggenda', sovereign: 'Sovrano di lamiera' } as Record<string, string>,
  medal: {
    slayer: ['Sterminatore', 'Zombie uccisi'], brawler: ['A mani sporche', 'Uccisi con le tue armi'], trapper: ['Trappolatore', 'Uccisi da trappole e torrette'], bastion: ['Bastione', 'Orde respinte'], survivor: ['Superstite', 'Notti superate'],
    builder: ['Costruttore', 'Pezzi costruiti'], explorer: ['Esploratore', 'Contenitori perquisiti'], lumberjack: ['Boscaiolo', 'Alberi abbattuti'], cook: ['Cuoco da campo', 'Zuppe e caffè'], dreamer: ['Bella vita', 'Volte che ti sei svagato'],
  } as Record<string, [string, string]>,
  career: { points: '+{n} PE', reward: 'Una cassa a sorpresa', next: 'Al grado {name}:', promoted: 'NUOVO GRADO', gift: 'C’è una cassa per te: aprila dalle missioni', crate: 'La cassa del tuo grado', medals: 'Medaglie', tiers: ['Bronzo', 'Argento', 'Oro'] },
  missions: {
    title: 'Missioni', today: 'Missioni di oggi', renews: 'Nuove tra {h} h', swap: 'Cambia', swapHint: 'Una al giorno: ne arriva un’altra, da capo', crate: 'La cassa di oggi', ready: 'Cassa da aprire', claim: 'Apri la cassa', taken: 'Aperta. Ci vediamo domani', missing: 'Missioni che mancano: {n}', claimed: 'I rifornimenti sono nello zaino',
    path: 'Il percorso delle casse', numbered: 'Cassa {n}', wonder: 'Che cosa ci sarà dentro?', lucky: 'Che fortuna! Era una cassa ricca', lastRich: 'La settima è una cassa ricca', patient: 'Ti aspetta, anche se salti un giorno', week: 'Missione della settimana', noHurry: 'Non scade', nextWeek: 'La prossima arriva lunedì', prize: 'In premio', richCrate: 'Cassa ricca', prizeHint: 'Poi si costruisce dalla scheda Arredo, in ogni partita',
    allDone: 'Missioni di oggi finite: apri la cassa', won: 'Premio della settimana: {name}', weekDone: 'Missione della settimana compiuta',
  },
  tutorial: { strike: ['Arriva uno zombie', 'Clic destro su di lui: lo attacchi'] as [string, string], skip: 'Salta il tutorial', left: 'Clic sinistro', right: 'Clic destro', twice: 'Doppio clic destro: corri', done: 'ORA SAI COME SI FA' },
  message: {
    hordeForecast: 'Stanotte: {name}, da {side}', hordeIntel: 'La radio: {list}', hordeSoon: 'Mancano {hours} ore. Arrivano da {side}', hordeStart: 'ORDA DA {side}: {size} MORTI', hordeEnd: 'Orda respinta. Respira.', unreachable: 'Da qui non ci arrivo', spoils: 'I caduti hanno lasciato qualcosa: {n} mucchi da raccogliere', mended: 'Riparato tutto: {n} pezzi', mendedSome: 'Riparati {n} pezzi, {left} aspettano altri materiali', dawn: 'Giorno {day}', gearBroken: '{name} si è rotto', objective: 'Fatto: {name}',
    rain: 'Comincia a piovere', fog: 'Sale la nebbia', clear: 'Il cielo si apre', activity: 'Morale +{gain}', saved: 'Partita salvata', saveWaits: 'L’orda non è finita: si salva appena la respingi', saveFailed: 'Salvataggio non riuscito: la memoria del browser è piena o bloccata', empty: 'Non ne hai', dry: 'Munizioni finite: servono {ammo}', interrupted: 'Qualcuno si avvicina!', overweight: 'Zaino troppo pesante: rallenti', full: 'Hai già sei attrezzi', crateFull: 'Qui non ci stanno altri attrezzi', torch: 'Torcia', screamer: 'Un urlatore ti ha visto', assembled: 'Creato: {name}',
  } as Record<string, string>,
  side: { north: 'NORD', south: 'SUD', east: 'EST', west: 'OVEST', northeast: 'NORD-EST', northwest: 'NORD-OVEST', southeast: 'SUD-EST', southwest: 'SUD-OVEST' } as Record<string, string>,
  /** Who or what killed the player, and how to do better next time. */
  death: {
    walker: ['Ti ha preso un vagante', 'È lento: colpisci, fai un passo indietro, colpisci ancora'], runner: ['Ti ha preso un corridore', 'È veloce ma fragile: aspettalo fermo, con l’arma in mano'], screamer: ['Ti ha preso un urlatore', 'Abbattilo per primo: il suo grido chiama gli altri'],
    brute: ['Ti ha steso un bruto', 'Colpisce forte ma è lento: Spazio per schivare, poi rispondi'], saboteur: ['Ti ha preso un sabotatore', 'Cerca le macchine accese: aspettalo lì'], bloated: ['Ti è scoppiato addosso un gonfio', 'Colpiscilo da lontano, o stagli alla larga'],
    colossus: ['Ti ha schiacciato il colosso', 'Servono fuoco, mine o colpi pesanti, mai da vicino'], fire: ['Sei morto tra le fiamme', 'Un fossato acceso brucia anche te: mettici sopra un pavimento'], blast: ['Ti ha preso un’esplosione', 'Le mine non guardano in faccia nessuno: tieniti lontano'],
    hunger: ['Sei morto di fame', 'Bacche e scatolette: si mangia dalla barra in basso'], thirst: ['Sei morto di sete', 'Un raccoglitore di pioggia e un falò danno acqua pulita'], energy: ['Sei crollato dal sonno', 'Un sacco a pelo basta: dormi quando l’energia è bassa'], wounds: ['Le ferite erano troppe', 'Bende e medikit si usano dalla barra in basso'],
  } as Record<string, [string, string]>,
  hordeKind: {
    vanguard: ['Avanguardia', 'Pochi e lenti. Il grosso arriva domani notte'],
    normal: ['Orda', 'Un po’ di tutto. Muri sani, trappole cariche'], swift: ['Branco di corridori', 'Veloci ma fragili: rallentali con filo e pali'], fog: ['Orda nella nebbia', 'Le torrette vedono poco: contano muri e trappole'],
    pincer: ['Attacco a tenaglia', 'Da due lati opposti: non sguarnire il retro'], colossus: ['Il colosso', 'Corazzato: servono fuoco, mine o colpi pesanti'],
  } as Record<string, [string, string]>,
  zombie: {
    walker: ['vagante', 'vaganti'], runner: ['corridore', 'corridori'], screamer: ['urlatore', 'urlatori'], brute: ['bruto', 'bruti'],
    saboteur: ['sabotatore', 'sabotatori'], bloated: ['gonfio', 'gonfi'], colossus: ['colosso', 'colossi'],
  } as Record<string, [string, string]>,
  /** What can be done to something already built. */
  handling: { relocate: 'Sposta', rotate: 'Ruota', repair: 'Ripara', dismantle: 'Smonta', refill: 'Riempi' },
  layer: { body: 'Oggetto', floor: 'Pavimento', roof: 'Tetto' },
  /** Outcomes of the general repair. */
  mend: { hammer: 'Serve un martello', horde: 'Non durante un’orda', intact: 'Niente da riparare', cost: 'Mancano i materiali per riparare' },
  report: {
    title: 'IL MATTINO DOPO', night: 'Notte {day} · {name} · {size} morti', slain: 'Abbattuti', absorbed: 'Danni fermati', lost: 'Distrutti', you: 'Tu', bursts: 'Scoppio dei {name}', nobody: 'Nessuno', untouched: 'Non sono arrivati ai muri', nothing: 'Niente. È rimasto tutto in piedi',
    flawless: 'Nemmeno un pezzo perso', held: 'Qualche perdita, ma ha retto', battered: 'Il rifugio ha sofferto', hurt: 'Salute persa: {n}', unhurt: 'Nemmeno un graffio', spoils: 'Mucchi lasciati dai caduti: {n}. Si raccolgono con un clic', noSpoils: 'I caduti non avevano niente',
    damaged: 'Da riparare: {n} pezzi', close: 'Al lavoro',
  },
  quality: { low: 'bassa', medium: 'media', high: 'alta' },
  ui: {
    title: 'LAMIERA', language: 'Lingua: Italiano', graphics: 'Grafica: {level}', graphicsAuto: 'Grafica: auto ({level})', tagline: 'Costruisci. Resisti. Goditi la serata.', newGame: 'Nuova partita', newGameHint: 'Si salva da sola a ogni alba', slotInfo: '{kills} abbattuti · salvata il {when}', slotResume: '{kills} abbattuti · riprendi da dove eri', erase: 'Cancella', eraseSure: 'Sicuro?', toTitle: 'Torna al titolo', toTitleSure: 'Perdi tutto dall’ultimo salvataggio?', day: 'Giorno {n}', horde: 'Orda tra {h} h', hordeNow: 'ORDA IN CORSO', hordeSize: 'circa {n}', hordeCount: 'in {n}', hordeLast: 'Il più vicino · {m} m', hordeLastHint: 'Segui la freccia: finché resta, l’orda non finisce', hordeLeft: 'ancora {n}', askRadio: 'Ascolta una radio accesa per sapere chi arriva', and: ' E ', noise: 'Rumore', power: 'Energia {a}/{b} W',
    sheltered: 'Al riparo', indoors: 'Al chiuso', outdoors: 'All’aperto', build: 'Costruisci', craft: 'Fabbrica', bag: 'Zaino', help: 'Pausa, comandi, lingua', recipes: 'Ricette', invent: 'Invenzioni', make: 'Fabbrica', assemble: 'Costruisci', needs: 'Serve: {s}', weight: '{a} / {b} kg', gears: 'Attrezzi e armi',
    takenFrom: 'Presi da: {list}', away: '{item}: {n} in {store}, a {m} caselle. Avvicinati', held: '{store}: {n}', heldFar: '{store} a {m} caselle: {n}, fuori portata', tiles: 'a {m} caselle',
    area: 'Raggio {n} caselle', inside: 'Adesso sei dentro', outside: 'Adesso sei fuori', supply: 'Zona azzurra: qui si attacca alla corrente', noSupply: 'Nessuna corrente vicina a cui attaccarsi', storeHint: 'Entro {n} caselle costruisci e fabbrichi anche con ciò che è qui dentro',
    use: 'Clic: usa', drop: 'Clic destro: butta', move: 'Clic: sposta · Destro: tutto', deposit: 'Deposita i materiali', dead: 'NON CE L’HAI FATTA', deadStats: 'Giorno {day} · {kills} morti abbattuti', exposed: 'Prima del buio chiuditi tra muri e una porta, con i pali fuori', retry: 'Riprova', retryFrom: 'Riparti dal giorno {day}, ore {time}', retryAnew: 'Si ricomincia da capo', place: 'Clic: costruisci', dragHint: 'Trascina per una fila', digHint: 'Trascina dove scavare', undigHint: 'Ripassa su uno scavo segnato per toglierlo', unhitch: 'Molla qui', turnLater: 'Si attacca da solo ai muri vicini', mendAll: 'Ripara tutto (T)', dropClick: 'Clic: posa qui', carry: 'Clic destro: cammina', cancel: 'Annulla', turnView: 'Gira la visuale', gains: 'Smontando recuperi', pickHint: 'Clicca una cosa costruita per spostarla, ruotarla o smontarla', buildHelp: 'Come si fa', buildNew: 'Per costruire: clicca un pezzo qui a sinistra, poi il terreno.', buildOld: 'Per cambiare ciò che c’è già: cliccalo e scegli dal menu.',
    fists: 'Mani nude', interest: 'voglia {n}%', sleeping: 'Stai dormendo. Muoviti per svegliarti', queue: 'In lavorazione', score: 'Punti {n}', essentials: 'I comandi', optional: 'Facoltativi: basta cliccare', minigameExit: 'Clic destro o Q: esci', paused: 'Pausa', snake: 'SERPE.EXE', breaker: 'SFONDAMURI', arrows: 'WASD per muoverti', volume: 'Volume', effect: 'Effetto', beauty: 'Bellezza', watts: '{n} W', hp: 'Resistenza {n}', close: 'Chiudi', bootFailed: 'Il gioco non è riuscito a partire. Ricarica la pagina per riprovare.', click: 'Clic per continuare',
  },
  /** The controls you really need. */
  controls: [['Destro', 'Vai lì, usa o attacca ciò che clicchi'], ['Destro ×2', 'Vacci di corsa'], ['Sinistro', 'Usa, o colpisci verso il mouse'], ['Spazio', 'Schivata'], ['F', 'Torcia'], ['Rotella', 'Zoom; o due dita sul touchpad'], ['P', 'Pausa e comandi']] as [string, string][],
  /** Optional keys: each already has its own button. */
  shortcuts: [['WASD', 'Cammina; con Maiusc corri'], ['E  /  G', 'Usa ciò che hai accanto'], ['1 – 6', 'Impugna'], ['7  8  9', 'Mangia, bevi, curati'], ['B  C  I', 'Costruisci, fabbrica, zaino'], ['M', 'Mappa e segnaposto'], ['T', 'Ripara tutto il rifugio'], ['Z  X', 'Gira la visuale, o rotella premuta'], ['V  R  Canc', 'Costruendo: sposta, ruota, smonta']] as [string, string][],
};

/** The shape of the texts: every other language must fill all of it. */
export type Dictionary = typeof it;
