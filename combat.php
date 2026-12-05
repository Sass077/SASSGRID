<?php
require_once __DIR__ . '/includes/auth.php';
require_once __DIR__ . '/includes/combat_engine.php';
exigerConnexion();
$uid = (int)$_SESSION['user_id'];

$titre = 'Combat';
$classeBody = 'page-combat';

$pdo->beginTransaction();
$st = $pdo->prepare('SELECT pseudo, niveau FROM utilisateurs WHERE id = ? FOR UPDATE');
$st->execute([$uid]);
$u = $st->fetch();
if (!$u) {
    $pdo->rollBack();
    header('Location: ' . BASE . '/deconnexion.php');
    exit;
}

$st = $pdo->prepare("SELECT id, etat_json FROM combats
                     WHERE utilisateur_id = ? AND statut = 'en_cours' AND etat_json IS NOT NULL
                     ORDER BY id DESC LIMIT 1 FOR UPDATE");
$st->execute([$uid]);
$combat = $st->fetch();
if ($combat) {
    $state = json_decode($combat['etat_json'], true);
    if (!is_array($state) || !CombatEngine::etatValide($state) || $state['status'] !== 'en_cours') {
        $pdo->rollBack();
        http_response_code(500);
        exit('État du combat invalide. Contacte l’administrateur.');
    }
    $combatId = (int)$combat['id'];
} else {
    $st = $pdo->prepare('SELECT slot1, slot2, slot3, slot4, slot5 FROM configurations WHERE utilisateur_id = ?');
    $st->execute([$uid]);
    $config = $st->fetch() ?: [];
    $codes = [];
    $map = [];
    foreach ($pdo->query('SELECT id, code FROM artefacts') as $artefact) {
        $map[(int)$artefact['id']] = $artefact['code'];
    }
    for ($i = 1; $i <= 5; $i++) {
        $idArtefact = $config["slot$i"] ?? null;
        $codes[] = ($idArtefact !== null && isset($map[(int)$idArtefact]))
            ? $map[(int)$idArtefact]
            : null;
    }

    if (count(array_filter($codes)) === 0) {
        $pdo->rollBack();
        include __DIR__ . '/includes/header.php';
        echo '<section class="card narrow"><h1>Système vide</h1><p>Place au moins un artefact dans ton système avant de combattre.</p>'
           . '<a class="btn btn-primary" href="' . BASE . '/collection.php">Aller à la collection</a></section>';
        include __DIR__ . '/includes/footer.php';
        exit;
    }

    $state = CombatEngine::nouvelEtat($codes, (int)$u['niveau'], $u['pseudo']);
    $stateJson = json_encode($state, JSON_UNESCAPED_UNICODE);
    if ($stateJson === false) {
        $pdo->rollBack();
        http_response_code(500);
        exit('Impossible de créer l’état du combat.');
    }
    $st = $pdo->prepare("INSERT INTO combats (utilisateur_id, statut, etat_json) VALUES (?, 'en_cours', ?)");
    $st->execute([$uid, $stateJson]);
    $combatId = (int)$pdo->lastInsertId();
}
$pdo->commit();

$data = [
    'id'        => $combatId,
    'state'     => $state,
    'csrf'      => jetonCsrf(),
    'urlAction' => BASE . '/api/action_combat.php',
    'urlRes'    => BASE . '/resultat.php',
];

$scripts = ['moteur.js', 'combat.js'];
include __DIR__ . '/includes/header.php';
?>
<div class="combat-top">
  <h1>L'Arène</h1>
  <div class="tour-box"><div id="tour" class="timer">Tour 1 / 10</div><div id="banniere" class="banniere b-j">À VOUS DE JOUER</div></div>
</div>

<div class="arene">
  <section class="side card" id="side-ia">
    <h2>IA SYNTRA</h2>
    <div class="label">Intégrité <span id="ia-int-txt">100</span> <span id="ia-sh" class="tag hidden">🛡 0</span></div>
    <div class="bar bar-int"><span id="ia-int"></span></div>
    <div class="label">Puissance <span id="ia-en-txt">0/6</span></div>
    <div class="bar bar-en"><span id="ia-en"></span></div>
    <div class="slots-combat" id="slots-ia"></div>
  </section>

  <section class="side card" id="side-joueur">
    <h2><?= h($_SESSION['pseudo']) ?></h2>
    <div class="label">Intégrité <span id="j-int-txt">100</span> <span id="j-sh" class="tag hidden">🛡 0</span></div>
    <div class="bar bar-int"><span id="j-int"></span></div>
    <div class="label">Puissance <span id="j-en-txt">0/6</span></div>
    <div class="bar bar-en"><span id="j-en"></span></div>
    <div class="slots-combat" id="slots-joueur"></div>
  </section>
</div>

<div class="actions actions-tour">
  <button type="button" class="btn act act-atk" id="act-atk"><span class="ic">⚔</span> Attaquer<small id="pv-atk"></small></button>
  <button type="button" class="btn act act-def" id="act-def"><span class="ic">🛡</span> Défendre<small id="pv-def"></small></button>
  <button type="button" class="btn act act-combo" id="act-combo"><span class="ic">🔗</span> Combo<small id="pv-combo"></small></button>
</div>
<p id="hint" class="hint"></p>
<div class="btn-row"><button type="button" class="btn" id="btn-abandon">Abandonner</button></div>

<details class="card regles">
  <summary>Règles du combat</summary>
  <ul>
    <li>Chacun son tour, <strong>10 tours</strong> chacun. Tu joues en premier. À 0 d'intégrité on perd ; au dernier tour, le plus d'intégrité gagne (égalité = défaite).</li>
    <li><strong>⚔ Attaquer</strong> : tous tes artefacts frappent, de gauche à droite. Le bouclier adverse absorbe une partie des dégâts. NOVA ignore les boucliers.</li>
    <li><strong>🛡 Défendre</strong> : crée un bouclier jusqu'à ton prochain tour. Il renvoie 40 % des dégâts absorbés à l'attaquant. MEND te soigne.</li>
    <li><strong>🔗 Combo</strong> : tu n'attaques pas et tu ne te protèges pas, mais tu charges de la <strong>puissance</strong> : chaque point donne +25 % à ta prochaine attaque <em>ou</em> défense (puis la puissance retombe à 0).</li>
    <li>Les chiffres ⚔ 🛡 🔗 sur chaque artefact sont ses valeurs actuelles. <strong>CORE</strong> renforce ses voisins de 25 %, <strong>ECHO</strong> copie l'artefact à sa gauche, <strong>GLITCH</strong> en attaque désactive un artefact ennemi pour son prochain tour.</li>
    <li>Pierre-feuille-ciseaux : la défense contre l'attaque, le combo contre la défense, l'attaque contre le combo. L'IA observe ce que tu fais.</li>
  </ul>
</details>

<ul id="log" class="log"></ul>

<div id="overlay" class="overlay hidden">
  <div class="card narrow">
    <h2 id="ov-titre"></h2>
    <p id="ov-txt"></p>
    <button type="button" class="btn btn-primary hidden" id="ov-retry">Réessayer</button>
  </div>
</div>

<script>window.COMBAT = <?= json_encode($data, JSON_HEX_TAG | JSON_HEX_AMP | JSON_UNESCAPED_UNICODE) ?>;</script>
<?php include __DIR__ . '/includes/footer.php'; ?>
