# Carnet — Dynamic Notch

Ce fichier est le carnet de bord du projet. Il est écrit en français parce que tu le lis autant
que le modèle. Le code, ses commentaires et le changelog restent en anglais.

**Six règles, pour le modèle :**

1. **Première chose lue en début de session, dernière chose écrite en fin de tour.**
2. **On ajoute, on ne réécrit jamais.** Une entrée qui s'est révélée fausse ne se supprime pas :
   on écrit en dessous « ceci contredit l'entrée du <date>, voici pourquoi ».
3. **Une incertitude se note au lieu de se résoudre en silence.** Un « je ne sais pas » écrit
   vaut mieux qu'une supposition confiante dans le code.
4. **Contexte perdu = on relit ce fichier et `AI-README.md`, et on le dit.**
5. **Une modification sans entrée ici n'a pas eu lieu** — elle sera refaite, et mal.
6. **Deux sessions ne se suivent pas sans une nouvelle entrée.**

---

## 0. État en cinq lignes

- **Mod : 1.7.101** (`mods/dynamic-notch.wh.cpp`, 47 373 lignes, CRLF, jamais compilé ici). **Extension : 3.12** (`quick-queue.js`).
- Dernier livré : 1.7.90 (curseur du prompt), 1.7.91 (couleur d'accent), extension 3.4 (départage par les likés).
- Ouvert et bloquant : **décalage horizontal de l'îlot** — instrumenté, deux questions sans réponse.
- Ouvert et non commencé : **hit boxes des trois textes de la carte média** (tâche 58), drag-to-select dans le prompt.
- Le dépôt GitHub de distribution est prêt (`repo/`), la mise à jour automatique passe par une PR au catalogue Windhawk.
- **2026-12-29** — le dépôt existe maintenant pour de vrai : `bearmxxn-oss/dynamic-notch`,
  à plat (`mods/`, `extensions/`, `docs/`), **sans** `repo/` ni workflows. `quick-queue.js`
  n'y est pas encore. Détail en §5.
- **2026-12-29 (2)** — `quick-queue.js` est arrivé, mais c'est la **3.3**, 1 046 lignes :
  l'index des likés de la 3.4 n'y est pas. Voir §5, dernière entrée.
- **2026-12-29 (3)** — le bon fichier est arrivé : `quick-queue.js` est la **3.4**, 1 197 lignes,
  index des likés compris. Le dépôt et les documents sont d'accord. Voir §5.
- **2026-12-29 (4)** — tag `v1.7.91` posé (release sans asset, voir §5) : l'archive du tag est le
  lien de téléchargement direct, vérifiée octet pour octet.
- **2026-12-29 (5)** — extension **3.5** : le bouton de file passe à gauche du ✓ au lieu de sa
  droite. Vérifié sur un vrai DOM (jsdom), et la même vérification échoue sur la 3.4.
- **2026-12-29 (6)** — les liens rendus en fin de tâche sont **en raw, cliquables, pour les deux
  fichiers**. La règle « extension → téléchargement » est abandonnée (§2).
- **2026-12-29 (7)** — règle posée : toute modification du code bump la version, `VERSION` +
  changelog pour l'extension, `@version` + changelog + tag pour le mod (§2). Déjà vrai pour la
  3.5 ; le `/ping` en `1.7.83` du mod attend un accord pour une 1.7.92.
- **2026-12-29 (8)** — les liens sont rendus à **chaque** fin de tâche, même sans code touché :
  deux liens raw cliquables plus l'URL nue copiable (§2).
- **2026-12-29 (9)** — lien corrigé : **seul le fichier touché** est lié, à sa nouvelle version ;
  un fichier inchangé n'a pas de lien du tout (§2, contredit l'entrée (8)).
- **2026-12-29 (10)** — mod **1.7.92** : la ligne artiste de l'îlot affiche toute la
  distribution. La liste vient du `POST /state` de l'extension, qui n'était lu par personne ;
  la recherche de paroles garde l'artiste de la session. Jamais compilé ici. Voir §5.
- **2026-12-29 (11)** — la **1.7.92 a compilé** chez lui et la ligne artiste s'affiche en
  entier : « ça marche nickel ». Première preuve qu'un build de cette série tourne pour de vrai.
- **2026-12-29 (23)** — il avait tapé **`qs random access memories`**, donc le raccourci `qs` est
  parti dans la recherche de titres et la 3.11 n'a jamais été consultée : « nothing found », mot
  pour mot. Extension **3.12** : quand la recherche de titres ne trouve rien et que le verbe est
  `queue`/`queskip`, le même texte est retenté comme un album, ses pistes entrent dans l'ordre, et
  `qs` saute sur la première. Le repli ne tourne que sur « rien trouvé », donc un vrai titre n'est
  jamais remis en cause. Mesuré sur le vrai pont en jsdom : 13 pistes + un saut pour
  `qs random access memories`, un seul titre pour `q get lucky`. Voir §5 (19).
- **2026-12-29 (22)** — « il peut pas mettre d'album entier » : vrai, et il n'y avait rien pour.
  `SPOTIFY_QUEUE` ne met qu'un titre, `SPOTIFY_ALBUM` n'ouvre que la page, donc un titre d'album
  partait dans la recherche de titres et l'extension répondait « nothing found ». Nouvelle balise
  `SPOTIFY_QUEUE_ALBUM` (mod 1.7.101 + extension 3.11) : elle cherche des albums, lit la liste de
  pistes du disque et remplit la file dans l'ordre. Mesuré en jsdom sur le vrai pont : 13 pistes
  dans l'ordre, la version Drumless et un groupe de reprise écartés. Voir §5 (18).
- **2026-12-29 (21)** — mod **1.7.100** : trois dépenses par frame supprimées, celles que la
  relecture ligne par ligne avait trouvées. L'accent système n'est plus redemandé à chaque frame
  peinte (un `GetProcAddress` + un aller-retour DWM, jusqu'à 240 fois par seconde) : pointeur
  résolu une fois, couleur gardée une seconde. La surface de rendu ne fait plus que grandir au
  lieu d'être refaite à chaque changement de 1 px pendant les ressorts. Et la couche de
  découpe de la pochette est un membre au lieu d'une allocation par frame. Voir §5 (17).
- **2026-12-29 (20)** — extension **3.10** : la file était relue **par ligne et par frame**.
  `queuedUris()` reconstruit un Set sur toute la file du lecteur, et `processRow` l'appelait pour
  chaque ligne. Vue de 200 lignes sur une file de 500 titres : 402 000 copies d'uri par rendu.
  Mesuré en jsdom : 804 Sets nourris de 402 000 éléments deviennent 4 Sets nourris de 2 000, mêmes
  boutons. Côté mod, rien de neuf : le gros candidat (la copie de l'état par frame, avec la
  pochette) était **déjà** éludée par génération depuis une version antérieure. Voir §5 (15).
- **2026-12-29 (19)** — mod **1.7.99** : ce qui restait côté mod. Le balayage OSD garde ses 10 ms
  seulement les 300 premières ms (là où un flash se verrait) puis passe à 60 ms : 200 réveils par
  changement de volume deviennent 58. Et une lecture de fenêtre au premier plan, une fois par
  seconde, alimentait un champ que personne ne lisait — supprimée. Rien d'autre ne restait de
  gros, et je préfère le dire que remuer du code. Voir §5 (14).
- **2026-12-29 (18)** — extension **3.9** : l'observateur de lignes ne travaille plus dans son
  propre callback. Sur un flood de 200 lignes mesuré en jsdom : 202 rescans de la liste touchant
  40 401 éléments deviennent 2 rescans touchant 201, mêmes boutons construits. Aucune ligne du
  mod n'a bougé, donc pas de nouvelle version du mod ni de tag. Voir §5 (13).
- **2026-12-29 (17)** — mod **1.7.98** + extension **3.8** : le pont ne paie plus un intervalle
  de sondage. L'extension tient son `/next` ouvert (`?wait=1`) et le mod répond dès qu'une
  commande est remise — quelques millisecondes au lieu de 0 à 800 — et une demande toutes les
  dix secondes au repos au lieu de 1 250 à l'heure. C'est un `condition_variable`, pas une
  boucle : zéro réveil pendant l'attente. Voir §5 (12).
- **2026-12-29 (16)** — mod **1.7.97** : clang signalait `kBridgeQueueAckSeconds` comme
  inutilisée (`-Wunused-const-variable`) — séquelle de la 1.7.96. Le fil du verdict de file
  compte maintenant ses tranches avec elle. Aucun changement de comportement. Voir §5 (11).
- **2026-12-29 (15)** — mod **1.7.96** : demander un titre ne bloque plus la réponse. La
  commande de file attendait l'extension **dans le chemin de la réponse** (8 s depuis la
  1.7.93) : c'est ça qui figeait l'îlot. Elle est maintenant remise et le verdict arrive en
  message séparé. Voir §5 (10).
- **2026-12-29 (14)** — mod **1.7.95** + extension **3.7** : « l'extension n'a pas trouvé de
  paroles » alors qu'elle venait d'en envoyer 54 lignes — c'était une course entre la réponse et
  l'envoi. Le peak vise maintenant le **dernier** refrain. Et un 429 de la recherche web ne coupe
  plus la réponse. Voir §5 (9).
- **2026-12-29 (13)** — mod **1.7.94** : le prompt de Siri est réécrit, et il y avait un vrai bug
  dessous — la copie française documentait **23** balises contre **26** en anglais, donc
  `SPOTIFY_LYRIC`, `SPOTIFY_LIKED` et `SPOTIFY_PEAK` étaient injoignables en français. Voir §5 (8).
- **2026-12-29 (12)** — mod **1.7.93** + extension **3.6** : le bouton de file est ancré au bord
  gauche de la cellule d'actions, une égalité entre artistes devient une question au lieu d'un
  pari, une commande de file attend 8 s au lieu de 2,5, et le log Windhawk annonce enfin l'index
  des likés. Voir §5 (7).

---

## 1. Questions ouvertes pour l'utilisateur

> Bloquantes. Ne pas trancher à sa place, ne pas patcher à l'aveugle.

| # | Question | Pourquoi elle décide de tout | État |
| :--- | :--- | :--- | :--- |
| Q1 | Au moment du décalage horizontal, **une pilule ou deux** à l'écran ? | Si deux, c'est le `pairBiasX` qui travaille normalement. Si une seule, il se déclenche à tort : vrai bug. | sans réponse |
| Q2 | **« Horizontal offset »** est à combien dans les réglages Windhawk ? | 200 → simple réglage à remettre à 0. 0 + une seule pilule → le biais de paire est en cause. | sans réponse |
| Q3 | La **1.7.91 a-t-elle compilé** dans Windhawk, avec succès ? | Condition pour envoyer la première PR au catalogue. Un fichier jamais compilé se fait rejeter. | sans réponse |

---

## 2. Décisions prises, et pourquoi

> Chronologique inversé. Chaque entrée : la décision, puis la raison — pas l'inverse.

- **2026-12-29 — Mod en raw, extension en téléchargement.** Ses mots : « je veux le raw file
  SEULEMENT pour le notch, le quick-queue je veux juste le télécharger normal ». Ceci contredit
  l'entrée du 2026-12-29 qui disait « les deux fichiers se donnent en raw » : le raw d'un `.js`
  s'affiche dans l'onglet, il ne se récupère pas, alors que le mod se relit très bien en raw.
  Convention retenue : le mod → lien **raw** ; l'extension → la **page du fichier**
  (`github.com/.../blob/main/extensions/quick-queue.js`), d'où le bouton *Download raw file*
  donne exactement `quick-queue.js`. Repli si GitHub change encore : l'archive du tag
  (`.../archive/refs/tags/vX.Y.Z.zip`), qui télécharge pour de vrai, elle.
  Un asset de release ferait un vrai téléchargement en un clic, mais il s'envoie sur
  `uploads.github.com`, hors de portée du bac à sable : essayé le 2026-12-29 pour v1.7.98,
  `EOF`, aucun asset créé. C'est la même limite que l'entrée du 2026-12-29 sur l'archive.
- **2026-12-29 — Le prompt intégré ne prescrit plus de ton ; le ton vient des consignes.**
  Ses mots : « on garde par contre la partie ou il parle chill ». Le prompt disait « naturelle,
  concise, chaleureuse et pertinente » et ses consignes personnalisées disaient autre chose,
  arrivées après en « PRIORITÉ HAUTE » : le modèle réconciliait deux registres à chaque réponse.
  Décision : le prompt décrit les règles et les balises, le registre vient des consignes de
  l'utilisateur ; sans consignes, « direct et chaleureux » par défaut. La partie chill est donc
  conservée — elle est simplement à un seul endroit.
- **2026-12-29 — Une égalité entre artistes ne se tranche pas, elle se demande.**
  Ses mots : « ou que il demande pour etre sur avant de mettre ». Raison : quand plusieurs
  artistes partagent le même score, le premier de la liste est l'ordre de Spotify, pas une
  réponse — c'est comme ça qu'un inconnu se retrouve dans la file. Le choix revient à lui,
  en une phrase : « lequel ? », et nommer l'artiste tranche (+240 dans le score).
- **2026-12-29 — Deux artistes, deux usages : l'un pour chercher les paroles, l'autre pour
  l'affichage.** Ses mots : « on garde celui principal pour les paroles et les autres on fait
  pas la recherche avec mais ils sont affichés ». Raison : la session média de Windows ne
  porte qu'une chaîne, et Spotify n'y met que le premier nom ; envoyer « Justice, Djo » à
  Spicy, LRCLIB, Musixmatch et Netease aurait pu faire rater la correspondance, alors que la
  ligne de l'îlot n'a aucune raison de s'en tenir au premier nom. D'où `artist` (session,
  requêtes) et `artistShown` (pont, dessin), jamais l'un à la place de l'autre.
- **2026-12-29 — Le lien ne sert que ce qui a changé, et pointe la nouvelle version.**
  Ses mots : « quand c'est inchangé donne pas les liens, donne le lien de la nouvelle version
  de ce que tu a modifié ». Ceci contredit l'entrée du 2026-12-29 ci-dessous (« le lien est
  toujours là ») : cette règle-là rendait deux liens à chaque fin de tâche, y compris quand
  rien n'avait bougé, et un lien vers un fichier identique ne dit rien de ce qui a été fait.
  Un fichier inchangé s'annonce en prose, sans URL.
- **2026-12-29 — Le lien est toujours là, même quand rien de code n'a bougé.**
  Ses mots : « j'ai toujours pas les lien ». La règle précédente disait « le fichier touché, et lui
  seul » : appliquée à une tâche qui ne touche que du texte, elle rend zéro lien, donc elle rend
  l'impression qu'il n'y a rien à récupérer. Corrigé : chaque fin de tâche porte **les deux liens
  raw, cliquables**, et en plus l'URL nue sur sa propre ligne (un rendu qui n'interprète pas le
  markdown doit quand même laisser copier). Si un seul fichier a bougé, son lien passe en premier
  et l'autre est marqué « inchangé ».
- **2026-12-29 — Toute ligne de code touchée bump la version, dans les deux fichiers.**
  Extension : `const VERSION` en tête de `quick-queue.js` **et** une section `## Extension x.y` en
  tête de `CHANGELOG.md`. Mod : la ligne `// @version` **et** une section `## x.y.z`, et un tag qui
  porte le même numéro. La raison, ses mots : « oublie pas de modif la version quand tu change
  quelque chose dans le code, que ce soit dans le quick queue et le dynamic notch ». Une version
  est la seule chose qui dit quelle copie tourne chez lui : sans elle, un correctif et une
  régression se ressemblent.
  Application immédiate : l'extension est passée en **3.5** pour le changement de placement, avec
  sa section de changelog. Constat du même jour, non corrigé faute d'accord : le `/ping` du mod
  annonce encore `1.7.83` (l. 38104) alors que `@version` dit `1.7.91` — exactement la faute que
  cette règle interdit, une deuxième copie du numéro qui n'a jamais suivi.
- **2026-12-29 — À la fin d'une tâche : le lien du fichier touché, et lui seul.**
  Mod touché → lien **raw** (« pour le voir en raw »). Extension touchée → lien de
  **téléchargement**. Jamais le lien de l'autre fichier : « si t'as bossé seulement sur le
  dynamic notch, pas besoin de m'envoyer le lien pour le quick-queue ». Et un mail à chaque
  tâche finie, parce que les notifications d'Arena ne lui arrivent pas.
  Ceci complète l'entrée du même jour plus bas : le seul lien qui télécharge vraiment est
  l'archive du dépôt, donc pour l'extension on envoie le raw (clic droit → enregistrer) avec
  l'archive en repli. Un téléchargement par fichier demanderait un asset de release, impossible
  d'ici.
  **Et le lien se donne cliquable** — `[texte](url)`, jamais dans un bloc de code : « le lien
  direct tu peux le faire cliquable, c'est juste pour simplifier, pour que ça aille plus vite ».
  Un lien en bloc de code se copie, un lien cliquable s'ouvre.
  **Ceci contredit le début de cette entrée** (extension → lien de téléchargement) : le 2026-12-29,
  après l'avoir vue à l'usage, il a tranché « le quick-queue c'est le lien en raw ». Donc **les deux
  fichiers se donnent en raw** : le mod pour le relire, l'extension pour la récupérer. L'archive du
  dépôt reste le seul lien qui télécharge vraiment (vérifié octet pour octet, §5), mais elle n'est
  plus ce qu'on envoie — elle ne sert que si le raw ne suffit pas.
- **2026-12-29 — Chaque tâche finie rend un mail, la PR, et un lien qui télécharge.**
  L'utilisateur ne voit pas les notifications d'Arena : sans mail, une tâche finie ressemble à
  une tâche en cours. Et un fichier à récupérer doit arriver par un lien qui télécharge, pas par
  une page où il faut cliquer « Raw » puis enregistrer. Le lien direct est donc l'archive du
  tag : `https://github.com/bearmxxn-oss/dynamic-notch/archive/refs/tags/<tag>.zip`. La raison :
  il a été vérifié que le zip rend les deux fichiers **octet pour octet** et que le `.wh.cpp` y
  garde ses 47 010 lignes CRLF.
- **2026-11-10 — Extension 3.4 : les likés départagent la recherche, ils ne la remplacent pas.**
  L'index ne peut relever qu'un candidat qui a déjà passé le seuil `MIN_SCORE`. Un titre
  inconnu continue de répondre « nothing found ». La raison : une bibliothèque ne doit jamais
  transformer une requête sans réponse en un morceau que personne n'a demandé.
- **2026-11-10 — Dire l'artiste bat la bibliothèque.** `qs starlight muse` est Muse même si les
  likés sont pleins d'un autre Starlight. La raison : ce que l'utilisateur énonce est une
  intention, ce que la bibliothèque contient est une habitude.
- **2026-11-10 — L'artiste se compare par mots entiers, plus par sous-chaîne.** « muse » ne doit
  pas matcher « museum ». Trouvé en écrivant le correctif, pas signalé.
- **2026-11-10 — 1.7.91 : l'accent est la première entrée du groupe `Themes`.** Dans un fichier
  de réglages Windhawk, l'ordre du YAML *est* l'ordre de la page. C'est le seul mécanisme de
  « plus accessible » qui existe, et il n'y en a pas d'autre.
- **2026-11-10 — Les valeurs par défaut compilées de l'accent ont été changées aussi**
  (`AccentMode::Custom`, `ColorF(0xffffff)`). La raison : changer le défaut du YAML ne suffit
  pas, un réglage absent retombait sinon sur l'ancien comportement.
- **2026-11-10 — 1.7.90 : le curseur du prompt est converti depuis `g_siriDraftTextBox`.** Le
  texte commence à `pillRect.left + 62.0f` alors que le clic était converti depuis
  `g_siriInputBox.left` : 62 px, huit caractères. La géométrie d'un clic doit venir de la même
  origine que le dessin.
- **2026-11-10 — Pas de patch de centrage tant que Q1 et Q2 sont ouvertes.** La formule est
  correcte ; patcher à l'aveugle casserait le cas deux pilules, qui marche aujourd'hui.

---

## 3. Impasses — ne pas retenter

- **Les hit boxes de la carte média via l'îlot** (tâche 58) : approche rejetée par l'utilisateur.
- **Éditer un message en le dupliquant**, et **éditer les réponses de l'assistant** : refusés.
- **`collectTracks`** comme nom d'helper dans l'extension : déjà pris (`collectQueueTracks`).
- **Exiger `[data-encore-id]` ou `role="row"` comme condition *unique*** de l'ancre du bouton de
  ligne : chacun exclut une vue différente (le ✓ de recherche / la recherche).
- **Un plafond de writes comme remède au clignotement** : les vraies causes étaient une ancre
  qui changeait à chaque passe et notre propre `<button>` devenu l'ancre. Le plafond seul
  masquait le symptôme.
- **Un harnais de faux DOM non vérifié** : deux fois le harnais était faux avant le code
  (`matches()` / `closest()` ignorant les sélecteurs `.classe`).
- **Ancres de patch multi-lignes en LF contre un fichier CRLF** : utiliser un helper qui insère
  `\r\n`.
- **Écrire un patch dans le fichier de la version précédente** : c'est arrivé, ça a dupliqué une
  clé YAML. Toujours écrire dans un chemin neuf, `assert` avant d'écrire, vérifier après.

---

## 4. Régressions interdites

Son avec deux pilules · pas de carré gris derrière l'îlot · maintien du volume · défilement
complet de Thinking · l'îlot reste ouvert après un choix de menu · `SPOTIFY_ARTIST:` et
`SPOTIFY_ALBUM:` · `1:40` veut dire seek · bouton de file uniquement sur les lignes de titres ·
identité du bouton stable d'une passe à l'autre · l'îlot centré · accent blanc par défaut ·
zéro toast dans l'extension.

---

## 5. Journal des sessions

> Le plus récent **en bas**. Une entrée par session qui a changé quelque chose.

### 2026-11-10 — accent, likés, passation

**Fait**

- `dynamic-1.7.91.txt` : `AccentColorMode` en tête de `Themes`, défaut `custom` + `#ffffff`,
  défauts compilés alignés, branche `auto` explicite et `else → Custom`. `CHANGELOG.md` à jour.
- `quick-queue.js` 3.4 : index des likés (paires titre+artiste, titres, compteur par artiste ;
  1 000 plus récents, reconstruit toutes les heures, 8 s après le démarrage), départage pondéré,
  mots entiers pour l'artiste, journalisation de la raison du choix, `__quickQueue.taste()` et
  `rebuildTaste()`. Harnais `vm` de 13 cas : tous verts, dont le premier qui reproduit le bug.
- Documentation de passation : `AI-README.md`, `CODE-GUIDE.md`, `HANDOFF-PROMPT.md`, ce carnet.
- Dépôt de distribution prêt : `repo/` (workflows release + catalogue, `bump.py`, `install.ps1`,
  `bootstrap.ps1`, `manifest.json`).

**Vérifié** : YAML du mod à 9 groupes, 0 LF orphelin, `AccentColorMode`/`CustomAccentHex`
présents une seule fois ; `node --check` sur l'extension, puis harnais 13/13.

**Non vérifié** : aucune compilation Windhawk (impossible ici) ; l'index des likés n'a jamais
tourné contre un vrai client Spotify — les deux chemins (`LibraryAPI.getTracks` et
`/me/tracks`) sont supposés, pas constatés.

**Incident** : un patch a écrit dans `dynamic-1.7.90.txt` au lieu du 1.7.91, dupliquant une clé
YAML et laissant un CR parasite. Réparé par inversion exacte, les deux fichiers re-vérifiés. La
règle qui en sort est en §3.

**Prochaine action** : obtenir Q3 (compilation) puis envoyer la première PR au catalogue ; ou
obtenir Q1/Q2 et fermer le décalage horizontal.

---

### 2026-12-29 — le dépôt GitHub existe, et où est quoi

**Fait**

- Dépôt `bearmxxn-oss/dynamic-notch` mis en place : `mods/dynamic-notch.wh.cpp`,
  `extensions/` (vide, voir plus bas), `docs/{AI-README,CODE-GUIDE,NOTES}.md`,
  `CHANGELOG.md`, `README.md`, `LICENSE` (MIT), `.gitattributes`, `.gitignore`.
- `mods/dynamic-notch.wh.cpp` est la copie **octet pour octet** de `dynamic-1.7.91.txt`
  (`cmp` identique, md5 `950b7fe7572b68023ce6738d441552c6`, 47 010 lignes CRLF). Le seul
  changement est le nom : `.txt` → `.wh.cpp`. `.gitattributes` déclare `*.wh.cpp -text` pour
  que git ne normalise jamais les fins de ligne, sur aucune plateforme.
- `README.md` réécrit pour le dépôt : ce qu'est le mod, où est quoi, l'état, la
  compilation, la vérification. `docs/NOTES.md` reste en français, le reste en anglais.

**Vérifié** (sur la copie du dépôt, pas sur l'original)

- 0 LF orphelin ; 47 010 lignes CRLF ; une seule ligne `// @version`, valeur `1.7.91`.
- Le bloc de réglages parse : 9 groupes, dans l'ordre Gemini 32, Appearance 16, Themes 29,
  Animations 13, Modules 28, Lyrics 13, Indicators 10, Behavior 6, Shortcuts 18 — 165 clés.
- `Themes[0] = AccentColorMode` (`custom`, options `custom`/`auto`/`system`),
  `Themes[1] = CustomAccentHex` (`#ffffff`), et les défauts compilés disent la même chose
  (lignes 1614–1615 : `AccentMode::Custom`, `ColorF(0xffffff)`). La 1.7.91 est donc bien
  celle qui est dans le dépôt.
- Accolades et parenthèses : **0 et 0** après retrait des chaînes et des commentaires. Le
  comptage naïf de `CODE-GUIDE` §10 affiche −1 et +6 sur ce fichier : ce sont des caractères
  à l'intérieur de littéraux, pas un déséquilibre. Le contrôle naïf ne doit pas être lu comme
  un échec — le raffiner plutôt que « réparer » le fichier.
- Tous les repères de ligne de `AI-README` §4 tombent juste (1308, 1603, 1971, 2337, 2354,
  2522, 5034, 6779, 6841, 16816, 17648, 37618, 38247, 45013, 46707, 46804, 46856).
- Aucun secret en dur : pas de clé `AIza…`, pas de client secret, pas de clé privée. Le
  client OAuth Drive et la clé Gemini sont des réglages, lus et stockés localement.
- `PositionOverlayWindow` (6841) tel que décrit : `biasX` dans les deux cas centrés, puis
  `offsetX`, puis `ResolveOffsetY`, puis le `Wh_Log` « Island position » une fois par valeur.

**Non vérifié**

- `quick-queue.js` (extension 3.4, ~1 197 lignes) **n'est pas dans le dépôt** : il n'a pas été
  fourni cette session. `extensions/README.md` le dit à sa place. Rien de l'extension n'a donc
  pu être relu, ni passé à `node --check`, ni à un harnais `vm`.
- `repo/` décrit au 2026-11-10 (workflows release + catalogue, `bump.py`, `install.ps1`,
  `bootstrap.ps1`, `manifest.json`) n'a pas été fourni non plus : il n'existe pas ici. Aucun
  workflow n'a été inventé à sa place.
- Aucune compilation Windhawk (impossible depuis ce poste). **Q3 reste sans réponse.**

**Ceci contredit l'entrée du 2026-11-10** sur un point : le dépôt n'est plus « prêt » sous
`repo/` avec son outillage ; il est en place, à plat, sans outillage de release. Rien n'a été
supprimé — cet outillage n'est jamais arrivé.

**Prochaine action** : importer `quick-queue.js` dans `extensions/`, puis répondre à Q1, Q2,
Q3 (§1).

---

### 2026-12-29 (2) — l'extension est arrivée, et c'est la 3.3

**Fait**

- `extensions/quick-queue.js` : copie **octet pour octet** de `quick-queue.txt` (md5
  `2321a8b28147efc394d63ca35de7395c`, 1 046 lignes, LF, fin de fichier neuve). Seul le nom
  change. `.gitattributes` gagne `*.js text eol=lf`.
- `extensions/README.md` réécrit : le fichier est là, quel numéro il porte, ce que la 3.4
  ajoute et qui **n'y est pas**, l'installation, ce qui a été vérifié, ce qui reste en
  suspens.
- `README.md` et `docs/AI-README.md` disent désormais la même chose : **3.3 dans l'arbre,
  3.4 dans les documents**.

**Vérifié**

- `node --check` : parse.
- Test `vm` jetable sur un faux client (`/tmp`, pas dans le dépôt) : le module s'évalue,
  enregistre son écouteur `load`, journalise `waiting for PlayerAPI`, démarre quand
  `PlayerAPI` apparaît, journalise `v3.3 ready`, expose `window.__quickQueue`, et
  `strip("qs starlight")` rend `starlight`. Aucune erreur non rattrapée. Ce n'est **pas** le
  harnais 13 cas, qui n'a pas été fourni.
- Le protocole a été relu **des deux côtés** : `GET /ping` (`app: "dynamic-notch"`),
  `GET /next` → `{id, verb, target}`, `POST /result` `{id, ok, message}`, `POST /state`,
  `POST /lyrics`. Les quatre routes et les cinq verbes (`play`, `queue`, `queskip`, `liked`,
  `lyrics`) correspondent au routeur du mod (l. 38099 et suivantes). Rien ne traverse le
  socket à part un verbe et une cible.

**Ce que la 3.4 a et que ce fichier n'a pas** (à ne pas raconter autrement) : l'index des
likés (1 000 plus récents, reconstruit toutes les heures), les poids `+240` / `+24…+80` /
`+40`, la raison du choix dans le journal, `__quickQueue.taste()` et `rebuildTaste()`. Le
scorer d'ici est celui de la 3.3 : exact `+100`, `+55`, `+80`, mot partagé `+12`, mot
d'artiste `+18`, plancher `MIN_SCORE = 12`, et le journal dit `search picked … of N
candidate(s)` sans nommer la bibliothèque.

**Trouvé en passant, non corrigé**

- **Le `/ping` du mod annonce `"version":"1.7.83"`** (l. 38104) alors que `// @version` dit
  1.7.91. C'est une deuxième source de version, exactement ce que §5 du `CODE-GUIDE`
  interdit. Inoffensif : l'extension ne fait que le journaliser. Non touché parce qu'un
  changement du `.wh.cpp` demande une version et une entrée de changelog.
- **Résidus de la version d'avant 3.0 dans l'extension** : `rawKeyHandler`, `contextItem`,
  `topbarButton`, `settingsItem`, `PLUS_ICON`, `lastPointer`, `ID_RE` sont déclarés et jamais
  lus, avec leurs titres de section (« the key », « right-click entry », « settings, in the
  profile menu »). Inertes. Laissés : nettoyer n'est pas importer.
- **`start()` suppose que le global `Spicetify` existe** : `Spicetify?.Platform?.PlayerAPI`
  ne protège pas d'un identifiant non déclaré, donc un `load` qui arrive avant le global
  lève un `ReferenceError` dans l'écouteur. Le chemin normal (Spicetify déjà défini) n'est
  pas concerné. Juste noté.

**Non vérifié**

- Rien n'a tourné dans un vrai client Spotify : le bouton de ligne, la lecture de l'URI par
  la fibre React et chaque appel `Spicetify.*` restent des suppositions. Même position que
  celle écrite pour 3.0 à 3.4.
- Aucune compilation Windhawk. Q3 toujours sans réponse.

**Prochaine action** : récupérer le vrai fichier 3.4 (ou me dire que la 3.3 est la version
courante et que la 3.4 a été perdue), puis Q1/Q2/Q3 (§1).

---

### 2026-12-29 (3) — la 3.4 est arrivée, et elle fait ce que le changelog dit

**Fait**

- `extensions/quick-queue.js` remplacé par la **3.4** : copie octet pour octet de
  `quick-queue-2.txt` (md5 `3973c664750e77aa86fe9fe36631a0ef`, 1 197 lignes, LF, aucune ligne
  CR). Seul le nom change.
- Le delta contre la 3.3 est exactement celui que le changelog décrit : **+154 / −3**, et les
  ajouts sont `emptyTaste`, `tasteRemember`, `likedPage`, `buildTaste`, `affinityOf`,
  `startTaste`, les mots entiers pour l'artiste (`muse` ≠ `museum`), le `+240` d'un artiste
  nommé, l'affinité conditionnée par `MIN_SCORE`, la raison dans le journal du choix,
  `["taste", startTaste]` dans `start()`, et `__quickQueue.taste()` / `rebuildTaste()`.
- `extensions/README.md` réécrit pour la 3.4 (ce que la 3.3 n'avait pas, ce qui a été vérifié,
  ce qui ne l'a pas été). `README.md` et `docs/AI-README.md` repassent en 3.4.

**Vérifié**

- `node --check` : parse.
- Vérification `vm` sur un faux client, calquée sur le cas que la 3.4 existe pour corriger, et
  avec la réponse de Spotify qui liste **le Superman Lovers en premier** et le Muse dans les
  likés :
  - `taste()` → `{tracks: 3, artists: 2, source: "liked songs"}` ;
  - `search("starlight")` → **Muse**, journal `search picked Starlight - Muse of 2
    candidate(s), in liked songs` ;
  - `search("starlight superman")` → **The Superman Lovers**, c'est-à-dire que nommer
    l'artiste bat la bibliothèque ;
  - `search("zzzz nothing like this")` → `null`, la bibliothèque ne sauve pas un candidat
    hors sujet ;
  - `v3.4 ready`, `window.__quickQueue` exposé, **0 erreur**.
- Le protocole est inchangé : mêmes quatre routes (`/ping`, `/next`, `/result`, `/state`,
  `/lyrics`) et les cinq verbes, toujours conformes au routeur du mod (l. 38099).

**Trouvé en passant, non corrigé**

- **La raison du choix n'a que deux mots pour trois cas.** `affinity >= 240` → `in liked
  songs`, tout le reste au-dessus de zéro → `liked artist`. Donc un **titre** liké porté par
  un autre artiste (`+40`) est journalisé `liked artist`. C'est visible dans la vérification
  ci-dessus : le Superman Lovers ressort avec `liked artist` alors que c'est un titre liké, pas
  un artiste. Le score est bon, le mot est faux. Corriger, c'est modifier l'extension — donc
  une version, pas une description.
- **Les résidus d'avant 3.0 sont dans la 3.4 expédiée aussi** (`rawKeyHandler`, `contextItem`,
  `topbarButton`, `settingsItem`, `PLUS_ICON`, `lastPointer`, `ID_RE`, et leurs titres de
  section). La 3.3 n'y était pour rien : ce n'était pas un fichier abîmé.
- Le `/ping` du mod annonce toujours `"version":"1.7.83"` sous `@version 1.7.91` (l. 38104).
  Inchangé, toujours pas touché, toujours à faire avec une version et un changelog.

**Ceci corrige l'entrée précédente** (2026-12-29 (2)) sur un point : la 3.3 n'était pas un
recul de version ni une perte, c'était le mauvais fichier au moment de l'envoi. Les deux
fichiers ont existé et le second est celui du client. L'entrée reste, elle n'est pas réécrite.

**Non vérifié**

- Rien n'a tourné dans un vrai Spotify : le bouton de ligne, la lecture de l'URI par la fibre
  React, et surtout **la forme exacte de `LibraryAPI.getTracks`** (`items` / `contents.items` /
  `tracks.items`) restent supposées. Le second chemin, `/me/tracks`, n'a pas été exercé non
  plus.
- Aucune compilation Windhawk. Q3 toujours sans réponse.

**Prochaine action** : Q1, Q2, Q3 (§1). Puis, si le client se comporte comme la vérification,
la première PR au catalogue.

### 2026-12-29 (4) — tag v1.7.91, et quel lien télécharge vraiment

**Fait**

- Release **`v1.7.91`** créée sur `main`, titre « Dynamic Notch 1.7.91 — extension 3.4 », corps
  reprenant les deux sections du changelog et les trois étapes d'installation.
- **Aucun asset attaché** : `uploads.github.com` n'est pas joignable depuis cet atelier, la
  première tentative (`gh release create` avec les deux fichiers) a échoué sur un `EOF` et n'a
  rien laissé derrière elle — ni release, ni tag. La seconde, sans fichier, a marché.
- Convention écrite en §2 : à la fin d'une tâche, un mail, la PR, et un lien qui télécharge.

**Vérifié**

- `https://github.com/bearmxxn-oss/dynamic-notch/archive/refs/tags/v1.7.91.zip` répond
  `content-disposition: attachment`, 657 815 octets, et le zip décompressé rend les deux
  fichiers **aux bons md5** : mod `950b7fe7572b68023ce6738d441552c6`, extension
  `3973c664750e77aa86fe9fe36631a0ef`. Le `.wh.cpp` y garde **47 010 lignes CRLF, 0 LF
  orphelin** — l'archive ne touche pas aux fins de ligne, ce qui n'était pas acquis d'avance.
- `https://github.com/…/raw/main/mods/dynamic-notch.wh.cpp` répond 302 vers
  `raw.githubusercontent.com`, qui sert le fichier en `text/plain` : le navigateur **affiche**
  le fichier au lieu de le télécharger. Bon pour lire, mauvais pour récupérer un fichier.

**Non vérifié**

- Les liens par fichier (`/releases/latest/download/<fichier>`) demandent un asset, donc un
  poste qui peut joindre `uploads.github.com` ou un workflow GitHub Actions. Aucun des deux
  n'existe ici : ne pas promettre ces URL.

**Prochaine action** : Q1, Q2, Q3 (§1).

### 2026-12-29 (5) — extension 3.5 : le bouton à gauche du ✓

**Le symptôme, dans ses mots** : « le bouton est sensé être sur la gauche et pas la droite,
sinon ça casse l'alignement du temps avec la rangée du temps ». La capture montre, sur la
rangée survolée, `5:00` · `✓` · *notre bouton* · `⋯`, et l'heure décalée par rapport aux
rangées voisines.

**La cause** : `processRow` insérait avant **le dernier `<button>` de la rangée**, donc avant le
menu « ⋯ », et non avant le ✓. Le bouton atterrissait entre les deux, dans la cellule de fin, du
côté où l'heure est alignée. Le ✓ de cette vue n'est pas un `<button>` : aucune des deux règles
d'ancre ne pouvait le voir.

**Fait** (`extensions/quick-queue.js`, version `3.5`)

- `findQueueAnchor(row)` remplace la recherche inline : 1) dernier `<button>` portant
  `aria-checked` (le plus à droite, pas le premier — une rangée en mode sélection a aussi une
  case à cocher `aria-checked` dans la cellule d'index), 2) dernier `<button>` dont le libellé dit
  like/save, 3) sinon l'élément juste avant le menu « ⋯ » **dans la même cellule** — c'est ce cas
  qui règle la capture —, 4) sinon le dernier bouton.
- L'insertion reste `insertBefore`, donc le bouton est à gauche de l'ancre et la marge de 12 px
  est de son côté droit : rien à sa droite ne bouge.
- `CHANGELOG.md` gagne `## Extension 3.5` en tête ; `extensions/README.md` et `README.md` suivent.

**Vérifié** — vrai DOM (jsdom 31, installé dans `/tmp`, pas dans le dépôt), cinq formes de
rangée, deux passes chacune :

```
PASS  playlist + case de sélection      [queue] tick more   cellule durée intacte
PASS  ✓ en <button> simple              [queue] tick more   cellule durée intacte
PASS  recherche, like seul              [queue] tick        cellule durée intacte
PASS  ✓ en <div> marqué (la capture)    [queue] tick more   cellule durée intacte
PASS  menu « ⋯ » seul                   [queue] more        cellule durée intacte
```

**Et le harnais sait échouer** : lancé sur la 3.4, il donne `tick [queue] more` sur la forme de
la capture, et `[queue] cb` dans la cellule d'index quand la case de sélection est là — deux
échecs sur cinq. C'est ce qui autorise à croire les cinq PASS.

**Non-régression** : le scorer et l'index des likés rendent exactement les mêmes réponses qu'en
3.4 (`starlight` → Muse, `starlight superman` → The Superman Lovers, du bruit → `null`).

**Non vérifié**

- Le vrai client. La forme de la rangée est déduite d'une capture, pas lue dans le DOM de
  Spotify : les quatre règles ci-dessus sont l'ordre de repli, pas une affirmation sur celle qui
  se déclenche chez lui. Si le bouton n'est toujours pas à gauche, ce qu'il faut, c'est
  `__quickQueue.processRow(row)` puis regarder la cellule dans l'inspecteur — ou me dire laquelle
  des quatre formes s'affiche.
- Aucune compilation Windhawk (le mod n'a pas bougé). Q3 toujours sans réponse.

**Prochaine action** : qu'il regarde une rangée survolée ; puis Q1/Q2/Q3 (§1).

---

### 2026-12-29 (6) — 1.7.92 : la ligne artiste vient de l'extension

**La demande, dans ses mots** : « dans le notch ça affiche pas tout le monde qui a fait la
musique », puis « on garde celui principal pour les paroles et les autres on fait pas la
recherche avec mais ils sont affichés ». La capture montre Spotify : la carte Windows écrit
« Justice » sous *The Night's Coming (feat. Djo)*, le panneau File d'attente écrit « Justice,
Djo ».

**Le diagnostic** : l'îlot a une seule source pour cette ligne, `properties.Artist()` de la
session média de Windows (l. 8559 avant le changement), recopiée telle quelle et jamais coupée
(le marquee fait défiler). Spotify n'y met que le premier nom. L'îlot ne perd donc pas Djo : il
ne le reçoit jamais. La liste complète existait pourtant déjà sur la machine — l'extension poste
sur `/state`, à chaque changement de piste, `uri`, `name`, `artist` (`artists.join(", ")`),
`album` ; le mod rangeait ce corps dans `g_bridgeStateJson` et le commentaire disait « nothing
reads it yet ».

**Fait** (`mods/dynamic-notch.wh.cpp`, 1.7.92)

- `MediaSnapshot` gagne `artistShown`. `artist` reste la chaîne de la session et continue de
  partir chez Spicy, LRCLIB, Musixmatch et Netease ; `MediaArtistShown()` choisit entre les deux
  pour le dessin, et rien d'autre ne lit le nouveau champ.
- `MediaBridgeArtistList()` lit `/state` et ne l'applique que si `name` égale le titre de la
  session **et** si le premier nom de la liste égale l'artiste de la session (`_wcsicmp`), et
  seulement s'il y a plus d'un nom. Un corps en retard d'une piste ne peut pas renommer la piste
  courante ; un lecteur autre que Spotify garde sa propre chaîne.
- `drawTextBlock` dessine `MediaArtistShown(media)`. La comparaison de repaint gagne le champ :
  sans elle, l'arrivée du `/state` ne redessinait rien.
- Une ligne de log quand la liste est appliquée :
  `Media: artist line completed by the extension: Justice, Djo`.

**Vérifié ici** : accolades et parenthèses équilibrées hors chaînes et commentaires (comptage
avant/après, identique), 47 084 lignes, toutes CRLF, zéro LF seul, pas de BOM, et chaque ancre
remplacée était unique dans le fichier.

**Non vérifié**

- Aucune compilation Windhawk, aucun Spotify : la 1.7.92 n'a jamais tourné. C'est la même limite
  que depuis le début — Q3 reste ouverte pour 1.7.91 comme pour celle-ci.
- Le délai : le `/state` arrive après le changement de piste, donc la ligne se complète environ
  une seconde plus tard. Si ça se voit trop, la suite est de faire pousser le `/state` au moment
  du changement plutôt que de toucher la transition.
- La garde est stricte (titre exact, premier nom exact). Si le log n'apparaît jamais, c'est elle
  qui refuse : comparer `name` et `artist` du `POST /state` avec ce que la session annonce, et
  élargir la règle avec ces deux chaînes en main — pas à l'aveugle.
- Les crédits complets (compositeurs, producteurs, interprètes) restent dehors : ils ne sont pas
  dans la piste, il faut l'écran Crédits de Spotify via le pont, et un endroit où l'afficher.

**Prochaine action** : qu'il compile la 1.7.92 et regarde si la ligne du log apparaît quand une
collaboration passe.

---

### 2026-12-29 (7) — 1.7.93 / 3.6 : le bouton à gauche pour de vrai, et une question au lieu d'un pari

**Ce qu'il rapporte, dans ses mots** : « le bouton est toujours pas a gauche des fois, des fois a
droite et des fois a gauche », et « le quick-queue taste j'ai pas compris la ». La capture montre
une rangée survolée avec `5:49` · ✓ · *notre bouton* · `⋯` : le bouton est encore à droite du ✓
sur cette rangée-là.

**Pourquoi le côté variait.** La 3.5 cherchait le ✓ et le `⋯` **par leur libellé**
(`MORE_LABEL_RE`). Sur les rangées où le libellé correspondait, le bouton partait à gauche ; sur
les autres, la règle tombait sur « le dernier bouton de la rangée », qui est le `⋯` lui-même —
c'est-à-dire la droite du ✓. Deuxième mécanisme, probable et non prouvé : dans les vues où le ✓
n'apparaît qu'au survol, React l'insère **avant** notre bouton, donc le bouton se retrouve à
droite tant que rien ne le replace.

**Pourquoi le « ça n'a pas répondu à temps » alors que ça marchait.** Le mod attendait 2,5 s
(`kBridgeAckSeconds`) ; en face, l'extension interroge le pont toutes les 800 ms, cherche sur
Spotify, et pour `qs` attend encore jusqu'à 1,5 s que le titre arrive en tête de file. La
commande passait, la réponse arrivait après la fin de l'attente, et le message affirmait « rien
n'a été ajouté à la file » — un mensonge.

**Fait** (`extensions/quick-queue.js` **3.6**, `mods/dynamic-notch.wh.cpp` **1.7.93**)

- L'ancre ne dépend plus d'aucun libellé : le dernier bouton de la rangée est le `⋯` par
  position, son voisin de gauche est l'ancre (sauf si c'est une durée), et s'il n'y en a pas,
  c'est le premier enfant de la cellule. Le bouton est donc **toujours** le premier enfant de la
  cellule d'actions, et chaque passe le réaffirme : un bouton poussé à droite revient.
- Une égalité entre artistes différents ne met rien en file et renvoie les candidats
  (`ambiguous: « Touch » - Daft Punk / « Touch » - KATSEYE - nothing queued, name the artist`).
  Deux éditions d'un même enregistrement, ou deux fois le même artiste, ne sont pas une question.
- `/state` porte `tasteLiked`, `tasteArtists`, `tasteSource` (en chaînes : le lecteur JSON du mod
  ne prend que les valeurs entre guillemets), et le mod écrit
  `Quick queue: N liked track(s), M artist(s), source …` dans le log Windhawk quand ça change.
  C'est la seule façon de voir l'index sans la console du navigateur.
- `queue` et `queskip` attendent 8 s (`kBridgeQueueAckSeconds`) ; `play`, `liked` et `lyrics`
  gardent 2,5 s. Le message d'expiration dit maintenant que la commande est partie et qu'il faut
  regarder la file, au lieu d'affirmer que rien n'a été fait.

**Vérifié** — vrai DOM (jsdom 31, installé dans `/tmp/qqtest`, hors dépôt), six formes de
rangée : ✓ en `<button aria-checked>`, ✓ en `<button>` sans libellé, ✓ en `<div>` marqué, ✓ en
`<div>` nu, rangée sans ✓, `⋯` seul dans une cellule à côté de la durée. Sur les six : bouton
premier enfant de la cellule, deuxième passe qui ne le bouge pas, et bouton poussé à droite qui
revient. Le même harnais sur la **3.5** échoue sur la forme du `⋯` sans libellé (bouton en
position 1) et sur sa réparation. C'est ce qui autorise à croire les six PASS.

**Non vérifié**

- Le vrai client. La forme exacte de sa rangée reste déduite d'une capture.
- L'hypothèse « React insère le ✓ avant notre bouton au survol » n'est pas prouvée ; elle est
  couverte par le test de dérive, qui ne dit pas si le mécanisme est celui-là.
- **L'index des likés.** Si `Quick queue: 0 liked track(s)` apparaît, c'est que
  `LibraryAPI.getTracks` et `/me/tracks` échouent tous les deux dans son build — et c'est alors
  la vraie cause du mauvais morceau sur `touch` et `starlight`, pas le score.
- Le `1.7.93` n'a jamais été compilé au moment d'écrire ces lignes.

**Et la 1.7.92, elle, tourne** : compilée, la ligne artiste s'affiche en entier (« ça marche
nickel »).

**Prochaine action** : qu'il installe la 3.6 et la 1.7.93, puis lise la ligne `Quick queue: …`
du log Windhawk. Si l'index est vide, chercher laquelle des deux voies échoue avant de toucher au
score ; ensuite seulement, chercher dans la playlist en cours avant la recherche globale (§6).

---

### 2026-12-29 (8) — 1.7.94 : le prompt de Siri réécrit, et les trois balises qui manquaient

**La demande** : « tu veux tenter de refaire le prompt de siri dans mon notch ? on garde par
contre la partie ou il parle chill ».

**Le bug trouvé en le lisant.** Le prompt existe en deux copies écrites à la main dans
`mods/dynamic-notch.wh.cpp`, une française et une anglaise. Comptage des balises citées :
**23 en français, 26 en anglais**. Les trois manquantes — `SPOTIFY_LYRIC`, `SPOTIFY_LIKED`,
`SPOTIFY_PEAK` — sont implémentées et fonctionnent (l. 37990, 38026, 38052). En français, le
modèle n'était donc jamais informé de leur existence : « va à cette ligne », « mets mes likés »
et « saute au refrain » ne déclenchaient rien, sans la moindre erreur. C'est un défaut de
documentation, pas de code, et il ne pouvait pas se voir à l'usage.

**Fait** (`mods/dynamic-notch.wh.cpp`, 1.7.94, et un outil)

- Les deux copies réécrites, **même ordre, mêmes 26 balises** : identité, mise en forme (4
  règles), puis une ligne par balise — ce qu'elle fait, les formulations qui la déclenchent, son
  exception. Avant, quatre paragraphes de 400 caractères mélangeaient balise, règles et exemples,
  et le même exemple (« mets ça juste après ») servait aux deux balises de file.
- Le prompt ne prescrit plus de registre : il délègue aux consignes personnalisées (§2), avec
  « direct et chaleureux » comme repli quand il n'y en a pas.
- La réponse `ambiguous` de l'extension 3.6 est décrite : rien n'est en file, il faut demander
  lequel avec les noms et les artistes renvoyés.
- Réparé au passage : la balise de file française répétait « si elle répond qu'elle ne répond
  pas » deux fois dans la même phrase, et la règle « pas de session audio pour cette app » était
  dans la ligne volume en anglais mais reléguée à la fin du bloc en français.
- `tools/prompt-tag-check.py` : extrait les balises des deux copies et échoue si les ensembles
  diffèrent. C'est le garde-fou qui aurait attrapé les trois.

**Vérifié** — `python3 tools/prompt-tag-check.py` : 26 / 26, et lancé sur la version précédente
il nomme exactement `SPOTIFY_LIKED`, `SPOTIFY_LYRIC`, `SPOTIFY_PEAK`. Accolades et parenthèses
équilibrées à l'identique (7882 / 28691), 47 115 lignes toutes CRLF, zéro LF seul, et chaque
ligne du bloc remplacé a un nombre pair de guillemets non échappés.

**Non vérifié**

- Aucune compilation Windhawk. Le bloc est du C++ à concaténation de littéraux : il parse sur le
  papier, il n'a pas été compilé.
- Le ton obtenu dépend des consignes personnalisées, qui sont dans ses réglages Windhawk et pas
  dans ce dépôt. Si le résultat est trop familier ou pas assez, c'est là qu'il faut regarder
  d'abord, pas dans le prompt.
- Le prompt anglais n'est pas relu par lui ; il est aligné sur le français, rien de plus.

**Prochaine action** : qu'il compile la 1.7.94 et lui parle normalement ; si une balise ne part
pas, la ligne du prompt correspondante est maintenant la seule à corriger.

---

### 2026-12-29 (9) — 1.7.95 / 3.7 : les paroles qui arrivent après la réponse, et le peak

**Ce qu'il rapporte** : « met le peak du son » → *« L'extension n'a pas trouvé de paroles pour ce
titre (lyrics: 54 lines, synced, from cosmos). »* Deux informations contradictoires dans la même
phrase. Et : « le peak c'est vers 3:20 », donc la balise visait trop tôt.

**La cause** : ce sont deux requêtes séparées. L'extension poste les lignes sur `/lyrics` **sans
attendre** (`fetch(...)` non attendu dans `reportLyrics`), puis poste sa réponse sur `/result`. La
réponse pouvait arriver avant les lignes ; le mod relisait son tampon, le trouvait vide, et
concluait « pas de paroles » en citant le verdict de l'extension qui disait le contraire.

**Fait**

- `extensions/quick-queue.js` **3.7** : le POST des paroles est attendu, et un échec est loggé au
  lieu de disparaître. La course ne peut plus se produire.
- `mods/dynamic-notch.wh.cpp` **1.7.95** : ceinture et bretelles — si la réponse de l'extension
  annonce des lignes (`lyrics:` sans `none`), le mod attend jusqu'à 600 ms qu'elles arrivent avant
  de conclure.
- `SiriFindPeakLine` rend la **dernière** occurrence de la ligne qui revient le plus, plus la
  première : le peak d'un titre est son dernier refrain, pas celui de la moitié du morceau.
- Un **429 avec la recherche web** ne coupe plus la réponse : les requêtes « groundées » ont leur
  propre quota, petit en gratuit ; la même question repart sans l'outil, et le log le dit.

**Vérifié** : accolades et parenthèses équilibrées, 47 142 lignes toutes CRLF, zéro LF seul,
ancres uniques. Les chemins ont été lus, pas exécutés.

**Non vérifié**

- Aucune compilation Windhawk, aucun Spotify : ni la course, ni le peak ne sont prouvés ici.
- Le quota de la recherche web : je ne sais pas si son 429 vient de là ou des tokens de sortie ;
  le code traite les deux cas sans le dire précisément, et le log tranchera.
- Que 3:20 soit bien le dernier refrain de « Touch » : il le dit, le code ne fait que suivre la
  ligne la plus répétée.

**Prochaine action** : compiler la 1.7.95 + 3.7 et redire « met le peak du son » ; si ça pointe
encore ailleurs, la ligne visée est dans le log et c'est la détection de répétition qu'il faudra
regarder, pas le seek.

---

### 2026-12-29 (10) — 1.7.96 : la file ne bloque plus la réponse

**Ce qu'il rapporte** : « quand je lui dit de mettre un son, le dynamic freeze, et ne répond
plus ». Aucune trace, aucun log : juste l'îlot qui ne réagit plus.

**La cause la plus probable, et la seule chose du chemin qui bloque des secondes** : la balise de
file attendait la réponse de l'extension *à l'intérieur* du tour de conversation
(`SiriBridgeRun` appelé depuis `SiriExecutePcCommand`, lui-même dans la boucle de streaming). En
face : 800 ms de sondage, une recherche Spotify, puis pour `qs` jusqu'à 1,5 s d'attente que le
titre arrive en tête de file. Depuis la 1.7.93 la fenêtre était de **8 s** — un blocage court est
devenu un gel visible. Et pendant ce temps la phase reste « en cours » : plus de streaming, plus
de nouveau prompt accepté.

**Fait** (`mods/dynamic-notch.wh.cpp`, 1.7.96)

- `SiriBridgeRun` coupé en deux : `SiriBridgePost` (remet la commande, rend un identifiant) et
  `SiriBridgeWaitFor` (attend la réponse). `SiriBridgeRun` reste pour `play`, `liked`, `lyrics`,
  dont la réponse *est* le texte rendu.
- `SiriSpotifyQueue` remet la commande et rend la main tout de suite : « Je cherche « X » et je le
  mets dans la file. » Le verdict arrive ensuite sur un fil détaché et devient un message à part
  (`SiriQueueVerdict`) : les mots de l'extension quand elle en a, la liste des candidats quand
  elle n'a pas su choisir, ou « regarde la file, le titre y est peut-être déjà ».
- Le fil détaché s'arrête avec le mod (`g_stopEvent`) et n'écrit plus une ligne de log toutes les
  100 ms : la boucle attend par tranches, le log de timeout est repassé dans le chemin synchrone.

**Vérifié** : accolades et parenthèses équilibrées, 47 208 lignes toutes CRLF, zéro LF seul,
ancres uniques. Lu, pas exécuté.

**Non vérifié**

- Aucune compilation Windhawk, et le gel n'a jamais été reproduit ici : je ne peux pas prouver que
  c'était le chemin de la réponse plutôt qu'autre chose. C'était le seul endroit du chemin qui
  bloquait plusieurs secondes, et il ne bloque plus du tout.
- Un message qui arrive tout seul dans la conversation est nouveau : si ça gêne, la variante est
  de le fondre dans la bulle précédente.

**Prochaine action** : compiler la 1.7.96 et redemander un titre. Si ça fige encore, le gel n'est
pas là — et alors c'est la recherche Spotify de l'extension qu'il faut regarder (le client entier
se bloque pendant `CosmosAsync`), pas le mod.

---

### 2026-12-29 (11) — 1.7.97 : l'avertissement clang sur une constante devenue inutile

**Ce qu'il rapporte** : une ligne de clang dans l'éditeur Windhawk —
`Unused variable 'kBridgeQueueAckSeconds'`, ligne 37665, sévérité 4.

**La cause** : ma faute, et elle date de la 1.7.96. En sortant l'attente du chemin de la réponse,
`SiriSpotifyQueue` a cessé de lire `kBridgeQueueAckSeconds` ; la constante décrite juste au-dessus
comme « how long a tag waits » ne décrit plus rien. Le fil détaché, lui, comptait
`for (int slice = 0; slice < 80; ++slice)` — huit secondes en dur, le même nombre écrit ailleurs.

**Fait** (`mods/dynamic-notch.wh.cpp`, 1.7.97)

- Le fil du verdict compte ses tranches depuis la constante :
  `const int slices = static_cast<int>(kBridgeQueueAckSeconds * 10.0);`.
- Le commentaire de la constante dit maintenant ce qu'elle est : la fenêtre du verdict **tardif**,
  pas celle d'une balise qui attend dans la réponse.
- Rien d'autre n'a bougé : mêmes huit secondes, mêmes messages, même fichier.

**Vérifié** : 47 210 lignes toutes CRLF, zéro LF seul, et des comptes de ponctuation identiques à
la 1.7.96 à une paire de parenthèses près — celle du `static_cast`. Les comptes bruts ne sont pas
équilibrés (il y a des accolades dans les chaînes et les commentaires) ; ils n'ont pas bougé, et
c'est tout ce que je peux affirmer.

**Non vérifié**

- Que ce soit le seul avertissement du build : il a copié une ligne, je ne vois pas les autres.
- Aucune compilation Windhawk ici ; l'avertissement vient de chez lui, pas de moi.

**Prochaine action** : recompiler la 1.7.97. Si une autre ligne clang apparaît, même traitement :
garder la ligne et son numéro, et supprimer ou réutiliser — pas de `#pragma` pour faire taire.

---

### 2026-12-29 (12) — 1.7.98 / 3.8 : le pont cesse de sonder

**Sa demande** : « et t'as un moyen de rendre le pont plus rapide entre le notch et le mod
spicetify? sans prendre trop de perf ».

**Où partait le temps** : la commande était posée dans `g_bridgePending` au moment où l'îlot la
créait, et personne ne la lisait avant le prochain `/next` — jusqu'à 800 ms plus tard. Le retour
payait la même chose : `SiriBridgeWaitFor` regardait sa table toutes les 50 ms. Le reste du délai
(recherche Spotify, mise en file) n'est pas au mod : c'est l'extension qui le paie.

**Fait**

- `GET /next?wait=1` : le mod **garde la requête ouverte** jusqu'à ce qu'une commande soit remise,
  ou dix secondes (`kBridgeHoldSeconds`). La réponse part à la milliseconde où la commande arrive.
- L'attente est un `std::condition_variable` (`g_bridgeCv`), réveillé par `SiriBridgePost` et par
  `POST /result`. Ce n'est pas une boucle : une requête tenue ne réveille rien tant qu'il n'y a
  rien à dire. `SiriBridgeWaitFor` utilise la même variable et ramasse la réponse à l'instant où
  `POST /result` la dépose, au lieu de la demander 20 fois par seconde.
- La requête tenue tourne **sur son propre fil** : la boucle `accept` est mono-fil et `/result`
  arrive par le même socket. Tenir dans la boucle, c'était bloquer la réponse qu'on attend — un
  interblocage avec dix secondes de mèche.
- Pendant qu'une requête est tenue, l'extension compte comme connectée (`g_bridgeHolds`), sinon la
  fenêtre « alive » de 6 s expirerait pendant les 10 s du maintien et le mod refuserait de remettre
  une commande.
- Rien ne casse entre versions mélangées : `/ping` gagne `"hold": true`, un mod qui ne l'a pas est
  sondé toutes les 800 ms comme avant, et un mod qui ne reçoit pas `wait=1` ne tient rien.

**Vérifié**

- L'extension, testée en Node sur son **vrai texte** avec un pont simulé (`/tmp/bridge-test.js`,
  non versionné) : quatre cas — mod sans maintien → `/next` toutes les 800 ms ; maintien de 10 s
  vide → réarmement à 0 ; maintien qui livre une commande → livrée et réarmement à 0 ; maintien
  qui répond en 1 ms → retour aux 800 ms, pas de boucle chaude. Les quatre se comportent comme
  écrit.
- 47 276 lignes toutes CRLF, zéro LF seul, `node --check` OK, parité des balises du prompt OK.

**Non vérifié**

- Aucune compilation Windhawk, aucun Spotify : le maintien n'a jamais tourné contre le vrai client.
  Le risque que je ne peux pas exclure est un `fetch` coupé par CEF avant les 10 s ; dans ce cas
  l'extension retombe sur 800 ms, elle ne se bloque pas — mais je ne l'ai pas observé.
- Le coût réel côté mod : un fil par maintien (un toutes les 10 s), et un `condition_variable` —
  c'est moins de travail que les 1 250 requêtes/heure d'avant, mais je ne l'ai pas mesuré.
- Compromis assumé : une requête tenue vaut « l'extension est là » pour dix secondes, alors que
  la fenêtre d'avant était de six. Si l'extension meurt pendant un maintien, le mod peut donc
  croire le pont vivant jusqu'à dix secondes et remettre une commande que personne ne lira —
  le verdict dira alors « pas de réponse à temps », ce qui reste vrai. Détecter la fermeture
  du socket demanderait un sondage, c'est-à-dire exactement ce qu'on vient d'enlever.

**Prochaine action** : compiler 1.7.98 + 3.8 et regarder le log Windhawk à la connexion : la ligne
`Siri bridge: listening on 127.0.0.1:8842` puis, côté console Spotify, `bridge found on port 8842
mod 1.7.83 held /next`. Si la console dit `polling /next`, c'est le vieux mod qui répond.


---

### 2026-12-29 (13) — 3.9 : le coût de l'observateur de lignes

**Sa question** : « tu penses tu peux opti sans rendre plus lent et sans casser? » — après un
audit où j'avais listé quatre postes. Deux seulement sont traités ici, ceux qui ne peuvent pas
casser quelque chose de visible ; les deux autres sont explicitement laissés, avec la raison.

**Le coût, tel qu'il était** : le callback du `MutationObserver` faisait son travail sur place —
un `closest()` par nœud ajouté, puis, si le nœud n'était pas lui-même une ligne, un
`querySelectorAll(ROW_SELECTOR)` sur **tout le target de la mutation**. Comme Spotify ajoute les
lignes une par une, chaque ajout relisait la liste entière : quadratique, au milieu du rendu du
client.

**Fait** (`extensions/quick-queue.js`, 3.9)

- Le callback ne fait plus que **collecter** : `scheduleNode()` ajoute à un `Set`, zéro
  `closest()`, zéro requête, zéro tableau alloué par mutation.
- `flushRows()` pose les questions **une fois par frame** : `closest(WRAPPER_CLASS)` d'abord
  (ne pas se nourrir soi-même), puis `closest(ROW_SELECTOR)`, puis une requête sur le sous-arbre
  seulement si le nœud n'est pas dans une ligne. Le `Set` absorbe les répétitions que l'ancien
  code re-parcourait.
- **Soupape** : au-delà de 400 nœuds collectés, le flush renonce au parcours et fait un seul
  `candidateRows()` sur ce qui est à l'écran. Une requête au lieu de centaines, rien d'oublié.
- **Index des likés** : 120 ms entre les pages au lieu de dix d'affilée, 8 s après le démarrage
  puis toutes les heures. Même index, même score.

**Vérifié** — jsdom, sur le vrai fichier, les deux versions côte à côte (`/tmp/qqperf/test.js`,
non versionné) : flood de 200 lignes ajoutées une par une, puis 400 nœuds en vrac, puis 600 nœuds
(un par un, au-delà du plafond), puis une ligne de plus, puis une ligne recyclée.

| | 3.8 | 3.9 |
| :--- | ---: | ---: |
| rescans de la liste (sélecteur de lignes) | 202 | 2 |
| éléments parcourus par ces rescans | 40 401 | 201 |
| `closest()` | 2 205 | 1 805 |
| boutons construits | 200 | 200 |
| ligne ajoutée après le plafond | oui | oui |
| ligne recyclée | reconstruite, bon uri | reconstruite, bon uri |

**Non vérifié**

- Aucun Spotify réel : le harnais est un faux DOM, et jsdom est plus lent que Chrome — les
  rapports de coût tiennent, les durées absolues non.
- Le `rAF` est mis en pause quand la fenêtre de Spotify est minimisée ou en arrière-plan : les
  nœuds collectés attendent alors le retour au premier plan. Rien à voir à l'écran dans ce cas,
  mais c'est un changement de moment, pas seulement de coût.
- **Non fait, exprès** : le balayage OSD (10 ms → 100 ms) et la sauvegarde de conversation
  (réécriture complète par message). Les deux peuvent se voir — un flash de l'OSD de Windows, un
  dernier message perdu si le mod meurt dans la seconde — et je ne peux rien tester de Windows
  ici. Ils attendent qu'il puisse dire ce qu'il voit.

**Prochaine action** : mettre la 3.9 et annoncer `[quick-queue] v3.9 ready` dans la console ; si
un bouton manque à l'appel dans une vue, c'est le `flushRows()` qu'il faut regarder, pas l'ancre.


---

### 2026-12-29 (14) — 1.7.99 : et le notch, alors

**Sa question** : « et le notch? » — après la 3.9 côté extension. Il restait deux postes de mon
audit, tous deux laissés la fois d'avant parce qu'ils peuvent se voir. Un est fait, l'autre est
expliqué et laissé.

**Fait** (`mods/dynamic-notch.wh.cpp`, 1.7.99)

- **Balayage OSD adaptatif.** Le popup de volume de Windows était masqué par un timer de 10 ms
  pendant 2 s après chaque changement de volume : 200 réveils et 200 `FindWindowExW` par appui.
  Ce qui attrape vraiment la fenêtre à l'apparition, c'est le hook `WinEvent` ; le timer n'est que
  le filet. Les **300 premières ms** gardent 10 ms — c'est la seule fenêtre où un flash serait
  visible — et le reste des 2 s passe à **60 ms**, encore bien plus rapide que le fondu de l'OSD.
  200 réveils deviennent 58, et rien à l'écran ne peut le dire.
- **Une lecture morte supprimée.** `UpdateSystemSnapshot` lisait la fenêtre au premier plan
  (`GetForegroundWindow` + `GetWindowTextW` + trim à 42 caractères) **une fois par seconde** pour
  remplir `foregroundTitle` — champ que **personne** ne lisait dans tout le fichier. Champ et
  lecture supprimés ; le presse-papier, seul endroit qui veut une fenêtre au premier plan, la
  demande lui-même.

**Non fait, et pourquoi**

- **Sauvegarde de conversation** : réécriture complète à chaque message. Le gain réel est de
  l'ordre de la milliseconde par message ; le risque, lui, est un dernier message perdu si le mod
  meurt dans la seconde qui suit. Rapport gain/risque défavorable : laissé tel quel.
- **Cadence d'échantillonnage système** (1 s) : rabaisser quand rien n'affiche les chiffres
  toucherait aussi le nom de l'appli au premier plan et le titre lu par d'autres chemins. Pas
  assez sûr pour un gain de quelques microsecondes.

**Vérifié** : 47 282 lignes toutes CRLF, zéro LF seul, accolades et parenthèses inchangées,
`IsIgnorableForegroundWindow` toujours utilisé (aucun avertissement « unused » introduit — c'est
exactement la faute de la 1.7.97).

**Non vérifié**

- Aucune compilation Windhawk. Le compte de réveils est de l'arithmétique ; le résultat visuel
  (pas de flash) est un argument, pas une observation.
- Le nombre « 58 » suppose un appui isolé : en maintenant la touche, le balayage reste à 60 ms
  pendant que la fenêtre s'allonge, ce qui est voulu.

**Prochaine action** : compiler la 1.7.99 et monter/baisser le volume à la molette en regardant le
popup de Windows. S'il apparaît une fraction de seconde, `kOsdSlowMs` est à 60 et c'est lui qu'il
faut redescendre — pas le hook.


---

### 2026-12-29 (15) — 3.10 : la file relue par ligne, et ce que le mod n'a plus

**Sa question** : « tu penses opti aussi sans casser et sans rendre plus lent? » — deuxième passe,
après la 3.9 et la 1.7.99.

**Le coût trouvé** : `queuedUris()` construit un `Set` neuf à partir de **toute** la file du
lecteur (un `map` sur chaque élément, puis le Set). `processRow` l'appelait une fois par ligne, et
`buildButton` trois fois par bouton construit. Vue de 200 lignes sur une file de 500 titres :
**402 000 copies d'uri par rendu**, pour une réponse qui ne peut pas changer à l'intérieur d'une
frame.

**Fait** (`extensions/quick-queue.js`, 3.10)

- Le Set est construit **une fois par frame** dans `flushRows()` et passé à
  `processRow(row, queued)`.
- `buildButton(likesClassList, uri, queued)` prend le même Set au lieu de le reconstruire trois
  fois.
- Sans argument — c'est ce que fait la poignée console `__quickQueue.processRow(element)` — elle
  se construit le sien, exactement comme avant.

**Vérifié** — jsdom, les deux fichiers côte à côte, 200 lignes ajoutées d'un coup, file simulée de
500 titres, puis une ligne recyclée sur un uri déjà en file :

| | 3.9 | 3.10 |
| :--- | ---: | ---: |
| Sets construits | 804 | **4** |
| éléments versés dans ces Sets | 402 000 | **2 000** |
| boutons construits | 200 | 200 |
| ligne recyclée sur un uri en file | repeinte « queued » | repeinte « queued » |

**Côté mod : rien, et voici la preuve.** J'ai rouvert le plus gros candidat possible — la copie de
`SharedState` par itération de la boucle de rendu, qui embarque la pochette. Elle est **déjà**
éludée : `BitmapPixels::operator=` compare les générations et ne recopie les pixels que si l'image
a changé (commentaire d'origine : « évite de copier 262 KB de pochette à chaque itération »). Les
générations sont posées par tous les décodeurs (7358, 7444, 11664, 13324, et les images Siri). Le
reste de la structure, ce sont des chaînes courtes. Conclusion honnête : il n'y a plus de poste
comparable côté mod, et je préfère ça à remuer 87 appels `bgra` pour gagner des microsecondes.

**Non vérifié**

- Aucun Spotify réel : les rapports tiennent, les durées absolues non.
- La file simulée est un tableau plat ; la vraie `_queueState.queued` peut être plus courte ou plus
  longue, ce qui change l'échelle du gain, pas son sens.

**Prochaine action** : mettre la 3.10, vérifier que les boutons répondent immédiatement au clic
(l'état « queued » vient du Set de la frame, donc d'un clic à l'autre il est recalculé — `sync()`
continue de le relire lui-même, c'est voulu).


### 2026-12-29 (16) — 47 283 lignes relues : ce qui reste vraiment à gagner

**Sa demande** : « brainstorm pour des idées en analysant le code ligne par ligne ». Une heure, pas
de modification de code tant qu'il n'a pas choisi.

**Où j'ai regardé** : le chemin chaud de bout en bout — `RenderThreadProc` (45278) → la boucle
(ce qu'elle copie, ce qu'elle attend) → `Renderer::Render` → `Paint` (16940) → `EnsureBrushes`
(17664) → `Present` (ULW, 17133) — plus les neuf threads de fond (`StartThreads`, 46973) et les
deux hooks bas niveau (32293, 32407).

**Le verdict d'abord** : le rendu est déjà très couvert, et je préfère l'écrire que le contraire —
géométries de coins en cache quantifié avec éviction à 2 frames (24368), layouts de texte en cache
(30420), 400 layouts de morceaux de paroles (27765), brushes en cache plafonné à 240 (16914),
repaint partiel du compte à rebours (`tickOnly`, 16968), attente `MsgWaitForMultipleObjectsEx` au
lieu d'un tour à 60 Hz quand rien ne bouge (46774), minuterie haute résolution seulement pendant une
animation et rendue après un délai (46760), notifications pilotées par `NotificationChanged` avec
repli 4 s puis 30 s, mixer sondé à 0,4 s seulement quand il est ouvert, GPU/réseau échantillonnés
seulement si affichés. Il ne reste donc pas de « gros » poste ; il reste des appels système par
frame, et c'est ça la liste.

**Les candidats, du plus sûr au plus discutable**

| # | poste | où | coût estimé | correctif | risque |
| :- | :--- | :--- | :--- | :--- | :--- |
| A | accent système redemandé à chaque frame peinte : `GetModuleHandleW` + `GetProcAddress` + `DwmGetColorizationColor` | 17667 → 4781 | un appel DWM par frame (jusqu'à 240 Hz) **si** l'accent suit le système/le thème de page | cache 1 s + pointeur résolu une fois | nul, un changement d'accent arrive ≤ 1 s plus tard, et il glisse déjà sur ~300 ms |
| D | `CreateLayer` par pochette dessinée : une allocation COM par frame (deux avec le badge) | 30098 | ~1 alloc COM/frame | garder un `ID2D1Layer` membre et le réutiliser | nul si le Push/Pop reste apparié |
| B | la surface de rendu est **réallouée à chaque changement de 1 px** : `CreateDIBSection` (mémoire zéro-remplie par l'OS) + `DeleteObject` + `SetWindowPos` | 16966-16977, 17312 | dizaines de réallocations de 0,5 à 3,4 Mo par animation de ressort | allocation qui ne fait que grandir, `UpdateLayeredWindow` présentant la taille logique via `psize`/`psrc` | faible, mais il faut garder les rects sales dans la zone logique (31391) |
| C | `snapshot = g_state` (≈18 chaînes + la file du plateau) et `GetSettingsCopy()` (27 chaînes + 3 vecteurs) par frame peinte | 45666, 46601 | ~30-40 petites allocations par frame, ~10-20 µs | recopier seulement ce que la frame dessine, ou une version d'état | moyen : il y a ~40 écrivains de `g_state` |
| E | le plateau de fichiers est copié avec l'état même quand sa carte n'est pas à l'écran | 45666 / 2362 | quelques chaînes par frame tant qu'il a des éléments | ne le copier que lorsque la carte est ouverte | faible, mais le plateau est censé survivre à la fermeture |
| F | le hook souris global est posé dès que l'îlot est visible : chaque mouvement de souris du bureau passe par ce processus (vérifié à 16 Hz) | 32448, 32461 | le poste le plus lourd pour le **système**, pas pour le mod | passer au `WM_MOUSEMOVE` de la fenêtre quand elle est visible, garder le hook pour l'îlot parqué | élevé : la fenêtre est `WS_EX_TRANSPARENT` (45290), elle ne reçoit donc pas les mouvements — c'est pour ça que le hook existe |

**Audit des réglages, au passage** : 444 clés dans le YAML, 174 champs dans `struct Settings`, et
**aucun réglage mort**. Les lectures qui ne retombent pas sur le groupe du YAML
(`Appearance.AnimationSpeed`, `Weather.WeatherCity`, `Indicators.CamDotHex`…) sont les chaînes de
repli de `GetStringSettingWithFallback` (5300, 5823, 5867) qui essaient le chemin actuel **en
premier** ; les noms absents (`CamDotHex`, `CalendarAccent`) sont des valeurs d'options, pas des
clés. Rien à réparer là.

**Non vérifié**

- Aucun Windows, aucun profileur ici : les coûts sont des ordres de grandeur tirés du code, pas des
  mesures. A, D et B sont les seuls dont le raisonnement ne dépend pas d'une mesure pour être juste.
- F ne se justifie pas sans essayer sur une vraie machine : c'est le seul poste qui toucherait tout
  le bureau, et le seul qui peut casser le survol.

**Prochaine action** : lui proposer A + D (gratuits) et B (le seul gain qui se voit dans un
profileur), et ne pas toucher C/E/F sans son accord.

### 2026-12-29 (17) — 1.7.100 : trois appels par frame qui ne servaient à rien

**Sa demande** : « je te laisse fix ce qui est important et peu risqué », après l'audit de §5 (16).
A, D et B de la table. C, E et F restent en place, et pourquoi :

- **C** (les copies par frame) vaut des microsecondes et toucherait une quarantaine d'écrivains de
  `g_state` : mauvais rapport.
- **E** (le plateau copié même carte fermée) suppose de décider ce que devient le plateau à la
  fermeture — c'est une question de comportement, pas d'optimisation.
- **F** (le hook souris global) est le plus gros poste pour le système, mais la fenêtre est
  `WS_EX_TRANSPARENT` : le hook existe **parce que** la fenêtre ne reçoit rien. Le enlever sans
  Windows sous la main, c'est casser le survol.

**Fait** (`mods/dynamic-notch.wh.cpp`, 1.7.100)

1. `GetSystemAccentColor` (4781) : le pointeur de `DwmGetColorizationColor` est résolu par un
   `static const` — une fois pour la vie du process — et la couleur est gardée une seconde
   (`std::atomic`, pas de verrou, appelée depuis le fil de rendu seulement de toute façon). Le
   repli `0x4cc9f0` est reconstruit par la même arithmétique que `ColorF(UINT32)`, donc la valeur
   rendue quand dwmapi refuse est **exactement** celle d'avant.
2. Surface de rendu : deux tailles distinctes. `bitmapWidth_/bitmapHeight_` sont la surface (DIB),
   `frameWidth_/frameHeight_` la frame. La surface est allouée par pas de 32 px et ne rétrécit
   jamais ; `Present` donne la frame à `UpdateLayeredWindow`, `BindDC` donne la surface. Les trois
   endroits qui se placent contre le bord de la frame — les épaules du notch (17890, 18345, 18349)
   et le rectangle sale du compte à rebours (31432) — lisent la frame : ce sont les mêmes nombres
   qu'avant, puisque les deux tailles n'en faisaient qu'une.
3. `DrawAlbumArt` : la couche de découpe est le membre `artClipLayer_`, poussée/retirée comme le
   fait déjà `pinIndicatorLayer_` pour la punaise. Remise à zéro dans `Initialize` et `Shutdown`.

**Ce qui n'est pas fait, volontairement** : le même motif `CreateLayer` par frame existe encore à
une dizaine d'endroits (26387, 26430, 26817, 30337, 30362, 31192…). Eux demandent de prouver, pour
chaque paire, que deux couches ne sont jamais poussées en même temps — `DrawIdleDashboard` en pousse
deux imbriquées, par exemple. Sans profileur ni machine Windows, je ne réécris pas dix sites pour un
gain que je ne peux pas mesurer ; c'est exactement le « remuer du code pour avoir l'air occupé » que
la 1.7.99 refusait déjà.

**Vérifié** : équilibre des accolades et des parenthèses inchangé par rapport au commit précédent,
CRLF partout (47 329 lignes, 0 ligne LF seule), `prompt-tag-check.py` 26/26 (le prompt n'a pas bougé
mais le script est le garde-fou).

**Non vérifié** : aucune compilation Windhawk, aucun Windows, aucun profileur ici. Les trois
changements sont des refactorisations à forme constante d'appels qui tournaient déjà ; B est le seul
qui déplace une frontière d'allocation, donc le seul à surveiller si une frame sort sale ou rognée.

**Prochaine action** : compiler la 1.7.100 et regarder deux choses — le survol qui déplie (c'est là
que les ressorts font grandir la frame, donc là que la surface grandit) et l'accent système réglé
sur « System (Device Accent) », en changeant la couleur d'accent de Windows pour voir le glissement
de 300 ms se faire avec au plus une seconde de retard.

### 2026-12-29 (18) — 1.7.101 + 3.11 : l'album entier entre dans la file

**Sa remarque** : « btw il peut pas mettre d'album entier je viens de remarquer », capture à
l'appui — « met l'album entier stp », et la réponse dit « nothing found for "random access
memories" ».

**Pourquoi** : trois balises existaient (titre, titre+skip, page de l'album) et aucune ne remplit
la file avec un disque. Le modèle n'avait donc que `SPOTIFY_QUEUE`, qui cherche des **titres** : un
titre d'album y répond « nothing found », ce que la capture montre mot pour mot. Le côté extension
savait déjà mettre un album en file (`tracksOf` gère `spotify:album:` depuis la 3.5) — il manquait
la recherche de l'album et le verbe.

**Fait — extension 3.11** (`extensions/quick-queue.js`)

- `scoreNameAndArtist` : le calcul du score sorti de `scoreTrack`, pour que l'album soit noté par
  exactement la même arithmétique ; `scoreTrack` = ce score + le départage par la bibliothèque.
- `searchAlbum` (même échelle CosmosAsync → SearchAPI → GraphQL, `type=album`), `pickAlbum`
  (mêmes règles d'ambiguïté : même score, autre artiste ⇒ question), `resolveAlbum`, `describeAlbum`.
- Verbe `queuealbum` : lit la liste de pistes (`AlbumAPI.getAlbum`, puis `getAlbumTracks`
  seulement si la première réponse n'en portait pas) et pousse les pistes dans l'ordre de l'album.

**Fait — mod 1.7.101**

- Balise `<<CMD:SPOTIFY_QUEUE_ALBUM:...>>` dans les deux prompts (27 balises de chaque côté,
  `tools/prompt-tag-check.py` le vérifie), avec la règle qui manquait : album pour la file =
  QUEUE_ALBUM, album à regarder = ALBUM, artiste entier = aucune des trois.
- Aiguillage : `spotify_queue_album:` **avant** `spotify_queue:` (préfixe), verbe `queuealbum`.
- Le chemin direct (sans modèle) et les phrases de réflexion connaissent l'album ; le verdict a ses
  propres phrases (« Plusieurs albums portent ce nom », « l'album entier est dans la file »).

**Mesuré** — jsdom, le vrai pont (`/ping` → `/next` → `/result`), Spotify simulé :

| cas | résultat |
| :--- | :--- |
| `queuealbum` « random access memories daft punk », 13 pistes | 13 uri dans l'ordre de l'album, `queued 13 tracks from Random Access Memories - Daft Punk` |
| même recherche avec une édition Drumless et un groupe de reprise homonyme | l'album exact choisi, le groupe de reprise signalé en rival |
| régression `queue` « q get lucky » (3 titres candidats) | `Get Lucky - Daft Punk` choisi, pas la radio edit |

**Non vérifié**

- Aucun Spotify réel : la forme exacte de `AlbumAPI.getAlbum` sur sa version, et le temps que met
  la file à recevoir 13 pistes, ne sont pas observés.
- Aucune compilation Windhawk. La balise est du texte et du C++ simple, mais elle n'a pas encore
  tourné.
- Une extension 3.10 face à ce mod répond `unknown verb "queuealbum"` : le message s'affiche tel
  quel au lieu d'être maquillé — c'est voulu, mais ça veut dire **mettre la 3.11 en même temps**.

**Prochaine action** : poser la 3.11 dans Spicetify, puis demander « mets l'album entier Random
Access Memories » et vérifier deux choses dans l'ordre : la ligne du log Windhawk
`Siri queue: ...` (le verdict) et le nombre de pistes réellement arrivées dans la file Spotify.

### 2026-12-29 (19) — 3.12 : « qs random access memories » retombe sur l'album

**Sa remarque** : « ça marche quand meme pas », capture à l'appui — il a tapé **`qs random access
memories`**, et la réponse est encore « nothing found for "random access memories" ».

**Pourquoi la 3.11 ne suffisait pas** : `q` et `qs` sont le raccourci de l'utilisateur, lu par
`SiriDetectDirectPcIntent` côté mod **avant** tout modèle, et envoyé à l'extension comme un verbe
`queue`/`queskip` — donc une recherche de **titres**. Un titre d'album n'y a jamais de candidat,
d'où « nothing found », exactement comme avant la 3.11. La balise `SPOTIFY_QUEUE_ALBUM` existe mais
personne ne la lui a demandée : il n'a pas écrit de phrase, il a écrit son raccourci.

**Fait** (`extensions/quick-queue.js`, 3.12)

- Le repli : si la recherche de titres ne rend **rien** et que le verbe est `queue` ou `queskip`, le
  même texte est recherché comme album (`resolveAlbum`), et c'est l'album qui remplit la file.
- `queueAlbumTracks(album, skip, target)` : une seule fonction pour le verbe `queuealbum` et pour le
  repli — même message, même ordre, même compte.
- `skipWhenQueued(uri)` sorti de `queueThenSkip` : l'attente « la file contient vraiment cette piste
  à sa tête, alors je saute » sert maintenant au titre simple et à la première piste de l'album.
- Une ambiguïté d'album arrête tout et pose la question (`ambiguous album: …`), comme pour un titre.

**Pourquoi le repli ne peut pas se tromper de titre** : il ne tourne que si la recherche de titres
n'a **aucun** candidat au-dessus du seuil. Un titre qui existe est donc toujours choisi avant qu'on
parle d'album.

**Mesuré** — jsdom, le vrai pont (`/ping` → `/next` → `/result`), Spotify simulé, quatre cas :

| cas | file | message |
| :--- | :--- | :--- |
| `queskip` « qs random access memories » | **13 pistes** dans l'ordre de l'album, 1 saut | `queued 13 tracks from Random Access Memories - Daft Punk for "random access memories" and skipped to it` |
| `queue` « q get lucky » (2 candidats) | 1 piste : `Get Lucky` | `queued Get Lucky - Daft Punk for "get lucky"` |
| `queuealbum` « random access memories daft punk » | 13 pistes | `queued 13 tracks from Random Access Memories - Daft Punk for …` |
| `queskip` « qs zzzqqq » | 0 | `nothing found for "zzzqqq"` |

**Non vérifié** : aucun Spotify réel — la forme exacte de la file après 13 ajouts, et le temps que
met `skipWhenQueued` à voir la première piste à la tête, ne sont pas observés. Aucune compilation
Windhawk non plus, mais aucune ligne du mod n'a bougé : pas de nouvelle version du mod, pas de tag.

**Prochaine action** : poser la 3.12, retaper `qs random access memories`, et lire la ligne du log
Windhawk ainsi que le nombre de pistes arrivées dans la file. Si la file ne reçoit qu'une piste,
c'est `addToQueue` qui a coupé, pas la recherche : le message dira combien il en a accepté.

---

## 6. Prochaine action concrète

1. Demander à l'utilisateur : **Q1, Q2, Q3** (§1). Une seule question à la fois si possible.
2. Si Q3 = oui : première PR vers `ramensoftware/windhawk-mods` avec `repo/mods/dynamic-notch.wh.cpp`,
   et confirmer que le `// @github` du fichier est bien le compte qui ouvre la PR.
3. Si Q1 = une seule pilule et Q2 = 0 : `pairBiasX` se déclenche sans `secondary` — chercher
   pourquoi `secondary` est non vide, pas la formule de centrage.
4. Vérifier la 1.7.92 : la ligne `Media: artist line completed by the extension:` dans le log
   Windhawk, sur une piste à plusieurs artistes. Sans elle, la garde refuse (voir §5 (6)).
   **Fait** : ça s'affiche, et la 1.7.92 a compilé.
5. Après la 3.6 / 1.7.93 : lire `Quick queue: N liked track(s)` dans le log Windhawk. À 0, ce
   sont les likés qui manquent, pas le score — voir laquelle des deux voies échoue.
6. Ensuite : chercher d'abord dans la playlist en cours (le contexte qui joue), puis dans les
   likés, puis dans la recherche globale. C'est la demande du 2026-12-29 : « que je reste dans ma
   playlist ».
7. Lancer `python3 tools/prompt-tag-check.py` à chaque version qui touche le prompt : il échoue
   si les deux copies divergent (§5 (8)).
