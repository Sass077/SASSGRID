<?php
// includes/auth.php — session, helpers et protection des pages
define('BASE', '/sassgrid');          // dossier du projet dans htdocs
session_start();
require_once __DIR__ . '/db.php';

function estConnecte(): bool {
    return isset($_SESSION['user_id']);
}

function exigerConnexion(): void {
    if (!estConnecte()) {
        header('Location: ' . BASE . '/connexion.php');
        exit;
    }
}

// Échappe tout texte affiché (protection XSS)
function h($s): string {
    return htmlspecialchars((string)$s, ENT_QUOTES, 'UTF-8');
}

function utilisateurCourant(PDO $pdo): ?array {
    if (!estConnecte()) return null;
    $st = $pdo->prepare('SELECT id, pseudo, email, xp, niveau, trophees, cree_le FROM utilisateurs WHERE id = ?');
    $st->execute([$_SESSION['user_id']]);
    return $st->fetch() ?: null;
}
