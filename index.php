<?php
require_once __DIR__ . '/includes/auth.php';
$titre = 'Accueil';
$u = utilisateurCourant($pdo);
include __DIR__ . '/includes/header.php';
?>
<section class="hero card">
  <h1>SYNTRA</h1>
  <p>Assemble ton système de 5 artefacts, choisis bien leur ordre, et affronte l'IA dans un combat tactique en temps réel.</p>
  <?php if ($u): ?>
    <p>Bienvenue <strong><?= h($u['pseudo']) ?></strong> — niveau <?= (int)$u['niveau'] ?> · <?= (int)$u['trophees'] ?> 🏆</p>
    <div class="btn-row">
      <a class="btn" href="<?= BASE ?>/collection.php">Ma collection</a>
      <a class="btn btn-primary" href="<?= BASE ?>/combat.php">Lancer un combat</a>
    </div>
  <?php else: ?>
    <div class="btn-row">
      <a class="btn btn-primary" href="<?= BASE ?>/inscription.php">Créer un compte</a>
      <a class="btn" href="<?= BASE ?>/connexion.php">Se connecter</a>
    </div>
  <?php endif; ?>
</section>
<?php include __DIR__ . '/includes/footer.php'; ?>
