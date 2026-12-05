<?php
// includes/header.php — variables : $titre, $classeBody (optionnel)
if (!isset($titre)) $titre = 'Accueil';
?>
<!DOCTYPE html>
<html lang="fr">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="theme-color" content="#04050d">
<title><?= h($titre) ?> – SYNTRA</title>
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Orbitron:wght@500;700;900&family=Rajdhani:wght@400;500;600;700&display=swap" rel="stylesheet">
<link rel="stylesheet" href="<?= BASE ?>/assets/css/style.css?v=<?= filemtime(__DIR__ . '/../assets/css/style.css') ?>">
</head>
<body class="<?= h($classeBody ?? '') ?>">
<canvas id="space-bg" aria-hidden="true"></canvas>
<div class="vignette" aria-hidden="true"></div>
<header class="topbar">
  <a class="logo" href="<?= BASE ?>/index.php">SYN<span>TRA</span></a>
  <nav>
  <?php if (estConnecte()): ?>
    <a href="<?= BASE ?>/collection.php">Reliquaire</a>
    <a href="<?= BASE ?>/combat.php">Arène</a>
    <a href="<?= BASE ?>/histoire.php">Histoire</a>
    <a href="<?= BASE ?>/profil.php"><?= h($_SESSION['pseudo']) ?></a>
    <a href="<?= BASE ?>/deconnexion.php">Quitter</a>
  <?php else: ?>
    <a href="<?= BASE ?>/histoire.php">Histoire</a>
    <a href="<?= BASE ?>/connexion.php">Connexion</a>
    <a href="<?= BASE ?>/inscription.php">Inscription</a>
  <?php endif; ?>
  </nav>
</header>
<main class="container">
