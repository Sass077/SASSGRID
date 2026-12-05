<?php
require_once __DIR__ . '/includes/auth.php';
exigerConnexion();
$uid = (int)$_SESSION['user_id'];
$id  = (int)($_GET['id'] ?? 0);

$st = $pdo->prepare("SELECT c.*, a.nom AS artefact_nom, a.code AS artefact_code, a.rarete AS artefact_rarete, a.description AS artefact_desc
                     FROM combats c LEFT JOIN artefacts a ON a.id = c.artefact_debloque
                     WHERE c.id = ? AND c.utilisateur_id = ? AND c.statut <> 'en_cours'");
$st->execute([$id, $uid]);
$c = $st->fetch();
$u = utilisateurCourant($pdo);

$st = $pdo->prepare("SELECT id, statut, trophees_gagnes, xp_gagne, cree_le
                     FROM combats WHERE utilisateur_id = ? AND statut <> 'en_cours'
                     ORDER BY id DESC LIMIT 10");
$st->execute([$uid]);
$historique = $st->fetchAll();

$titre = 'Résultat';
$classeBody = 'page-resultat';
$scripts = [];
$reveal = null;
if ($c && $c['artefact_code']) {
    $scripts = ['reveal.js'];
    $reveal = ['key' => (int)$c['id'], 'code' => $c['artefact_code'], 'nom' => $c['artefact_nom'],
               'rarete' => $c['artefact_rarete'], 'desc' => $c['artefact_desc']];
}
include __DIR__ . '/includes/header.php';
?>
<?php if ($c): $win = $c['statut'] === 'victoire'; ?>
<section class="card narrow resultat <?= $win ? 'win' : 'lose' ?>">
  <h1><?= $win ? '🏆 Victoire !' : '💀 Défaite' ?></h1>
  <p>Trophées : <strong><?= (int)$c['trophees_gagnes'] > 0 ? '+' : '' ?><?= (int)$c['trophees_gagnes'] ?></strong>
     (total : <?= (int)$u['trophees'] ?>)</p>
  <p>XP : <strong>+<?= (int)$c['xp_gagne'] ?></strong> (niveau <?= (int)$u['niveau'] ?>)</p>
  <?php if ($c['artefact_nom']): ?>
    <p class="debloque">🎁 Nouvel artefact débloqué : <strong><?= h($c['artefact_nom']) ?></strong></p>
  <?php elseif ($win): ?>
    <p class="muted">Tous les artefacts sont déjà débloqués.</p>
  <?php endif; ?>
  <div class="btn-row">
    <a class="btn btn-primary" href="<?= BASE ?>/combat.php">Rejouer</a>
    <a class="btn" href="<?= BASE ?>/collection.php">Collection</a>
  </div>
</section>
<?php else: ?>
<section class="card narrow"><p>Résultat introuvable.</p><a class="btn" href="<?= BASE ?>/combat.php">Retour au combat</a></section>
<?php endif; ?>

<section class="card">
  <h2>10 derniers combats</h2>
  <div class="table-wrap">
  <table>
    <thead><tr><th>#</th><th>Résultat</th><th>Trophées</th><th>XP</th><th>Date</th></tr></thead>
    <tbody>
    <?php foreach ($historique as $r): ?>
      <tr>
        <td><?= (int)$r['id'] ?></td>
        <td><?= $r['statut'] === 'victoire' ? '🏆 Victoire' : '💀 Défaite' ?></td>
        <td><?= (int)$r['trophees_gagnes'] > 0 ? '+' : '' ?><?= (int)$r['trophees_gagnes'] ?></td>
        <td>+<?= (int)$r['xp_gagne'] ?></td>
        <td><?= h($r['cree_le']) ?></td>
      </tr>
    <?php endforeach; ?>
    <?php if (!$historique): ?><tr><td colspan="5">Aucun combat terminé.</td></tr><?php endif; ?>
    </tbody>
  </table>
  </div>
</section>
<?php if ($reveal): ?>
<div id="reveal" class="reveal hidden">
  <canvas id="reveal-canvas"></canvas>
  <div class="reveal-txt">
    <p class="kicker">SIGNAL ARTEFACT DÉCOUVERT</p>
    <h2><?= h($reveal['nom']) ?></h2>
    <p class="rv-rar r-<?= h($reveal['rarete']) ?>"><?= h(ucfirst($reveal['rarete'])) ?></p>
    <p><?= h($reveal['desc']) ?></p>
    <button id="rv-close" class="btn btn-primary" type="button">Récupérer l'artefact</button>
  </div>
</div>
<script>window.REVEAL = <?= json_encode($reveal, JSON_HEX_TAG | JSON_HEX_AMP | JSON_UNESCAPED_UNICODE) ?>;</script>
<?php endif; ?>
<?php include __DIR__ . '/includes/footer.php'; ?>
