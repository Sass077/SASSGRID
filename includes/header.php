<?php
// includes/header.php — variable attendue : $titre
if (!isset($titre)) $titre = 'Accueil';
?>
<!DOCTYPE html>
<html lang="fr">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title><?= h($titre) ?> – SYNTRA</title>
<link rel="stylesheet" href="<?= BASE ?>/assets/css/style.css">
</head>
<body>
<header class="topbar">
  <a class="logo" href="<?= BASE ?>/index.php">SYNTRA</a>
  <nav>
  <?php if (estConnecte()): ?>
    <a href="<?= BASE ?>/collection.php">Collection</a>
    <a href="<?= BASE ?>/combat.php">Combat</a>
    <a href="<?= BASE ?>/profil.php"><?= h($_SESSION['pseudo']) ?></a>
    <a href="<?= BASE ?>/deconnexion.php">Quitter</a>
  <?php else: ?>
    <a href="<?= BASE ?>/connexion.php">Connexion</a>
    <a href="<?= BASE ?>/inscription.php">Inscription</a>
  <?php endif; ?>
  </nav>
</header>
<main class="container">
