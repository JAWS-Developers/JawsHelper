# 🛠️ JAWS Helper

Uno strumento utile per semplificare lo sviluppo di progetti con JAWS Developers! Questo pacchetto offre diverse utility che puoi usare per migliorare la gestione delle tue applicazioni.

## 📦 Installazione

Richiede Node.js 22.13 o superiore.

Installazione globale (consigliata), per usarlo in qualsiasi repository senza aggiungerlo al progetto:

```bash
npm install --global jaws-helper
```

Oppure come dipendenza di sviluppo del progetto:

```bash
npm install --save-dev jaws-helper
```

## 📤 Pubblicazione su npm

A ogni push su `master` la workflow `publish.yml` esegue i test e pubblica su npm la versione scritta in `package.json`. Se quella versione è già su npm non pubblica nulla, quindi per una nuova release basta aggiornare `version` (per esempio con "Create new release"). Non servono token: l'accesso avviene tramite il trusted publisher configurato su npmjs.com.

## 🚀 Utilizzo

Esegui il comando nella cartella del progetto:
```bash
jaws-helper
```

Il tool analizza la cartella **da cui viene avviato**: cerca il repository Git e il `package.json` più vicino, risalendo fino alla radice del repository. Il menu mostra solo le azioni disponibili in quella cartella.

Per visualizzare la versione installata o la guida rapida:
```bash
jaws-helper --version
jaws-helper --help
```

### Nuove versioni

A ogni avvio il tool chiede a npm se esiste una versione più recente e, se c'è, mostra il comando per aggiornare. Il controllo avviene in background: il menu non aspetta la risposta e offline tutto funziona normalmente. Per disattivarlo imposta la variabile d'ambiente `NO_UPDATE_NOTIFIER=1`.

## ✨ Funzionalità

| Azione | Richiede | Cosa fa |
| --- | --- | --- |
| Git status | repository Git | Branch, commit da inviare o ricevere e file modificati |
| Git commit & push | repository Git e utente Git | Mostra i file, chiede il messaggio e fa commit e push (imposta l'upstream al primo push) |
| Git pull | repository Git | Aggiorna il branch, solo in fast-forward |
| Switch or create branch | repository Git | Cambia branch o ne crea uno nuovo |
| Git clone | - | Clona un repository GitHub |
| Create new release | repository Git, utente Git e progetto npm | Aggiorna la versione, fa commit e push |
| Run npm script | progetto npm | Esegue uno script del `package.json` |
| Check outdated dependencies | progetto npm | Elenca le dipendenze da aggiornare |
| Security audit | progetto npm | Esegue `npm audit` |
| Verify node_modules | progetto npm | Controlla `node_modules` e le dipendenze inutilizzate o mancanti |
| Write copyright | progetto npm | Scrive `LICENSE.md`, chiedendo conferma se esiste già |

### 🔐 Git Clone
Clona repository GitHub (pubblici e privati) con due modalità:

**Modalità 1: Clone diretto (senza autenticazione)**
- Inserisci l'URL del repository (HTTPS o SSH)
- Perfetto per repository pubblici
- Non richiede token GitHub

**Modalità 2: Sfoglia repository (con autenticazione)**
- **Opzione A: GitHub CLI (consigliato)** 🔑
  - Usa `gh auth login` per autenticarti
  - Il tool utilizza automaticamente le credenziali di GitHub CLI
  - Più sicuro e conveniente - usato da tutti
  
- **Opzione B: Token Manuale** 🔐
  - Inserisci un GitHub Personal Access Token manualmente
  - Crea un token su https://github.com/settings/tokens
  - Scopes richiesti: `repo`, `read:org`
  - Il token viene salvato in `~/.jaws-helper/github-token`

**Funzionalità:**
- Visualizza tutti i repository dell'utente e delle organizzazioni
- Supporta repository privati
- Supporta sia clonazione HTTPS che SSH
- Selezione interattiva dei repository

### 🚀 Create new release
Crea una nuova release del progetto con gestione automatica della versione.

### ©️ Write copyright
Scrive il file `LICENSE.md` nella cartella del progetto.

### 📝 Verify node_modules
Verifica e gestisce le dipendenze del progetto.

## 🧪 Sviluppo

```bash
npm ci
npm test
```
