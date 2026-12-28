// Startpunkt der App: ruft die einzelnen Module auf.
import { starteNavigation, zeigeBereich } from './navigation.js';
import { faerbe, zeigeThemenliste } from './themen.js';

starteNavigation();
zeigeThemenliste(document.querySelector('#themenliste'));
faerbe(document.querySelector('.platzhalter-karte'), 'Psychologie');
zeigeBereich('entdecken');
