'use strict';
// Übersetzungen fester Texte: Deutsch|English|Español|Français
(() => {
const T = `Kanonenschaden|Cannon damage|Daño del cañón|Dégâts du canon
Jede Granate trifft härter.|Every shell hits harder.|Cada proyectil pega más fuerte.|Chaque obus frappe plus fort.
Feuerrate|Fire rate|Cadencia|Cadence
Die Kanone schießt in kürzeren Abständen.|The cannon fires more often.|El cañón dispara más seguido.|Le canon tire plus souvent.
Motor|Engine|Motor|Moteur
Dein Panzer fährt schneller.|Your tank drives faster.|Tu tanque va más rápido.|Votre char roule plus vite.
Lebenspunkte|Hit points|Puntos de vida|Points de vie
Mehr Leben zum Einstecken.|More health.|Más vida.|Plus de vie.
Reichweite|Range|Alcance|Portée
Granaten fliegen weiter.|Shells fly farther.|Los proyectiles llegan más lejos.|Les obus vont plus loin.
Nachladen|Reload|Recarga|Rechargement
Chance, fast sofort nachzuladen.|Chance to reload almost instantly.|Probabilidad de recargar casi al instante.|Chance de recharger presque instantanément.
Verteidigung|Defense|Defensa|Défense
Verringert erlittenen Schaden.|Reduces damage taken.|Reduce el daño recibido.|Réduit les dégâts subis.
Explosionsradius|Blast radius|Radio de explosión|Rayon d’explosion
Spezialfähigkeit|Special ability|Habilidad especial|Capacité spéciale
Deine Fähigkeit (E) lädt schneller.|Your ability (E) charges faster.|Tu habilidad (E) carga más rápido.|Votre capacité (E) se recharge plus vite.
Kritische Treffer|Critical hits|Golpes críticos|Coups critiques
Kritischer Schaden|Critical damage|Daño crítico|Dégâts critiques
Explosionsmunition|Explosive ammo|Munición explosiva|Munitions explosives
Spezialgeschosse|Special shells|Proyectiles especiales|Obus spéciaux
Verbesserte Panzerung|Improved armor|Blindaje mejorado|Blindage amélioré
Doppelschuss|Double shot|Disparo doble|Tir double
Lebensraub|Life steal|Robo de vida|Vol de vie
Kettenblitz|Chain lightning|Relámpago en cadena|Éclair en chaîne
Turmantrieb|Turret drive|Motor de torreta|Moteur de tourelle
Boss-Jäger|Boss hunter|Cazajefes|Chasseur de boss
Gewöhnlich|Common|Común|Commun
Selten|Rare|Raro|Rare
Episch|Epic|Épico|Épique
Legendär|Legendary|Legendario|Légendaire
Leicht|Easy|Fácil|Facile
Normal|Normal|Normal|Normal
Schwer|Hard|Difícil|Difficile
Ausgewogen|Balanced|Equilibrado|Équilibré
Besiege 100 Gegner|Defeat 100 enemies|Derrota 100 enemigos|Vainquez 100 ennemis
Überlebe 10 Wellen|Survive 10 waves|Sobrevive 10 oleadas|Survivez à 10 vagues
Besiege 1 Boss|Defeat 1 boss|Derrota 1 jefe|Vainquez 1 boss
Besiege 600 Gegner|Defeat 600 enemies|Derrota 600 enemigos|Vainquez 600 ennemis
Besiege 3 Bosse|Defeat 3 bosses|Derrota 3 jefes|Vainquez 3 boss
Spiele 5 vollständige Runden|Play 5 full rounds|Juega 5 partidas completas|Jouez 5 parties complètes
Anmelden|Log in|Iniciar sesión|Connexion
Konto erstellen|Create account|Crear cuenta|Créer un compte
Als Gast spielen|Play as guest|Jugar como invitado|Jouer en invité
Konto|Account|Cuenta|Compte
Nicht angemeldet|Not logged in|Sin sesión|Non connecté
Online-Punkte|Online points|Puntos online|Points en ligne
Gefecht starten|Start battle|Iniciar combate|Lancer le combat
Panzer, Schwierigkeit und Modus wählen|Choose tank, difficulty and mode|Elige tanque, dificultad y modo|Choisissez char, difficulté et mode
Gegner suchen|Find opponent|Buscar rival|Chercher un adversaire
Ja|Yes|Sí|Oui
Abbrechen|Cancel|Cancelar|Annuler
Schließen|Close|Cerrar|Fermer
Diesen Text laden|Load this text|Cargar este texto|Charger ce texte
Leider nichts|No luck|Sin premio|Pas de chance
Panzer-Automat|Tank slots|Tragaperras de tanques|Machine à chars
Dreh dein Handy quer für mehr Übersicht|Rotate your phone for a better view|Gira el móvil para ver mejor|Tournez le téléphone pour mieux voir`;
const map = new Map(T.split('\n').map(l => { const [de, ...x] = l.split('|'); return [de, x]; }));
function apply() {
  const i = ['en', 'es', 'fr'].indexOf(save.lang);
  const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  for (let n; (n = w.nextNode());) {
    const de = n._de ?? n.nodeValue.trim(), hit = map.get(de);
    if (!hit) continue;
    n._de = de;
    const next = i < 0 ? de : hit[i];
    if (n.nodeValue.trim() !== next) n.nodeValue = next;
  }
}
new MutationObserver(apply).observe(document.body, { childList: true, subtree: true });
document.addEventListener('click', e => { if (e.target.closest('[data-lang]')) setTimeout(apply); });
apply();
})();
