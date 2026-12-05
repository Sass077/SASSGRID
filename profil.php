<?php
require_once __DIR__ . '/includes/auth.php';
exigerConnexion();
$u = utilisateurCourant($pdo);
if (!$u) { header('Location: ' . BASE . '/deconnexion.php'); exit; }

$st = $pdo->prepare('SELECT COUNT(*) FROM inventaire WHERE utilisateur_id = ?');
$st->execute([$u['id']]);
$nbArtefacts = (int)$st->fetchColumn();

$st = $pdo->prepare("SELECT
    SUM(statut='victoire') AS v, SUM(statut='defaite') AS d
    FROM combats WHERE utilisateur_id = ?");
$st->execute([$u['id']]);
$stats = $st->fetch();
$victoires = (int)($stats['v'] ?? 0);
$defaites  = (int)($stats['d'] ?? 0);

$xpDansNiveau = $u['xp'] % 100;

$titre = 'Profil';
$classeBody = 'page-profil';
include __DIR__ . '/includes/header.php';
?>
<section class="card">
  <h1>Profil de <?= h($u['pseudo']) ?></h1>
  <div class="stats">
    <div><span>Niveau</span><strong><?= (int)$u['niveau'] ?></strong></div>
    <div><span>Trophées</span><strong><?= (int)$u['trophees'] ?> 🏆</strong></div>
    <div><span>XP</span><strong><?= (int)$u['xp'] ?></strong></div>
    <div><span>Artefacts</span><strong><?= $nbArtefacts ?> / 8</strong></div>
    <div><span>Victoires</span><strong><?= $victoires ?></strong></div>
    <div><span>Défaites</span><strong><?= $defaites ?></strong></div>
  </div>
  <p>Progression vers le niveau <?= (int)$u['niveau'] + 1 ?> : <?= $xpDansNiveau ?> / 100 XP</p>
  <div class="bar"><span style="width:<?= $xpDansNiveau ?>%"></span></div>
  <p class="muted">E-mail : <?= h($u['email']) ?> · Inscrit le <?= h($u['cree_le']) ?></p>
</section>
<?php include __DIR__ . '/includes/footer.php'; ?>
