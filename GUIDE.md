# SYNTRA – Projet complet (étapes 2 à 6 + design spatial 3D)

## Nouveautés de cette version
- **Fond spatial 3D** (Three.js) sur toutes les pages : étoiles, nébuleuses, débris qui dérivent, parallaxe à la souris.
- **Histoire** (`histoire.php`) : texte défilant en perspective 3D, puis **séquence de découverte** : tu voles dans la soute de la station et tes 5 artefacts de départ apparaissent un à un en 3D. Elle s'ouvre automatiquement après l'inscription ; le lien « Histoire » reste dans le menu. Pour changer le texte : modifie les `<p>` dans `histoire.php`.
- **Reliquaire 3D** (`collection.php`) : les 8 artefacts en anneau 3D rotatif. Glisse pour tourner, clique un artefact pour le placer dans ton système. Les artefacts non débloqués sont des silhouettes sombres (« signal verrouillé »). Un anneau vert marque ceux déjà placés.
- **Révélation d'artefact** (`resultat.php`) : après une victoire qui débloque un artefact, explosion de particules, ondes de choc et l'artefact surgit en 3D (une fois par combat et par session).
- **Combat par tours** : 3 actions (attaquer, défendre, combo), puissance à stocker, riposte, IA qui anticipe (voir étape 4).
- **Arène** : ton image néon en fond, panneaux en perspective, chiffres de dégâts flottants, secousse à l'impact.
- **Cartes 3D** qui s'inclinent au survol, thème néon en verre, polices Orbitron + Rajdhani.
- Tes images : `assets/img/arene.jpg` (fond de l'arène), `noyau.jpg` et `cristal.jpg` (accueil + visuels de CORE et GLITCH). Pour remplacer un visuel, garde le même nom de fichier.

## À savoir
- Le design 3D charge **Three.js** et les **polices Google** depuis Internet. Sans connexion, le site reste jouable (fond dégradé, pas de 3D). Pour un usage 100 % hors ligne : télécharge `three.min.js` (r128) dans `assets/js/` et change la ligne `<script src="https://cdnjs...">` dans `includes/footer.php`.
- **Un seul fichier de réglages : `includes/config.php`** (dossier du site `base`, base de données, utilisateur, mot de passe). Local XAMPP : valeurs par défaut déjà bonnes. Remplace partout ce que disait l'ancien guide sur `auth.php` / `db.php`.
- **Mise à jour des bases existantes :** après déploiement de cette version, exécute une fois `sql/maj_combat_serveur.sql` dans phpMyAdmin sur `sassgrid`. Les nouvelles installations ont déjà la colonne requise.
- Les 3D sont allégées sur mobile (moins d'étoiles) et respectent « réduire les animations ».
- Scripts SQL : `sql/syntra.sql` (local, crée la base) et `sql/syntra_hebergeur.sql` (sans `CREATE DATABASE`, à importer dans la base fournie par un hébergeur).

---


Tout le code est déjà écrit dans ce dossier. Chaque étape ci-dessous te dit **quels fichiers copier**, **comment tester**, **ce que tu dois voir**, et **que faire si ça casse**.

## 0. Mise en place (5 min)

1. Dézippe `syntra_etapes_2_a_6.zip`.
2. Copie le dossier du projet dans `C:\xampp\htdocs\SASSGRID\` (le dossier doit contenir directement `index.php`, `includes\` et `assets\`).
3. XAMPP : Apache et MySQL doivent être **verts**.
4. Vérifie `includes/config.php` : base `sassgrid`, utilisateur `root`, mot de passe vide (réglage XAMPP par défaut) et `base` = `/sassgrid`. Si ton dossier s'appelle autrement, change `base`.

Arborescence finale :

```
SASSGRID/
├─ index.php  inscription.php  connexion.php  deconnexion.php  profil.php
├─ collection.php  combat.php  resultat.php
├─ api/        sauver_config.php  action_combat.php  fin_combat.php
├─ includes/   db.php  auth.php  combat_engine.php  header.php  footer.php
├─ assets/css/style.css
├─ assets/js/  collection.js  combat.js
└─ sql/syntra.sql
```

Conseil : tu peux tout copier d'un coup, mais **teste étape par étape** dans l'ordre pour savoir d'où vient un bug.

---

## Étape 2 – Comptes (1 h 15)

**Fichiers :** `includes/db.php`, `includes/auth.php`, `includes/header.php`, `includes/footer.php`, `assets/css/style.css`, `index.php`, `inscription.php`, `connexion.php`, `deconnexion.php`, `profil.php`.

**Ce que fait le code**
- `auth.php` démarre la session, définit `h()` (protection XSS), `exigerConnexion()` (redirige vers la connexion) et `utilisateurCourant()`.
- `inscription.php` valide les champs, vérifie l'unicité pseudo/e-mail, hache le mot de passe avec `password_hash`, puis dans **une transaction** crée l'utilisateur, lui donne les 5 artefacts de départ (CORE, PULSE, BARRIER, GLITCH, MEND), crée sa ligne `configurations` vide, et le connecte.
- `connexion.php` utilise `password_verify` + `session_regenerate_id` (anti fixation de session). Le message d'erreur est volontairement vague.
- `deconnexion.php` vide et détruit la session et le cookie.

**Tests (dans l'ordre)**
1. Ouvre `http://localhost/sassgrid/` → page d'accueil avec fond spatial 3D.
2. Va sur « Inscription », crée `testeur1` / `test1@mail.com` / `motdepasse1`. Tu arrives sur **l'histoire** (texte défilant puis découverte 3D de tes 5 artefacts). Clique « Passer » puis « Entrer dans la station », ouvre ensuite « Profil » : niveau 1, 0 trophée, 0 XP, **5 / 8 artefacts**.
3. phpMyAdmin : table `utilisateurs` = 1 ligne, mot de passe commence par `$2y$` (haché) ; `inventaire` = 5 lignes ; `configurations` = 1 ligne avec 5 NULL.
4. Clique « Quitter », puis tape directement `http://localhost/sassgrid/profil.php` → redirection vers la connexion.
5. Connecte-toi avec le pseudo, puis déconnecte-toi et reconnecte-toi avec l'e-mail.
6. Réessaie de t'inscrire avec le même pseudo → message « déjà utilisé ». Essaie un mot de passe de 3 caractères → message d'erreur.

**Erreurs fréquentes**
| Symptôme | Cause / solution |
|---|---|
| `SQLSTATE[HY000] [1049] Unknown database` | Le script SQL de l'étape 1 n'a pas été exécuté. |
| `Connexion à la base impossible` | Mauvais réglages dans `includes/config.php` (hôte, base, utilisateur, mot de passe). |
| Page sans style | `base` incorrect dans `includes/config.php`, ou `style.css` mal placé. |
| Redirections vers une page 404 | Vérifie que le dossier est `htdocs\SASSGRID` et que `base` vaut `/sassgrid`. |
| Écran blanc | Active les erreurs : `php.ini` → `display_errors=On`, redémarre Apache. Regarde aussi `C:\xampp\apache\logs\error.log`. |

**Git :** `git add . && git commit -m "Etape 2 : comptes"`

---

## Étape 3 – Collection et 5 emplacements (1 h 30)

**Fichiers :** `collection.php`, `api/sauver_config.php`, `assets/js/collection.js`.

**Ce que fait le code**
- `collection.php` lit les 8 artefacts, ceux que tu possèdes et ta configuration, puis les passe au JavaScript dans `window.SYNTRA`. Les artefacts non possédés sont grisés avec 🔒.
- `collection.js` : tu **cliques un emplacement** (il s'entoure en bleu) puis **un artefact** ; il se place et la sélection avance au prochain emplacement vide. Un artefact déjà posé est refusé (« Déjà placé à l'emplacement #N »). La croix ✕ vide un emplacement.
- `sauver_config.php` revérifie **tout côté serveur** : 5 valeurs exactement, entiers ou null, aucun doublon, et chaque artefact est bien dans **ton** inventaire. Même si quelqu'un modifie le JavaScript, il ne peut pas tricher.

**Tests**
1. Va sur « Reliquaire » : l'anneau 3D tourne ; 5 artefacts lumineux, SURGE / ECHO / NOVA en silhouettes sombres. Clique-les dans l'anneau OU dans la grille en dessous : c'est équivalent.
2. Clique SURGE → message « non débloqué ».
3. Place CORE, PULSE, BARRIER, GLITCH, MEND dans les 5 emplacements. Clique deux fois CORE → refusé.
4. Clique « Enregistrer » → « Configuration enregistrée ✔ ».
5. **Recharge la page (F5)** : la configuration est toujours là. ✅ (test de validation de l'étape)
6. phpMyAdmin → `configurations` : slot1..slot5 contiennent les `id` des artefacts.
7. Test de triche (optionnel) : dans la console du navigateur :
   `fetch('/sassgrid/api/sauver_config.php',{method:'POST',headers:{'Content-Type':'application/json','X-CSRF-Token':window.SYNTRA.csrf},body:JSON.stringify({slots:[8,8,null,null,null]})}).then(r=>r.json()).then(console.log)`
   → doit répondre une erreur (doublon). Avec `[8,null,null,null,null]` → « Artefact non possédé ».

**Erreurs fréquentes**
- *Cliquer ne fait rien* → ouvre la console (F12) : une erreur JS empêche le script. Vérifie que `collection.js` est bien dans `assets/js/`.
- *« Erreur réseau »* → l'URL de l'API est fausse (`BASE`) ou une erreur PHP. Onglet Réseau de F12 → clique la requête → réponse.

**Git :** `git commit -am "Etape 3 : collection"`

---

## Étape 4 – Combat PAR TOURS contre l'IA

**Fichiers :** `combat.php`, `includes/combat_engine.php` (règles serveur), `api/action_combat.php` (actions et sauvegarde), `assets/js/moteur.js` (aperçus d'interface), `assets/js/combat.js` (affichage).
- Le serveur calcule les actions du joueur et de l'IA et conserve l'état du combat. Le navigateur n'envoie que l'action choisie et la version de l'état ; il ne peut pas déclarer une victoire.
- Recharger la page reprend le combat enregistré. Les actions concurrentes ou répétées avec une ancienne version sont refusées et resynchronisées.

### Les règles
- **10 tours chacun**, tu joues en premier. À 0 d'intégrité on perd ; après le tour 10, le plus d'intégrité gagne (**égalité = défaite**).
- À ton tour tu choisis **une** de 3 actions. Dans les trois cas, **tous tes artefacts s'activent de gauche à droite** (animation en chaîne) : l'ordre de ton système compte toujours.

| Action | Effet |
|---|---|
| ⚔ **Attaquer** | Somme des valeurs d'attaque de tes artefacts × bonus de puissance. Le bouclier adverse absorbe une partie. **NOVA ignore les boucliers.** |
| 🛡 **Défendre** | Crée un bouclier (somme des valeurs de défense × bonus) qui dure jusqu'à ton prochain tour. Il **renvoie 40 % des dégâts absorbés** à l'attaquant. **MEND** te soigne de 4. |
| 🔗 **Combo** | Tu n'attaques pas et tu n'as pas de bouclier ce tour-là, mais tu **stockes de la puissance** (jusqu'à 6). La puissance donne **+25 % par point** à ta prochaine attaque **ou** défense, puis retombe à 0. |

Gain d'un combo = (somme des valeurs 🔗 + nombre de raretés différentes dans ton système) ÷ 2, entre 1 et 6. Un système varié (communs + rares + épiques…) charge donc plus vite.

### Les artefacts en mode tours
| Artefact | ⚔ | 🛡 | 🔗 | Particularité |
|---|---|---|---|---|
| CORE | 0 | 0 | 1 | +25 % aux 2 voisins, pour les 3 actions |
| PULSE | 8 | 2 | 2 | polyvalent |
| BARRIER | 2 | 8 | 1 | spécialiste défense |
| GLITCH | 5 | 2 | 2 | en attaque : désactive un artefact adverse à son prochain tour |
| ECHO | – | – | – | copie les valeurs du voisin de gauche (sinon de droite) |
| MEND | 2 | 3 | 2 | en défense : +4 PV |
| SURGE | 16 | 1 | 3 | gros attaquant |
| NOVA | 24 | 3 | 4 | ignore les boucliers, recharge de 2 tours après un tir |

### Le triangle tactique
**Défense > Attaque** (le bouclier absorbe et riposte) · **Combo > Défense** (la grosse attaque chargée traverse le bouclier) · **Attaque > Combo** (celui qui charge est sans bouclier). L'IA observe ta dernière action et tente de la contrer, avec une part de hasard. Spammer toujours la même action ne marche donc plus.

### Difficulté de l'IA
Le système de l'IA dépend de ton niveau (fonction `configIA` dans `moteur.js`) : niv. 1 = système de départ, niv. 2-3 = avec SURGE, niv. 4-5 = avec ECHO, niv. 6+ = avec NOVA.

### Ce qu'il faut faire
1. Copie les fichiers du zip par-dessus ton projet (en particulier `combat.php`, `combat.js`, **le nouveau `moteur.js`**, `style.css`).
2. Dans phpMyAdmin, onglet SQL de la base `sassgrid`, exécute `sql/maj_descriptions_combat_par_tours.sql` (met à jour les textes des artefacts dans le Reliquaire). Une base neuve utilise déjà les nouveaux textes.
3. Vide le cache du navigateur (Ctrl+F5).

### Tests
1. Va sur « Arène » : bandeau « À VOUS DE JOUER », trois boutons avec un aperçu de leur effet (« ≈ 20 dégâts », « ≈ 16 bouclier · +4 PV », « +6 puissance »).
2. Clique **Combo** : tes artefacts s'allument un à un (+chiffres), la barre de puissance se remplit. L'IA joue ensuite.
3. Clique **Attaquer** : les valeurs de la chaîne s'additionnent, le bonus de puissance s'applique, puis la puissance retombe à 0.
4. Défends-toi quand l'IA a beaucoup de puissance : tu vois « Bouclier : −X (riposte Y) » dans le journal.
5. Place **CORE** entre deux artefacts : les valeurs de ses voisins sont multipliées par 1,25 (`×1.25 (CORE)`). Compare avec CORE à une extrémité.
6. Fin : après le tour 10 ou à 0 PV, la fenêtre Victoire/Défaite apparaît puis `resultat.php` (étape 5).
7. Mode test : `combat.php?vitesse=10` accélère les animations.

### Équilibrage
Tous les réglages sont en haut de `assets/js/moteur.js` (objet `P`, table `VAL`, fonction `configIA`). Pour voir l'effet sans jouer à la main, lance dans un terminal : `node tests/simulation.js` (nécessite Node.js ; c'est un simple test d'équilibrage, inutile pour le site). Il simule des milliers de combats avec différentes stratégies et affiche les taux de victoire.

| Problème | Réglage |
|---|---|
| Combats trop courts / longs | `MAX_TOURS`, valeurs `atk` dans `VAL` |
| Le combo est trop fort / trop faible | `BONUS_PAR_POINT`, `STOCK_MAX` |
| Défendre est trop fort | `RIPOSTE`, `EFFICACITE_BOUCLIER` |
| L'IA est trop facile | `IA_LECTURE` (plus haut = contre mieux), `configIA` |

**Git :** `git commit -am "Etape 4 : combat par tours"`

---

## Étape 5 – Résultats et progression (1 h)

**Fichiers :** `api/action_combat.php`, `api/fin_combat.php` (ancienne API désactivée), `resultat.php`.

**Principe de sécurité central :** le navigateur envoie `{combat_id, version, action}`. Le **serveur** rejoue les tours, choisit les actions de l'IA et enregistre le résultat dans la même transaction :
- Victoire : +20 trophées, +50 XP, déblocage du premier artefact non possédé dans l'ordre **SURGE → ECHO → NOVA**.
- Défaite : −10 trophées (jamais sous 0), +15 XP.
- Niveau = `1 + intdiv(xp, 100)`.
- Le combat doit exister, t'appartenir et être `en_cours` (verrou `FOR UPDATE` et version attendue) → impossible de modifier le résultat ou de rejouer une action déjà validée.
- `trophees_gagnes` stocke la **variation réelle** (si tu as 4 trophées et perds, c'est −4, pas −10).

**Tests (test de validation)**
1. Note tes stats (profil) : par exemple 0 trophée, 0 XP.
2. Fais une victoire (astuce : `?vitesse=20`, ou clique « Abandonner » pour tester une défaite).
3. Sur `resultat.php` : « Victoire ! +20 trophées, +50 XP, 🎁 SURGE débloqué ».
4. phpMyAdmin : `utilisateurs` (trophées 20, xp 50) ; `inventaire` (6 lignes) ; `combats` (statut `victoire`, `artefact_debloque` renseigné).
5. À l'ouverture de `resultat.php`, la **révélation 3D** de SURGE se joue : clique « Récupérer l'artefact ». Va sur « Reliquaire » : SURGE est maintenant lumineux.
6. Fais 2 victoires de plus → XP 150 → **niveau 2**. Après 3 victoires au total, tous les artefacts sont débloqués et le message « Tous les artefacts sont déjà débloqués » apparaît.
7. Abandonne un combat à 0 trophée : les trophées restent à 0, XP +15.
8. Recharge `resultat.php?id=N` : pas de double gain (les récompenses sont enregistrées avec la fin du combat). Recharge `combat.php` pendant une partie : le même combat reprend.

**Astuce test rapide** : pour tout débloquer d'un coup dans phpMyAdmin :
```sql
INSERT IGNORE INTO inventaire (utilisateur_id, artefact_id) SELECT 1, id FROM artefacts;
```
(remplace `1` par l'id du joueur.) Pour remettre un joueur à zéro :
```sql
UPDATE utilisateurs SET xp=0, niveau=1, trophees=0 WHERE id=1;
DELETE FROM combats WHERE utilisateur_id=1;
```

**Git :** `git commit -am "Etape 5 : progression"`

---

## Étape 6 – Tests, mobile et finition (1 h)

### 6.1 Test mobile (15 min)
1. Chrome → `F12` → icône « appareil » (ou `Ctrl+Shift+M`) → largeur **375 px**.
2. Parcours complet : inscription → collection → composition → combat → résultat.
3. Points à contrôler : pas de défilement horizontal (sauf le tableau, volontairement scrollable) ; les boutons font au moins 44 px ; les 5 emplacements restent lisibles ; la barre d'actions est utilisable au pouce.
4. Test réel : sur ton téléphone (même Wi-Fi), ouvre `http://IP-DE-TON-PC/sassgrid/` (obtiens l'IP avec `ipconfig`, autorise Apache dans le pare-feu Windows). Termine **un combat complet** depuis le téléphone.

Le CSS gère déjà : combat en une colonne (IA au-dessus, toi en dessous), boutons d'action pleine largeur, tableau scrollable.

### 6.2 Sécurité (15 min)
| Contrôle | Où | Statut dans le code |
|---|---|---|
| Requêtes préparées partout | tous les `.php` | ✅ `prepare/execute` (aucune variable concaténée dans le SQL ; vérifie avec Ctrl+Maj+F « `$_POST` » dans ton éditeur) |
| `htmlspecialchars` à l'affichage | via `h()` | ✅ à chaque sortie de texte utilisateur |
| Mots de passe hachés | inscription/connexion | ✅ `password_hash` / `password_verify` |
| Pages protégées | `exigerConnexion()` | ✅ profil, collection, combat, résultat, API (401 sinon) |
| Possession des artefacts | `sauver_config.php` | ✅ vérifiée côté serveur |
| Tours, IA et résultat calculés serveur | `combat_engine.php`, `action_combat.php` | ✅ état verrouillé et versionné |
| Gains calculés serveur | `action_combat.php` | ✅ récompense dans la transaction de fin |
| Session | login/inscription | ✅ `session_regenerate_id` |

À tester à la main : déconnecte-toi puis ouvre directement `collection.php`, `combat.php`, `resultat.php?id=1` et `api/action_combat.php` → redirection ou erreur 401. Crée un compte avec le pseudo `<b>x</b>` → refusé (regex). Test XSS e-mail : refusé par `filter_var`.

Améliorations possibles si tu as le temps (non obligatoires pour le MVP) :
- Un jeton **CSRF** sur les formulaires.
- Limiter les tentatives de connexion.
- Ajouter un jeton CSRF explicite pour les actions si le site est exposé sur Internet.

### 6.3 Équilibrage (20 min)
Joue 5 à 10 combats avec différentes configurations, et lance `node tests/simulation.js` si Node.js est installé. Objectifs raisonnables :
- Un système bien placé gagne **plus de la moitié** des combats mais pas tous.
- Placer CORE au bon endroit doit **visiblement** aider (c'est le cas dans la simulation : ~60 % contre ~44 % mal placé).
- « Toujours défendre » ne doit jamais gagner, « toujours attaquer » ne doit pas écraser l'IA.
- Aucun artefact n'est inutile ni obligatoire.

Tous les réglages sont dans `assets/js/moteur.js` (voir le tableau de l'étape 4). Garde les descriptions de la base (`artefacts.description`) cohérentes avec la table `VAL`.

### 6.4 Les 9 critères du cahier des charges (section 10)
Coche chaque case uniquement après l'avoir **vu fonctionner** :

- [ ] L'utilisateur peut créer un compte et se connecter. *(étape 2, tests 2–5)*
- [ ] Il peut consulter et gérer sa collection. *(étape 3, test 1 + déblocage après victoire)*
- [ ] Il peut construire un système de 5 artefacts. *(étape 3, tests 3–5)*
- [ ] Il peut lancer et terminer un combat. *(étape 4, test 7)*
- [ ] Les capacités des artefacts fonctionnent correctement. *(PULSE/SURGE/NOVA infligent des dégâts, MEND soigne, BARRIER réduit, CORE ×1,25 aux voisins, GLITCH désactive ⛔, ECHO copie. Teste chacun avec une configuration dédiée.)*
- [ ] Les actions spéciales sont utilisables. *(Surcharge, Réorganisation, Contre-mesure : chaque test de l'étape 4)*
- [ ] Le résultat du combat est cohérent. *(victoire si l'IA tombe à 0 avant toi ; à 180 s le plus d'intégrité gagne ; trophées/XP corrects)*
- [ ] La progression est sauvegardée. *(étape 5 : trophées, XP, niveau, collection en base)*
- [ ] L'interface fonctionne sur ordinateur et smartphone. *(6.1)*

Test précis par artefact (configure ton système puis joue en `?vitesse=10`) :
| Artefact | Comment vérifier |
|---|---|
| PULSE / SURGE / NOVA | leurs ⚔ s'ajoutent dans « Attaquer » ; NOVA ignore le bouclier adverse puis affiche ⏳ recharge |
| BARRIER / MEND | leurs 🛡 s'ajoutent dans « Défendre » ; MEND soigne de 4 |
| CORE | les voisins affichent `×1.25 (CORE)` ; s'il est désactivé par GLITCH, le bonus disparaît |
| GLITCH | après ton attaque, un artefact adverse est ⛔ désactivé à son prochain tour |
| ECHO | ses valeurs ⚔🛡🔗 sont celles de son voisin de gauche |
| Combo | la barre de puissance monte ; l'action suivante est plus forte, puis la puissance retombe à 0 |

### 6.5 Mini documentation (10 min)
Crée `README.md` à la racine avec : prérequis (XAMPP), installation (copier dans `htdocs`, importer `syntra.sql`), URL de départ, règles du jeu (copie la section 3 de ton guide), limites connues du MVP (pas de multijoueur/Mythique), liste des fichiers. Commit final : `git add . && git commit -m "MVP SYNTRA"` puis `git tag v0.1-mvp`.

---

## Suivi final
- [x] Étape 1 : base de données
- [ ] Étape 2 : comptes
- [ ] Étape 3 : collection
- [ ] Étape 4 : combat
- [ ] Étape 5 : progression
- [ ] Étape 6 : mobile et tests

## Si tu bloques
Envoie-moi **uniquement** : le nom du fichier + le message d'erreur exact (ou la capture de la console F12). Pas besoin de renvoyer tout le code.
