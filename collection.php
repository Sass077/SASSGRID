<?php
require_once __DIR__ . '/includes/auth.php';
exigerConnexion();
$uid = (int)$_SESSION['user_id'];

// Tous les artefacts
$artefacts = $pdo->query('SELECT id, code, nom, rarete, description FROM artefacts ORDER BY id')->fetchAll();

// Artefacts possédés
$st = $pdo->prepare('SELECT artefact_id FROM inventaire WHERE utilisateur_id = ?');
$st->execute([$uid]);
$possedes = array_map('intval', $st->fetchAll(PDO::FETCH_COLUMN));

// Configuration actuelle
$st = $pdo->prepare('SELECT slot1, slot2, slot3, slot4, slot5 FROM configurations WHERE utilisateur_id = ?');
$st->execute([$uid]);
$cfg = $st->fetch() ?: ['slot1'=>null,'slot2'=>null,'slot3'=>null,'slot4'=>null,'slot5'=>null];
$slots = [];
for ($i = 1; $i <= 5; $i++) $slots[] = $cfg["slot$i"] !== null ? (int)$cfg["slot$i"] : null;

// Données pour le JavaScript
$data = [
    'artefacts' => [],
    'owned' => $possedes,
    'config' => $slots,
    'csrf' => jetonCsrf(),
    'urlSave' => BASE . '/api/sauver_config.php',
];
foreach ($artefacts as $a) {
    $data['artefacts'][(int)$a['id']] = ['code' => $a['code'], 'nom' => $a['nom'], 'rarete' => $a['rarete']];
}

$labels = ['commun'=>'Commun','rare'=>'Rare','epique'=>'Épique','legendaire'=>'Légendaire','mythique'=>'Mythique'];

$titre = 'Collection';
$scripts = ['collection.js', 'vault.js'];
$classeBody = 'page-collection';
include __DIR__ . '/includes/header.php';
?>
<h1>Le Reliquaire</h1>

<section class="card vault-card">
  <div id="vault" class="vault">
    <canvas id="vault-canvas"></canvas>
    <div id="vault-label" class="vault-label"></div>
    <div class="vault-help">Glisse pour tourner · clique un artefact pour le placer</div>
  </div>
</section>

<section class="card">
  <h2>Mon système · 5 emplacements</h2>
  <p class="muted">L'ordre compte : CORE renforce ses voisins de gauche et de droite. Clique un emplacement puis un artefact.</p>
  <div id="slots" class="slots-edit"></div>
  <div class="btn-row">
    <button id="btn-save" class="btn btn-primary" type="button">Enregistrer</button>
    <button id="btn-clear" class="btn" type="button">Tout vider</button>
    <span id="msg" class="msg"></span>
  </div>
</section>

<section class="card">
  <h2>Artefacts (<?= count($possedes) ?> / <?= count($artefacts) ?>)</h2>
  <div class="grid-artefacts">
  <?php foreach ($artefacts as $a):
        $id = (int)$a['id']; $own = in_array($id, $possedes, true); ?>
    <div class="artefact tilt r-<?= h($a['rarete']) ?> <?= $own ? 'possede' : 'verrouille' ?>"
         data-id="<?= $id ?>" data-owned="<?= $own ? 1 : 0 ?>">
      <div class="art-visu code-<?= h($a['code']) ?>"></div>
      <div class="art-nom"><?= h($a['nom']) ?></div>
      <div class="art-rarete"><?= h($labels[$a['rarete']] ?? $a['rarete']) ?></div>
      <div class="art-desc"><?= h($a['description']) ?></div>
      <?php if (!$own): ?><div class="art-lock">🔒 Non débloqué</div><?php endif; ?>
    </div>
  <?php endforeach; ?>
  </div>
</section>

<script>window.SYNTRA = <?= json_encode($data, JSON_HEX_TAG | JSON_HEX_AMP | JSON_UNESCAPED_UNICODE) ?>;</script>
<?php include __DIR__ . '/includes/footer.php'; ?>
