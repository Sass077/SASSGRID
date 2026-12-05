<?php
require_once __DIR__ . '/includes/auth.php';
$titre = 'Accueil';
$classeBody = 'page-accueil';
$u = utilisateurCourant($pdo);
$scripts = [];
include __DIR__ . '/includes/header.php';
?>
<section class="hero">
  <p class="kicker">STATION-FORGE · SECTEUR MORT</p>
  <h1 class="titre-neon">SYNTRA</h1>
  <p class="accroche">Découvre des artefacts. Assemble ton système. Domine l'Arène.</p>

  <div class="duo">
    <figure class="tilt duo-a">
      <img src="<?= BASE ?>/assets/img/noyau.jpg" alt="Le Noyau, artefact de puissance" loading="lazy">
      <figcaption><strong>Stratégie : puissance</strong><br>CORE, PULSE, ECHO…</figcaption>
    </figure>
    <div class="versus">VS</div>
    <figure class="tilt duo-b">
      <img src="<?= BASE ?>/assets/img/cristal.jpg" alt="Le Cristal, artefact de perturbation" loading="lazy">
      <figcaption><strong>Stratégie : perturbation</strong><br>GLITCH, contrôle…</figcaption>
    </figure>
  </div>

  <?php if ($u): ?>
    <p>Bienvenue, Opérateur <strong><?= h($u['pseudo']) ?></strong> — niveau <?= (int)$u['niveau'] ?> · <?= (int)$u['trophees'] ?> 🏆</p>
    <div class="btn-row center">
      <a class="btn" href="<?= BASE ?>/collection.php">Reliquaire</a>
      <a class="btn btn-primary" href="<?= BASE ?>/combat.php">Entrer dans l'Arène</a>
    </div>
  <?php else: ?>
    <div class="btn-row center">
      <a class="btn btn-primary" href="<?= BASE ?>/inscription.php">Devenir Opérateur</a>
      <a class="btn" href="<?= BASE ?>/connexion.php">Se connecter</a>
      <a class="btn" href="<?= BASE ?>/histoire.php">Lire l'histoire</a>
    </div>
  <?php endif; ?>
</section>
<script>
  // Premier visiteur : on propose l'histoire
  try { if (!localStorage.getItem('syntra_histoire') && !<?= $u ? 'true' : 'false' ?>) document.body.classList.add('premiere-visite'); } catch (e) {}
</script>
<?php include __DIR__ . '/includes/footer.php'; ?>
