# SYNTRA – Guide détaillé des étapes 2 à 6

Tout le code est déjà écrit dans ce dossier. Chaque étape ci-dessous te dit **quels fichiers copier**, **comment tester**, **ce que tu dois voir**, et **que faire si ça casse**.

## 0. Mise en place (5 min)

1. Dézippe `syntra_etapes_2_a_6.zip`.
2. Copie **le contenu** du dossier `syntra` dans `C:\xampp\htdocs\syntra\` (ne mets pas un `syntra` dans un `syntra`). Fusionne avec ce que tu as déjà.
3. XAMPP : Apache et MySQL doivent être **verts**.
4. Vérifie `includes/db.php` : base `syntra`, utilisateur `root`, mot de passe vide (réglage XAMPP par défaut).
5. Vérifie dans `includes/auth.php` que `BASE` vaut `/syntra`. Si ton dossier s'appelle autrement, change cette seule ligne.

Arborescence finale :

```
syntra/
├─ index.php  inscription.php  connexion.php  deconnexion.php  profil.php
├─ collection.php  combat.php  resultat.php
├─ api/        sauver_config.php  fin_combat.php
├─ includes/   db.php  auth.php  header.php  footer.php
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
1. Ouvre `http://localhost/syntra/` → page d'accueil sombre.
2. Va sur « Inscription », crée `testeur1` / `test1@mail.com` / `motdepasse1`. Tu arrives sur le profil : niveau 1, 0 trophée, 0 XP, **5 / 8 artefacts**.
3. phpMyAdmin : table `utilisateurs` = 1 ligne, mot de passe commence par `$2y$` (haché) ; `inventaire` = 5 lignes ; `configurations` = 1 ligne avec 5 NULL.
4. Clique « Quitter », puis tape directement `http://localhost/syntra/profil.php` → redirection vers la connexion.
5. Connecte-toi avec le pseudo, puis déconnecte-toi et reconnecte-toi avec l'e-mail.
6. Réessaie de t'inscrire avec le même pseudo → message « déjà utilisé ». Essaie un mot de passe de 3 caractères → message d'erreur.

**Erreurs fréquentes**
| Symptôme | Cause / solution |
|---|---|
| `SQLSTATE[HY000] [1049] Unknown database` | Le script SQL de l'étape 1 n'a pas été exécuté. |
| `SQLSTATE[HY000] [1045] Access denied` | Mot de passe root modifié : adapte `db.php`. |
| Page sans style | `BASE` incorrect dans `auth.php`, ou `style.css` mal placé. |
| Redirections vers une page 404 | Le dossier n'est pas `htdocs/syntra`. |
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
1. Va sur « Collection » : 5 artefacts en couleur, SURGE / ECHO / NOVA grisés.
2. Clique SURGE → message « non débloqué ».
3. Place CORE, PULSE, BARRIER, GLITCH, MEND dans les 5 emplacements. Clique deux fois CORE → refusé.
4. Clique « Enregistrer » → « Configuration enregistrée ✔ ».
5. **Recharge la page (F5)** : la configuration est toujours là. ✅ (test de validation de l'étape)
6. phpMyAdmin → `configurations` : slot1..slot5 contiennent les `id` des artefacts.
7. Test de triche (optionnel) : dans la console du navigateur :
   `fetch('/syntra/api/sauver_config.php',{method:'POST',body:JSON.stringify({slots:[8,8,null,null,null]})}).then(r=>r.json()).then(console.log)`
   → doit répondre une erreur (doublon). Avec `[8,null,null,null,null]` → « Artefact non possédé ».

**Erreurs fréquentes**
- *Cliquer ne fait rien* → ouvre la console (F12) : une erreur JS empêche le script. Vérifie que `collection.js` est bien dans `assets/js/`.
- *« Erreur réseau »* → l'URL de l'API est fausse (`BASE`) ou une erreur PHP. Onglet Réseau de F12 → clique la requête → réponse.

**Git :** `git commit -am "Etape 3 : collection"`

---

## Étape 4 – Combat contre l'IA (2 h)

**Fichiers :** `combat.php`, `assets/js/combat.js` (et le CSS déjà fourni).

### Comment ça marche

`combat.php` lit ta configuration, crée une ligne `combats` avec le statut `en_cours` (c'est l'**identifiant de combat** envoyé ensuite au serveur) et passe tout au JS dans `window.COMBAT`.

`combat.js` est le moteur. À chaque **tick d'une seconde** :
1. Les deux camps gagnent +1 énergie (max 10, départ 5).
2. Pour chaque artefact **actif** (non désactivé) : son compteur avance ; quand il atteint son rythme, l'effet se déclenche.
3. L'IA agit toutes les 5 à 8 s si elle a assez d'énergie (action choisie au hasard).
4. L'affichage est redessiné, puis on teste la fin.

Règles implémentées (section 3.2 de ton guide) :
- Intégrité 100 chacun. Fin à 0 ou à 180 s : le plus d'intégrité gagne. **Égalité = défaite** (choix de conception, modifiable dans `terminer(joueur.integrite > ia.integrite)`).
- **CORE** : +25 % de puissance aux voisins gauche/droite (si CORE n'est pas désactivé). Cumulable avec Surcharge (×1,5).
- **BARRIER** : −15 % de dégâts reçus (plafond 60 %). **NOVA l'ignore.**
- **GLITCH** : désactive un artefact adverse actif au hasard 3 s (son compteur est gelé pendant ce temps).
- **ECHO** : rejoue le dernier artefact **actif** de ton camp qui s'est déclenché (jamais lui-même).
- **Surcharge (3 énergie)** : clique le bouton, puis l'artefact → ×1,5 pendant 5 s.
- **Réorganisation (2)** : clique le bouton, puis deux emplacements → ils s'échangent (compteurs inclus).
- **Contre-mesure (4)** : annule le prochain effet adverse **ciblant** ton camp (dégâts ou GLITCH). Un badge 🛡 s'affiche tant qu'elle est active.
- L'IA joue `PULSE, CORE, SURGE, BARRIER, MEND` (constante `CONFIG_IA`, facile à changer).
- Les valeurs sont dans `DEFS` et les constantes en haut du fichier : c'est là que tu équilibres à l'étape 6.

### Mode test accéléré
Ajoute `?vitesse=10` à l'URL : `http://localhost/syntra/combat.php?vitesse=10` → le combat va 10 fois plus vite (max 50). Parfait pour tester sans attendre 3 minutes.

### Tests
1. Remplis ta configuration (étape 3), va sur « Combat ».
2. Clique **Lancer le combat** : le timer descend, les barres de cooldown de chaque artefact se remplissent, le journal en bas affiche les dégâts.
3. À 3 s, PULSE inflige 6 dégâts à l'IA (moins si elle a BARRIER actif : 6 × 0,85 ≈ 5).
4. Attends d'avoir ≥ 3 énergie : clique **Surcharge** (le bouton s'illumine), puis un artefact → il brille ⚡ et affiche `×1.50`.
5. Place CORE à côté de PULSE : PULSE doit afficher `×1.25`. Utilise **Réorganisation** pour échanger deux artefacts et vois le `×` changer.
6. Active la **Contre-mesure** et vérifie dans le journal « contre-mesure ! … annulé ».
7. Laisse finir : fin à 0 intégrité ou 180 s → fenêtre « Victoire/Défaite » → redirection vers `resultat.php` (étape 5).

**Erreurs fréquentes**
- *Rien ne démarre* → console F12. Souvent `combat.js` introuvable.
- *« Système vide »* → configuration non sauvegardée (étape 3).
- *Boutons d'actions grisés* → normal si l'énergie est insuffisante ou si le combat n'a pas démarré.

**Git :** `git commit -am "Etape 4 : combat"`

---

## Étape 5 – Résultats et progression (1 h)

**Fichiers :** `api/fin_combat.php`, `resultat.php`.

**Principe de sécurité central :** le navigateur envoie seulement `{combat_id, resultat}`. Le **serveur** calcule tout :
- Victoire : +20 trophées, +50 XP, déblocage du premier artefact non possédé dans l'ordre **SURGE → ECHO → NOVA**.
- Défaite : −10 trophées (jamais sous 0), +15 XP.
- Niveau = `1 + intdiv(xp, 100)`.
- Le combat doit exister, t'appartenir et être `en_cours` (verrou `FOR UPDATE` dans une transaction) → impossible de valider deux fois le même combat ou celui d'un autre joueur.
- `trophees_gagnes` stocke la **variation réelle** (si tu as 4 trophées et perds, c'est −4, pas −10).

**Tests (test de validation)**
1. Note tes stats (profil) : par exemple 0 trophée, 0 XP.
2. Fais une victoire (astuce : `?vitesse=20`, ou clique « Abandonner » pour tester une défaite).
3. Sur `resultat.php` : « Victoire ! +20 trophées, +50 XP, 🎁 SURGE débloqué ».
4. phpMyAdmin : `utilisateurs` (trophées 20, xp 50) ; `inventaire` (6 lignes) ; `combats` (statut `victoire`, `artefact_debloque` renseigné).
5. Va sur « Collection » : SURGE est maintenant en couleur.
6. Fais 2 victoires de plus → XP 150 → **niveau 2**. Après 3 victoires au total, tous les artefacts sont débloqués et le message « Tous les artefacts sont déjà débloqués » apparaît.
7. Abandonne un combat à 0 trophée : les trophées restent à 0, XP +15.
8. Recharge `resultat.php?id=N` : pas de double gain (le combat n'est plus `en_cours`).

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
4. Test réel : sur ton téléphone (même Wi-Fi), ouvre `http://IP-DE-TON-PC/syntra/` (obtiens l'IP avec `ipconfig`, autorise Apache dans le pare-feu Windows). Termine **un combat complet** depuis le téléphone.

Le CSS gère déjà : combat en une colonne (IA au-dessus, toi en dessous), boutons d'action pleine largeur, tableau scrollable.

### 6.2 Sécurité (15 min)
| Contrôle | Où | Statut dans le code |
|---|---|---|
| Requêtes préparées partout | tous les `.php` | ✅ `prepare/execute` (aucune variable concaténée dans le SQL ; vérifie avec Ctrl+Maj+F « `$_POST` » dans ton éditeur) |
| `htmlspecialchars` à l'affichage | via `h()` | ✅ à chaque sortie de texte utilisateur |
| Mots de passe hachés | inscription/connexion | ✅ `password_hash` / `password_verify` |
| Pages protégées | `exigerConnexion()` | ✅ profil, collection, combat, résultat, API (401 sinon) |
| Possession des artefacts | `sauver_config.php` | ✅ vérifiée côté serveur |
| Gains calculés serveur | `fin_combat.php` | ✅ + verrou anti double validation |
| Session | login/inscription | ✅ `session_regenerate_id` |

À tester à la main : déconnecte-toi puis ouvre directement `collection.php`, `combat.php`, `resultat.php?id=1` et `api/fin_combat.php` → redirection ou erreur 401. Crée un compte avec le pseudo `<b>x</b>` → refusé (regex). Test XSS e-mail : refusé par `filter_var`.

Améliorations possibles si tu as le temps (non obligatoires pour le MVP) :
- Un jeton **CSRF** sur les formulaires.
- Limiter les tentatives de connexion.
- Refuser `fin_combat` si le combat a duré moins de ~5 s côté serveur (compare `cree_le` à `NOW()`), et retirer le mode `?vitesse=` avant toute mise en ligne.

### 6.3 Équilibrage (20 min)
Joue 5 à 10 combats avec différentes configurations. Objectifs raisonnables :
- Un système correct gagne **plus de la moitié** des combats mais pas tous.
- Un combat dure typiquement **60 à 150 s**.
- Aucun artefact n'est inutile ni obligatoire.

Où régler :
| Problème | Réglage dans `combat.js` |
|---|---|
| L'IA est trop faible/forte | `CONFIG_IA`, `IA_INTERVALLE` |
| Combats trop courts | baisser `degats` des artefacts (`DEFS`) |
| BARRIER trop forte | `reduction` ou `REDUC_MAX` |
| Énergie trop abondante | `ENERGIE_MAX`, `ENERGIE_DEPART`, ou +1/seconde dans `tick()` |
| Surcharge trop puissante | `SURCHARGE_BONUS`, `SURCHARGE_DUREE` |
| GLITCH trop fort | `duree` de GLITCH |

Pense à garder les valeurs de la base (`artefacts.puissance`, `description`) cohérentes avec `DEFS` : actuellement l'affichage de la collection lit la base, la logique de combat lit `DEFS`. Si tu changes un chiffre, change-le aux deux endroits (ou mets à jour la description en SQL).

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

Test précis par artefact (configure ton système puis lance `?vitesse=5`) :
| Artefact | Comment vérifier |
|---|---|
| PULSE | −6 à l'IA toutes les 3 s dans le journal |
| SURGE | −15 toutes les 6 s |
| NOVA | −30 toutes les 10 s, **même si l'IA a BARRIER actif** |
| MEND | « +4 » toutes les 4 s, ne dépasse jamais 100 |
| BARRIER | dégâts reçus un peu plus faibles (6 → 5) |
| CORE | l'artefact voisin affiche `×1.25` ; s'il est désactivé par GLITCH, le bonus disparaît |
| GLITCH | un artefact adverse passe en ⛔ 3 s, son compteur est figé |
| ECHO | « ECHO copie X » dans le journal |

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
