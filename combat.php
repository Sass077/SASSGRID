<?php
require_once __DIR__ . '/includes/auth.php';
exigerConnexion();
$uid = (int)$_SESSION['user_id'];

// Configuration du joueur -> codes d'artefacts
$st = $pdo->prepare('SELECT slot1, slot2, slot3, slot4, slot5 FROM configurations WHERE utilisateur_id = ?');
$st->execute([$uid]);
$cfg = $st->fetch() ?: [];
$codes = [];
$map = [];
foreach ($pdo->query('SELECT id, code FROM artefacts') as $a) $map[(int)$a['id']] = $a['code'];
for ($i = 1; $i <= 5; $i++) {
    $v = $cfg["slot$i"] ?? null;
    $codes[] = ($v !== null && isset($map[(int)$v])) ? $map[(int)$v] : null;
}

$titre = 'Combat';

// Aucun artefact posé : on renvoie vers la collection
if (count(array_filter($codes)) === 0) {
    include __DIR__ . '/includes/header.php';
    echo '<section class="card narrow"><h1>Système vide</h1><p>Place au moins un artefact dans ton système avant de combattre.</p>'
       . '<a class="btn btn-primary" href="' . BASE . '/collection.php">Aller à la collection</a></section>';
    include __DIR__ . '/includes/footer.php';
    exit;
}

// Enregistre le combat (statut en_cours)
$st = $pdo->prepare("INSERT INTO combats (utilisateur_id, statut) VALUES (?, 'en_cours')");
$st->execute([$uid]);
$combatId = (int)$pdo->lastInsertId();

$data = [
    'id'      => $combatId,
    'joueur'  => $codes,
    'pseudo'  => $_SESSION['pseudo'],
    'urlFin'  => BASE . '/api/fin_combat.php',
    'urlRes'  => BASE . '/resultat.php',
];

$scripts = ['combat.js'];
include __DIR__ . '/includes/header.php';
?>
<div class="combat-top">
  <h1>Arène</h1>
  <div id="timer" class="timer">180</div>
</div>

<div class="arene">
  <section class="side card" id="side-ia">
    <h2>IA SYNTRA</h2>
    <div class="label">Intégrité <span id="ia-int-txt">100</span></div>
    <div class="bar bar-int"><span id="ia-int"></span></div>
    <div class="label">Énergie <span id="ia-en-txt">5</span>/10 <span id="ia-contre" class="tag hidden">🛡 contre-mesure</span></div>
    <div class="bar bar-en"><span id="ia-en"></span></div>
    <div class="slots-combat" id="slots-ia"></div>
  </section>

  <section class="side card" id="side-joueur">
    <h2><?= h($_SESSION['pseudo']) ?></h2>
    <div class="label">Intégrité <span id="j-int-txt">100</span></div>
    <div class="bar bar-int"><span id="j-int"></span></div>
    <div class="label">Énergie <span id="j-en-txt">5</span>/10 <span id="j-contre" class="tag hidden">🛡 contre-mesure</span></div>
    <div class="bar bar-en"><span id="j-en"></span></div>
    <div class="slots-combat" id="slots-joueur"></div>
  </section>
</div>

<div class="actions">
  <button type="button" class="btn" id="act-surcharge">⚡ Surcharge <small>(3)</small></button>
  <button type="button" class="btn" id="act-reorg">🔀 Réorganisation <small>(2)</small></button>
  <button type="button" class="btn" id="act-contre">🛡 Contre-mesure <small>(4)</small></button>
</div>
<p id="hint" class="hint">Appuie sur « Lancer le combat » pour commencer.</p>

<div class="btn-row">
  <button type="button" class="btn btn-primary" id="btn-start">Lancer le combat</button>
  <button type="button" class="btn" id="btn-abandon" disabled>Abandonner</button>
</div>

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
