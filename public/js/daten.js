'use strict';


  const TAU = Math.PI * 2;
  const LT = 3;
  const WORLD_W = 1800;
  const WORLD_H = 1200;
  const STORAGE_KEY = 'kettenreaktion_save_v5';

  // --- SPRACHEN (DE / EN / ES / FR) ---
  const I18N = {
    de: {
      title: 'Playpanzer',
      subtitle: 'Top-Down Panzer-Arcade',
      tabPlay: 'Einsatz',
      tabHangar: 'Hangar',
      tabSettings: 'Einstellungen',
      loading: 'Lädt',
      refueling: 'Panzer werden betankt',
      tips: [
        'Ziele nah an einen Gegner, dann rastet der Turm ein.',
        'Wenige, aber 15 verschiedene Bot-Typen greifen an.',
        'In Büschen sehen dich Gegner nicht, bis du schießt.',
        'Neue Panzer gibt es im Hangar, Tarnungen in der Werkstatt.'
      ],
      modes: {
        survival: ['Überleben', 'Wellen, Bosse alle 5 Wellen & Perks'],
        bossrush: ['Boss-Rush', 'Sofortige Boss-Duelle & Belohnungen'],
      },
      categories: {
        recon:   'Leichte Aufklärer',
        medium:  'Mittlere Kampfpanzer',
        heavy:   'Schwere Kolosse',
        special: 'Spezial & Artillerie'
      },
      weapons: {
        std:    'Standard',
        rapid:  'Schnellfeuer',
        spread: 'Streu',
        blast:  'Blast/Plasma',
        rail:   'Railgun',
        mortar: 'Mörser-Salve'
      },
      camos: {
        standard: 'Standard',
        nato:     'NATO Wald',
        desert:   'Wüste',
        arctic:   'Arktis',
        urban:    'Urban',
        carbon:   'Nacht/Carbon',
        flame:    'Flamme',
        hex:      'Hex-Tarnung'
      },
      selectedTank: 'Aktiver Panzer',
      highscore: 'Bestwert',
      credits: 'Schrott',
      unlock: 'Freischalten',
      unlockAllTest: 'Test: Alle Panzer & Tarnungen frei',
      needCredits: 'Nicht genug Schrott',
      controls: 'WASD / Pfeile: Fahren · Maus: Zielen & Schießen · P / ESC: Pause',
      statHp: 'HP', statSpd: 'Tempo', statDmg: 'Schaden', statRoF: 'Feuerrate',
      languageLabel: 'Sprache', cameraLabel: 'Standard-Kamera', camTop: 'Top-Down', camFps: 'Ego (FPS)',
      soundLabel: 'Soundeffekte', soundOn: 'Ein', soundOff: 'Aus',
      resetScore: 'Fortschritt zurücksetzen',
      hudWave: 'WELLE', hudTime: 'ZEIT', hudBots: 'BOTS', hudScore: 'PUNKTE', hudChain: 'KETTE',
      perkTitle: 'Welle geschafft!', perkSub: 'Wähle ein stapelbares Upgrade:',
      perks: {
        rof:    { n: 'Schnelllader',   d: '+20% Feuerrate' },
        spd:    { n: 'Turbomotor',     d: '+15% Tempo' },
        hp:     { n: 'Reaktivpanzer',  d: '+30 Max HP & Heilung' },
        double: { n: 'Doppellauf',     d: '+1 Projektil' },
        boom:   { n: 'Thermit-Ladung', d: '+25% Blast-Radius' },
        vamp:   { n: 'Vampir-Munition',d: '+3 HP pro Treffer' }
      },
      pauseTitle: 'Pause', resume: 'Weiterspielen', restart: 'Neu starten', mainMenu: 'Hauptmenü',
      gameOverTitle: 'Einsatz beendet', waveReached: 'Welle', scoreLabel: 'Punkte', creditsEarned: 'Schrott',
      bossIncoming: 'BOSS-ALARM!'
    },
    en: {
      title: 'Playpanzer',
      subtitle: 'Top-Down Tank Arcade',
      tabPlay: 'Battle', tabHangar: 'Hangar', tabSettings: 'Settings',
      loading: 'Loading', refueling: 'Refueling tanks',
      tips: [
        'Aim near an enemy and the turret locks on.',
        'Fewer active bots, but 15 distinct enemy types.',
        'Bushes hide you until you fire.',
        'Unlock 8 tanks & 12 camos in the Hangar.'
      ],
      modes: {
        survival: ['Survival', 'Waves, bosses every 5 waves & perks'],
        bossrush: ['Boss Rush', 'Instant boss duels & rewards'],
      },
      categories: { recon: 'Light Recon', medium: 'Medium Tanks', heavy: 'Heavy Colossi', special: 'Special & Artillery' },
      weapons: { std: 'Standard', rapid: 'Rapid Fire', spread: 'Spread', blast: 'Blast/Plasma', rail: 'Railgun', mortar: 'Mortar Volley' },
      camos: { standard: 'Standard', nato: 'NATO Forest', desert: 'Desert', arctic: 'Arctic', urban: 'Urban', carbon: 'Night/Carbon', flame: 'Flame', hex: 'Hex Camo' },
      selectedTank: 'Active Tank', highscore: 'Best', credits: 'Scrap', unlock: 'Unlock', unlockAllTest: 'Test: Unlock All',
      needCredits: 'Not enough scrap',
      controls: 'WASD / Arrows: Drive · Mouse: Aim & Fire · P / ESC: Pause',
      statHp: 'HP', statSpd: 'Speed', statDmg: 'Damage', statRoF: 'RoF',
      languageLabel: 'Language', cameraLabel: 'Default Camera', camTop: 'Top-Down', camFps: 'FPS',
      soundLabel: 'Sound Effects', soundOn: 'On', soundOff: 'Off', resetScore: 'Reset Progress',
      hudWave: 'WAVE', hudTime: 'TIME', hudBots: 'BOTS', hudScore: 'SCORE', hudChain: 'CHAIN',
      perkTitle: 'Wave Cleared!', perkSub: 'Choose a stackable upgrade:',
      perks: {
        rof:    { n: 'Rapid Loader',   d: '+20% Fire rate' },
        spd:    { n: 'Turbo Engine',   d: '+15% Speed' },
        hp:     { n: 'Reactive Armor', d: '+30 Max HP & heal' },
        double: { n: 'Twin Barrel',    d: '+1 Projectile' },
        boom:   { n: 'Thermite Charge', d: '+25% Blast radius' },
        vamp:   { n: 'Vampire Ammo',   d: '+3 HP per hit' }
      },
      pauseTitle: 'Paused', resume: 'Resume', restart: 'Restart', mainMenu: 'Main Menu',
      gameOverTitle: 'Mission Over', waveReached: 'Wave', scoreLabel: 'Score', creditsEarned: 'Scrap',
      bossIncoming: 'BOSS INCOMING!'
    },
    es: {
      title: 'Playpanzer', subtitle: 'Arcade de Tanques Top-Down',
      tabPlay: 'Combate', tabHangar: 'Hangar', tabSettings: 'Ajustes',
      loading: 'Cargando', refueling: 'Repostando tanques',
      tips: ['Apunta cerca de un enemigo y la torreta lo fija.', 'Pocos bots activos, 15 tipos de enemigos.', 'Los arbustos te ocultan hasta que disparas.', 'Desbloquea 8 tanques y 12 camuflajes.'],
      modes: {
        survival: ['Supervivencia', 'Oleadas, jefes cada 5 y mejoras'],
        bossrush: ['Boss Rush', 'Duelos de jefes directos'],
      },
      categories: { recon: 'Exploradores', medium: 'Medios', heavy: 'Pesados', special: 'Especial y Artillería' },
      weapons: { std: 'Estándar', rapid: 'Rápido', spread: 'Dispersión', blast: 'Plasma', rail: 'Railgun', mortar: 'Mortero' },
      camos: { standard: 'Estándar', nato: 'Bosque OTAN', desert: 'Desierto', arctic: 'Ártico', urban: 'Urbano', carbon: 'Carbón', flame: 'Llama', hex: 'Hexagonal' },
      selectedTank: 'Tanque Activo', highscore: 'Récord', credits: 'Chatarra', unlock: 'Desbloquear', unlockAllTest: 'Test: Desbloquear todo',
      needCredits: 'Chatarra insuficientes',
      controls: 'WASD / Flechas: Conducir · Ratón: Apuntar y Disparar · P / ESC: Pausa',
      statHp: 'HP', statSpd: 'Vel.', statDmg: 'Daño', statRoF: 'Cad.',
      languageLabel: 'Idioma', cameraLabel: 'Cámara inicial', camTop: 'Cenital', camFps: 'FPS',
      soundLabel: 'Sonido', soundOn: 'Sí', soundOff: 'No', resetScore: 'Reiniciar progreso',
      hudWave: 'OLEADA', hudTime: 'TIEMPO', hudBots: 'BOTS', hudScore: 'PUNTOS', hudChain: 'CADENA',
      perkTitle: '¡Oleada lista!', perkSub: 'Elige una mejora:',
      perks: {
        rof: { n: 'Cargador', d: '+20% Cadencia' }, spd: { n: 'Turbo', d: '+15% Velocidad' },
        hp: { n: 'Blindaje', d: '+30 HP Máx' }, double: { n: 'Doble', d: '+1 Proyectil' },
        boom: { n: 'Termita', d: '+25% Radio' }, vamp: { n: 'Vampiro', d: '+3 HP/golpe' }
      },
      pauseTitle: 'Pausa', resume: 'Continuar', restart: 'Reiniciar', mainMenu: 'Menú',
      gameOverTitle: 'Fin de misión', waveReached: 'Oleada', scoreLabel: 'Puntos', creditsEarned: 'Chatarra',
      bossIncoming: '¡JEFE EN CAMINO!'
    },
    fr: {
      title: 'Playpanzer', subtitle: 'Arcade de Chars Top-Down',
      tabPlay: 'Combat', tabHangar: 'Hangar', tabSettings: 'Paramètres',
      loading: 'Chargement', refueling: 'Ravitaillement',
      tips: ['Visez près d’un ennemi, la tourelle se verrouille.', 'Peu de bots actifs, 15 types d’ennemis.', 'Les buissons vous cachent jusqu’au tir.', '8 chars et 12 camouflages à débloquer.'],
      modes: {
        survival: ['Survie', 'Vagues, boss tous les 5 & bonus'],
        bossrush: ['Boss Rush', 'Duels de boss directs'],
      },
      categories: { recon: 'Éclaireurs', medium: 'Moyens', heavy: 'Lourds', special: 'Spécial & Artillerie' },
      weapons: { std: 'Standard', rapid: 'Rapide', spread: 'Dispersion', blast: 'Plasma', rail: 'Railgun', mortar: 'Mortier' },
      camos: { standard: 'Standard', nato: 'Forêt OTAN', desert: 'Désert', arctic: 'Arctique', urban: 'Urbain', carbon: 'Carbone', flame: 'Flamme', hex: 'Hexagonal' },
      selectedTank: 'Char Actif', highscore: 'Record', credits: 'Ferraille', unlock: 'Débloquer', unlockAllTest: 'Test : Tout débloquer',
      needCredits: 'Ferraille insuffisants',
      controls: 'WASD / Flèches : Conduire · Souris : Viser/Tirer · P / ESC : Pause',
      statHp: 'PV', statSpd: 'Vit.', statDmg: 'Dégâts', statRoF: 'Cad.',
      languageLabel: 'Langue', cameraLabel: 'Caméra défaut', camTop: 'Aérienne', camFps: 'FPS',
      soundLabel: 'Sons', soundOn: 'Oui', soundOff: 'Non', resetScore: 'Réinitialiser',
      hudWave: 'VAGUE', hudTime: 'TEMPS', hudBots: 'BOTS', hudScore: 'SCORE', hudChain: 'CHAÎNE',
      perkTitle: 'Vague terminée !', perkSub: 'Choisissez un bonus :',
      perks: {
        rof: { n: 'Chargeur', d: '+20% Cadence' }, spd: { n: 'Turbo', d: '+15% Vitesse' },
        hp: { n: 'Blindage', d: '+30 PV Max' }, double: { n: 'Double', d: '+1 Projectile' },
        boom: { n: 'Thermite', d: '+25% Rayon' }, vamp: { n: 'Vampire', d: '+3 PV/coup' }
      },
      pauseTitle: 'Pause', resume: 'Reprendre', restart: 'Recommencer', mainMenu: 'Menu',
      gameOverTitle: 'Mission terminée', waveReached: 'Vague', scoreLabel: 'Score', creditsEarned: 'Ferraille',
      bossIncoming: 'BOSS EN APPROCHE !'
    }
  };

  // --- 8 TARNMUSTER (CAMOS) ---
  const CAMOS = {
    standard: { col: '#7d9654', stripe: '#546638', cost: 0, pattern: 'none' },
    nato:     { col: '#4a5d3e', stripe: '#263020', cost: 120, pattern: 'stripe' },
    desert:   { col: '#c8a96e', stripe: '#8f7242', cost: 150, pattern: 'dots' },
    arctic:   { col: '#dce6ea', stripe: '#7a95a3', cost: 200, pattern: 'stripe' },
    urban:    { col: '#5c6166', stripe: '#2f3337', cost: 260, pattern: 'grid' },
    carbon:   { col: '#1f2326', stripe: '#ffae1a', cost: 380, pattern: 'grid' },
    flame:    { col: '#8f2419', stripe: '#ff9d1c', cost: 520, pattern: 'stripe' },
    hex:      { col: '#2d6a6e', stripe: '#76e5d8', cost: 680, pattern: 'grid' }
  };

  Object.assign(CAMOS, {
    lava:    { col: '#2a0d08', stripe: '#ff6a00', cost: 900,  pattern: 'anim' },
    galaxy:  { col: '#14103a', stripe: '#c9b8ff', cost: 1200, pattern: 'anim' },
    blitz:   { col: '#0a2038', stripe: '#7df9ff', cost: 1500, pattern: 'anim' },
    rainbow: { col: '#ff4d6d', stripe: '#ffffff', cost: 2000, pattern: 'anim' }
  });
  for (const l of Object.values(I18N)) Object.assign(l.camos, { lava: 'Lava', galaxy: 'Galaxie', blitz: 'Blitz', rainbow: 'Regenbogen' });

  // --- 20 PANZER (4 KATEGORIEN x 5 PANZER) ---
  const TANK_DEFS = [
    // 1. Leichte Aufklärer
    { id: 'scout_1', cat: 'recon', wep: 'rapid',  cost: 0,    hp: 82,  spd: 330, rof: 5.4, dmg: 11, bspd: 740, multi: 1, spread: 0.08, pierce: 0, blastR: 0,  r: 18, accent: '#ffe066' },
    { id: 'scout_5', cat: 'recon', wep: 'rail',   cost: 520,  hp: 102, spd: 360, rof: 2.3, dmg: 48, bspd: 1050,multi: 1, spread: 0.04, pierce: 3, blastR: 0,  r: 18, accent: '#38bdf8' },
    // 2. Mittlere Kampfpanzer
    { id: 'med_1',   cat: 'medium', wep: 'std',    cost: 120, hp: 125, spd: 265, rof: 3.4, dmg: 28, bspd: 680, multi: 1, spread: 0.1,  pierce: 0, blastR: 0,  r: 22, accent: '#ffae1a' },
    { id: 'med_3',   cat: 'medium', wep: 'blast',  cost: 360, hp: 145, spd: 245, rof: 2.6, dmg: 32, bspd: 630, multi: 1, spread: 0.12, pierce: 0, blastR: 62, r: 22, accent: '#fb923c' },
    // 3. Schwere Kolosse
    { id: 'hvy_3',   cat: 'heavy', wep: 'spread', cost: 560, hp: 250, spd: 185, rof: 1.9, dmg: 42, bspd: 590, multi: 5, spread: 0.3,  pierce: 0, blastR: 45, r: 27, accent: '#e8453c' },
    { id: 'hvy_5',   cat: 'heavy', wep: 'mortar', cost: 920, hp: 320, spd: 165, rof: 1.7, dmg: 88, bspd: 620, multi: 6, spread: 0.4,  pierce: 1, blastR: 138,r: 29, accent: '#ff3b30' },
    // 4. Spezial & Artillerie
    { id: 'spc_3',   cat: 'special', wep: 'mortar', cost: 640, hp: 145, spd: 215, rof: 1.6,  dmg: 74,  bspd: 580, multi: 5, spread: 0.36, pierce: 0, blastR: 115,r: 23, accent: '#fb7185' },
    { id: 'spc_4',   cat: 'special', wep: 'rail',   cost: 820, hp: 135, spd: 270, rof: 2.0,  dmg: 115, bspd: 1260,multi: 2, spread: 0.08, pierce: 6, blastR: 40, r: 22, accent: '#22d3ee' },
  ];
  // Nur noch Aussehen und Erstattungswert entfernter Panzer (für Gegner und alte Spielstände)
  const OLD_LOOKS = {scout_2:{cat:'recon',wep:'std',cost:160,r:18,accent:'#7cf29c'},scout_3:{cat:'recon',wep:'spread',cost:260,r:18,accent:'#5eead4'},scout_4:{cat:'recon',wep:'rapid',cost:380,r:17,accent:'#ffae1a'},med_2:{cat:'medium',wep:'spread',cost:240,r:22,accent:'#f59e0b'},med_4:{cat:'medium',wep:'rapid',cost:490,r:22,accent:'#facc15'},med_5:{cat:'medium',wep:'mortar',cost:650,r:23,accent:'#ef4444'},hvy_1:{cat:'heavy',wep:'blast',cost:280,r:26,accent:'#ff7b1a'},hvy_2:{cat:'heavy',wep:'mortar',cost:420,r:27,accent:'#f97316'},hvy_4:{cat:'heavy',wep:'blast',cost:720,r:28,accent:'#ffae1a'},spc_1:{cat:'special',wep:'rail',cost:340,r:21,accent:'#38bdf8'},spc_2:{cat:'special',wep:'blast',cost:480,r:22,accent:'#c084fc'},spc_5:{cat:'special',wep:'blast',cost:1050,r:24,accent:'#ffae1a'}};
  const NAME_INDEX = {"scout_1": 0, "scout_5": 4, "med_1": 0, "med_3": 2, "hvy_3": 2, "hvy_5": 4, "spc_3": 2, "spc_4": 3};
  const TANKS = Object.fromEntries(TANK_DEFS.map(d => [d.id, d]));

  // --- 10 UNTERSCHIEDLICHE BOT-ARCHETYPEN ---
  const BOT_TYPES = [
    { id: 'scout',    col: '#e67e22', r: 16, hp: 36,  spd: 235, rof: 1.25, dmg: 8,  ai: 'strafe' },
    { id: 'flanker',  col: '#2ecc71', r: 18, hp: 52,  spd: 210, rof: 1.0,  dmg: 11, ai: 'flank' },
    { id: 'bomber',   col: '#e8453c', r: 21, hp: 70,  spd: 140, rof: 0.7,  dmg: 22, ai: 'blast' },
    { id: 'sniper',   col: '#38bdf8', r: 19, hp: 48,  spd: 110, rof: 0.55, dmg: 26, ai: 'rail' },
    { id: 'shield',   col: '#94a3b8', r: 25, hp: 165, spd: 105, rof: 0.65, dmg: 14, ai: 'advance' },
    { id: 'volley',   col: '#c084fc', r: 22, hp: 88,  spd: 125, rof: 0.6,  dmg: 10, ai: 'volley' },
    { id: 'mine',     col: '#facc15', r: 19, hp: 62,  spd: 165, rof: 0.85, dmg: 16, ai: 'barrel' },
    { id: 'hunter',   col: '#ef4444', r: 20, hp: 78,  spd: 175, rof: 1.05, dmg: 14, ai: 'chase' },
    { id: 'colossus', col: '#7c3aed', r: 30, hp: 230, spd: 88,  rof: 0.5,  dmg: 28, ai: 'volley' },
    { id: 'kamikaze', col: '#ff5500', r: 16, hp: 32,  spd: 275, rof: 0.2,  dmg: 30, ai: 'kamikaze' },
    { id: 'soldier',  look: 'soldier', col: '#c9a06a', r: 12, hp: 22,  spd: 125, rof: 0.7,  dmg: 8,  ai: 'strafe' },
    { id: 'buggy',    look: 'buggy',   col: '#d97706', r: 16, hp: 34,  spd: 300, rof: 1.5,  dmg: 5,  ai: 'flank' },
    { id: 'turret',   look: 'turret',  col: '#b91c1c', r: 20, hp: 110, spd: 0,   rof: 0.9,  dmg: 12, ai: 'turret' },
    { id: 'heli',     look: 'heli',    col: '#4d7c5a', r: 22, hp: 70,  spd: 200, rof: 1.0,  dmg: 9,  ai: 'flank' },
    { id: 'mech',     look: 'mech',    col: '#64748b', r: 24, hp: 150, spd: 100, rof: 0.6,  dmg: 11, ai: 'volley' }
  ];
  // Boss-Rush wird nach allen Bossen im Überleben frei
  const beaten = () => save.beaten || [];
  const rushOpen = () => beaten().length >= 5;

  const ICONS = {"coin": "<svg viewBox=\"0 0 24 24\" width=\"1.15em\" height=\"1.15em\" style=\"vertical-align:-0.2em\"><circle cx=\"12\" cy=\"12\" r=\"10\" fill=\"#f2b632\" stroke=\"#8a5f0a\" stroke-width=\"2\"/><path d=\"M12 6l5 6-5 6-5-6z\" fill=\"#8a5f0a\"/></svg>", "gem": "<svg viewBox=\"0 0 24 24\" width=\"1.15em\" height=\"1.15em\" style=\"vertical-align:-0.2em\"><path d=\"M6 3h12l4 6-10 12L2 9z\" fill=\"#4fd8f0\" stroke=\"#0d6b80\" stroke-width=\"1.5\"/><path d=\"M2 9h20M8 9l4 12 4-12-4-6z\" fill=\"none\" stroke=\"#d9fbff\"/></svg>", "cup": "<svg viewBox=\"0 0 24 24\" width=\"1.15em\" height=\"1.15em\" style=\"vertical-align:-0.2em\"><path d=\"M7 3h10v6a5 5 0 01-10 0zM11 14h2v4h4v3H7v-3h4z\" fill=\"#f2b632\"/></svg>", "lock": "<svg viewBox=\"0 0 24 24\" width=\"1.15em\" height=\"1.15em\" style=\"vertical-align:-0.2em\"><path d=\"M7 11V8a5 5 0 0110 0v3\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2.5\"/><rect x=\"5\" y=\"11\" width=\"14\" height=\"10\" rx=\"2\" fill=\"currentColor\"/></svg>", "on": "<svg viewBox=\"0 0 24 24\" width=\"1.15em\" height=\"1.15em\" style=\"vertical-align:-0.2em\"><path d=\"M3 9h4l6-5v16l-6-5H3z\" fill=\"currentColor\"/><path d=\"M16 8q4 4 0 8\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\"/></svg>", "off": "<svg viewBox=\"0 0 24 24\" width=\"1.15em\" height=\"1.15em\" style=\"vertical-align:-0.2em\"><path d=\"M3 9h4l6-5v16l-6-5H3z\" fill=\"currentColor\"/><path d=\"M16 9l6 6M22 9l-6 6\" stroke=\"currentColor\" stroke-width=\"2\"/></svg>", "rof": "<svg viewBox=\"0 0 24 24\" width=\"1.15em\" height=\"1.15em\" style=\"vertical-align:-0.2em\"><path d=\"M4 6h10l6 2-6 2H4zM4 14h10l6 2-6 2H4z\" fill=\"#f2b632\"/></svg>", "spd": "<svg viewBox=\"0 0 24 24\" width=\"1.15em\" height=\"1.15em\" style=\"vertical-align:-0.2em\"><path d=\"M3 5l8 7-8 7zM13 5l8 7-8 7z\" fill=\"#ff8a3d\"/></svg>", "hp": "<svg viewBox=\"0 0 24 24\" width=\"1.15em\" height=\"1.15em\" style=\"vertical-align:-0.2em\"><path d=\"M12 2l9 4v6c0 5-4 8-9 10-5-2-9-5-9-10V6z\" fill=\"#5cd65c\"/></svg>", "double": "<svg viewBox=\"0 0 24 24\" width=\"1.15em\" height=\"1.15em\" style=\"vertical-align:-0.2em\"><path d=\"M3 7h18v3H3zM3 14h18v3H3z\" fill=\"#c9d1c0\"/></svg>", "boom": "<svg viewBox=\"0 0 24 24\" width=\"1.15em\" height=\"1.15em\" style=\"vertical-align:-0.2em\"><path d=\"M12 1l3 7 8-2-5 6 5 6-8-1-3 7-3-7-8 1 5-6-5-6 8 2z\" fill=\"#ff5e3a\"/></svg>", "vamp": "<svg viewBox=\"0 0 24 24\" width=\"1.15em\" height=\"1.15em\" style=\"vertical-align:-0.2em\"><circle cx=\"12\" cy=\"12\" r=\"10\" fill=\"#d63a4a\"/><path d=\"M10 6h4v4h4v4h-4v4h-4v-4H6v-4h4z\" fill=\"#fff\"/></svg>"};
  ICONS.coin = '<svg viewBox="0 0 24 24" width="1.15em" height="1.15em" style="vertical-align:-0.2em"><path d="M10 2h4l.6 3 2.7-1.6 2.8 2.8L18.5 9l3.5 1v4l-3.5 1 1.6 2.8-2.8 2.8-2.7-1.6-.6 3h-4l-.6-3-2.7 1.6-2.8-2.8L5.5 15 2 14v-4l3.5-1-1.6-2.8 2.8-2.8L9.4 5z" fill="#b8763e"/><circle cx="12" cy="12" r="3.5" fill="#3a2413"/></svg>';
  ICONS.gem = '<svg viewBox="0 0 24 24" width="1.15em" height="1.15em" style="vertical-align:-0.2em"><path d="M12 1l3 8 8 3-8 3-3 8-3-8-8-3 8-3z" fill="#c77dff" stroke="#5a189a" stroke-width="1.5"/><circle cx="12" cy="12" r="2.5" fill="#fff"/></svg>';
  const PERK_LIST = [
    { id: 'rof',    icon: ICONS.rof, apply: p => { p.rofMult *= 1.2; } },
    { id: 'spd',    icon: ICONS.spd, apply: p => { p.spdMult *= 1.15; } },
    { id: 'hp',     icon: ICONS.hp, apply: p => { p.maxHp += 30; p.hp = Math.min(p.maxHp, p.hp + 50); } },
    { id: 'double', icon: ICONS.double, apply: p => { p.bonusShots += 1; } },
    { id: 'boom',   icon: ICONS.boom, apply: p => { p.boomMult += 0.25; } },
    { id: 'vamp',   icon: ICONS.vamp, apply: p => { p.vamp += 3; } }
  ];

  // --- SPEICHERSTAND ---
  let save = {
    lang: 'de',
    tank: 'scout_1',
    camo: 'standard',
    defaultFps: false,
    best: 0,
    credits: 180, gold: 0, boosts: {}, map: 0,
    muted: false,
    unlockedTanks: ['scout_1'],
    unlockedCamos: ['standard']
  };
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      save = { ...save, ...parsed };
      if (!I18N[save.lang]) save.lang = 'de';
      if (!TANKS[save.tank]) save.tank = 'scout_1';
      if (!CAMOS[save.camo]) save.camo = 'standard';
      if (!Array.isArray(save.unlockedTanks)) save.unlockedTanks = ['scout_1'];
      if (!Array.isArray(save.unlockedCamos)) save.unlockedCamos = ['standard'];
    }
  } catch (_) {}
  // Alte Gold-Bestände einmalig in Sternkerne umrechnen (10 : 1)
  if (!save.cur2) { save.gold = Math.floor((save.gold || 0) / 10); save.cur2 = true; }
  function persist() { if (window.ppLock) return; try { localStorage.setItem(STORAGE_KEY, JSON.stringify(save)); } catch (_) {} }
  function t() { return I18N[save.lang] || I18N.de; }

