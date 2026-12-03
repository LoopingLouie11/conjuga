// German UI strings of the app modules (removed from the app). Keys: module name.
// Each value is the former `de` dictionary, verbatim.
module.exports = {
  exercises: {
      cloze: 'Lücken', listen: 'Hören',
      clozeTitle: 'Setze die richtige Form ein', listenWord: 'Wort', listenSentence: 'Satz',
      listenTitle: 'Tippe, was du hörst ({lang})',
      check: 'Prüfen', next: 'Weiter', skip: 'Überspringen',
      ok: 'Richtig!', accentOk: 'Fast – achte auf die Akzente.', accentBad: 'Akzent falsch.',
      wrong: 'Leider falsch.', solution: 'Lösung:', empty: 'Zu wenig Beispiele für diesen Kurs.',
      replay: 'Nochmal hören', slow: 'Langsamer', noAudio: 'Keine Sprachausgabe verfügbar.',
      placeholder: 'Antwort', yourAnswer: 'Deine Antwort:',
    },

  social: {
      friends: 'Freunde', week: 'Woche', today: 'heute', you: 'du', noFriends: 'Noch keine anderen Nutzer – lade Freunde ein!',
      profile: 'Profil', displayName: 'Anzeigename', inRanking: 'In der Rangliste zeigen', photo: 'Foto ändern', removePhoto: 'Foto entfernen',
      admin: 'Freunde einladen', namePh: 'name (a–z, 0–9)', invite: 'Einladen', inviteFor: 'Einladungslink für {name}:',
      share: 'Teilen', copy: 'Kopieren', copied: 'Kopiert ✓', newCode: 'Neuer Code', remove: 'Entfernen',
      removeConfirm: 'Zugang für „{name}“ entfernen? Der Lernstand bleibt auf dem Server.',
      newCodeConfirm: 'Neuen Code für „{name}“ erzeugen? Der alte Link funktioniert dann nicht mehr.',
      never: 'noch nie', lastActive: 'zuletzt {when}', loadFail: 'Konnte nicht geladen werden: {msg}', todayLine: 'heute',
      inviteText: 'Lern mit mir Sprachen mit Conjuga:',
    },

  duels: {
      title: 'Duelle', challenge: 'Zum Duell herausfordern', challenged: '{name} hat dich herausgefordert', play: 'Spielen',
      you: 'Du', vs: 'gegen {name}', waiting: 'wartet auf {name}', waitingYou: 'du bist dran', won: 'Gewonnen', lost: 'Verloren', draw: 'Unentschieden',
      winsLine: '🏆 {name} gewinnt', youWin: '🏆 Du hast gewonnen!', youLose: '{name} gewinnt diesmal.', itsDraw: 'Unentschieden!',
      question: 'Frage {n}/{total}', check: 'Prüfen', next: 'Weiter', finish: 'Ergebnis', close: 'Schließen', quit: 'Abbrechen',
      correct: 'Richtig', accent: 'Richtig (Akzent beachten): {x}', wrong: 'Richtig wäre: {x}', answerPh: 'Form eingeben',
      yourScore: 'Dein Ergebnis', score: '{n}/{total} richtig', saving: 'Speichere …', retry: 'Nochmal senden', failed: 'Konnte nicht gesendet werden: {msg}',
      otherCourse: 'Dieses Duell läuft im Kurs {course}.', switchCourse: 'Zu {course} wechseln', creating: 'Duell wird erstellt …',
      noQuestions: 'Für dieses Duell fehlen Verben oder Wörter.', recent: 'Letzte Duelle', none: 'Noch keine Duelle – tippe in der Rangliste auf ⚔️.',
      sent: 'Duell an {name} gesendet. Du siehst das Ergebnis hier, sobald {name} gespielt hat.', seen: 'Ausblenden',
      hint: '⚔️ fordert zu einem Duell mit 10 Fragen heraus.', secs: 'Sek.',
    },

  badges: {
      title: 'Abzeichen', earned: '{n} von {total} verdient',
      streak3: '3 Tage in Folge', streak7: 'Eine Woche am Stück', streak30: '30 Tage Serie',
      answers100: '100 Antworten', answers1000: '1000 Antworten', answers5000: '5000 Antworten',
      vocab50: '50 Wörter', vocab250: '250 Wörter', vocab1000: '1000 Wörter',
      lessonFirst: 'Erste Lektion', lessons10: '10 Lektionen', lessonsA1: 'Alle A1-Lektionen',
      duelWin1: 'Erster Sieg', duelWin5: '5 Duellsiege',
      reading3: 'Leseratte', dialogues3: 'Dialog-Profi', speaking20: 'Sprecher',
    },

  today: {
      today: 'Heute', done: 'erledigt', allDone: 'Alles geschafft 🎉', goal: 'Tagesziel', forms: 'Fällige Formen', vocab: 'Fällige Vokabeln', lessons: 'Lektionen auffrischen',
      go: 'Los', weekly: 'Letzte Woche', answers: 'Antworten', days: 'aktive Tage', words: 'neue Wörter', lessonsDone: 'Lektionen', rank: 'Platz {n} von {total}',
      dismiss: 'Schließen', of: 'von',
    },

  welcome: {
      hi: 'Hi {user}!', hello: 'Willkommen bei Conjuga!', sub: 'Drei kurze Fragen, dann geht’s los.',
      lang: 'Welche Sprache möchtest du lernen?', langSub: 'Du kannst später jederzeit wechseln.',
      goal: 'Wie viel möchtest du täglich üben?', goalSub: 'Antworten pro Tag – ein Ziel, das zu dir passt.',
      goalHint: { 10: 'locker', 20: 'regelmäßig', 30: 'ambitioniert', 50: 'intensiv' },
      a2hs: 'Als App auf den Home-Bildschirm', a2hsSub: 'So startet Conjuga wie eine echte App – auch offline.',
      step1: 'Tippe unten in Safari auf Teilen', step2: 'Wähle „Zum Home-Bildschirm“',
      next: 'Weiter', done: 'Los geht’s', back: 'Zurück',
    },

  learn: { lessons: 'Lektionen', reading: 'Lesen', dialogues: 'Dialoge', speaking: 'Sprechen', title: 'Lernen' },

  reading: {
      loading: 'Lade Texte …', error: 'Texte konnten nicht geladen werden.', retry: 'Nochmal versuchen', empty: 'Für diesen Kurs gibt es noch keine Texte.',
      progress: '{done} von {total} Texten gelesen', words: '{n} Wörter',
      hint: 'Tippe auf ein Wort, um es nachzuschlagen.', listen: 'Vorlesen', stop: 'Stopp',
      questions: 'Fragen beantworten', question: 'Frage {i} von {n}', next: 'Weiter', finish: 'Auswerten',
      right: 'Richtig!', wrong: 'Leider falsch.', result: '{ok} von {n} richtig', great: 'Sehr gut!', again: 'Übe weiter – lies den Text noch einmal.',
      readAgain: 'Text noch einmal lesen', toList: 'Zur Liste', nextText: 'Nächster Text',
      noGloss: 'Keine Übersetzung hinterlegt.', fromVocab: 'aus deinen Vokabeln', add: '+ Zu meinen Wörtern', added: '✓ Hinzugefügt', listenWord: 'Anhören',
      close: 'Schließen',
    },

  dialogues: {
      loading: 'Lade Dialoge …', error: 'Dialoge konnten nicht geladen werden.', retry: 'Nochmal versuchen', empty: 'Für diesen Kurs gibt es noch keine Dialoge.',
      progress: '{done} von {total} Dialogen abgeschlossen', lines: '{n} Zeilen',
      start: 'Dialog starten', you: 'Du', pick: 'Was antwortest du?', tapTr: 'Tippe auf eine Sprechblase für die Übersetzung.',
      wrong: 'Nicht ganz.', why: 'Warum?', tryAgain: 'Versuche es noch einmal.', right: 'Richtig!',
      result: '{ok} von {n} gleich richtig', great: 'Sehr gut!', again: 'Nochmal versuchen lohnt sich.',
      replay: 'Nochmal spielen', toList: 'Zur Liste', nextD: 'Nächster Dialog', best: 'Bestes Ergebnis: {pct}%',
    },

  speaking: {
      title: 'Sprich den Satz nach', listen: 'Anhören', slow: 'Langsam', next: 'Weiter', skip: 'Anderer Satz', tapMic: 'Tippe zum Sprechen',
      listening: 'Ich höre zu … sprich jetzt', processing: 'Einen Moment …',
      score: '{pct}% richtig', good: 'Gut gesprochen!', retry: 'Fast – versuche es noch einmal.', heard: 'Erkannt:',
      stats: 'Versuche: {tries} · gut: {good}', retryBtn: 'Nochmal sprechen',
      noSpeech: 'Ich habe nichts gehört. Tippe noch einmal und sprich etwas lauter.',
      denied: 'Kein Zugriff auf das Mikrofon oder die Spracherkennung. Erlaube sie in den Einstellungen deines Geräts bzw. Browsers.',
      audio: 'Kein Mikrofon gefunden.', network: 'Die Spracherkennung braucht eine Internetverbindung.', other: 'Die Spracherkennung hat nicht geklappt. Versuche es noch einmal.',
      unsupportedT: 'Spracherkennung nicht verfügbar',
      unsupported: 'Dieser Browser kann Gesprochenes nicht erkennen. Auf dem iPhone funktioniert es in Safari (auch als App auf dem Home-Bildschirm); dafür müssen Siri und Diktierfunktion in den iOS-Einstellungen aktiviert sein. Unter Android nutze Chrome. Du kannst die Sätze trotzdem anhören und laut nachsprechen.',
      empty: 'Für diesen Kurs gibt es noch keine Sätze zum Üben.',
    },

};
