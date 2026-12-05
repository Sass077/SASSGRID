<?php
// includes/auth.php — session, helpers et protection des pages
$__cfg = require __DIR__ . '/config.php';
define('BASE', $__cfg['base']);   // réglé dans config.php
session_start();
jetonCsrf();
require_once __DIR__ . '/db.php';

function jetonCsrf(): string {
    if (empty($_SESSION['csrf_token'])) {
        $_SESSION['csrf_token'] = bin2hex(random_bytes(32));
    }
    return $_SESSION['csrf_token'];
}

function renouvelerJetonCsrf(): void {
    $_SESSION['csrf_token'] = bin2hex(random_bytes(32));
}

function verifierJetonCsrf($token): bool {
    return is_string($token)
        && isset($_SESSION['csrf_token'])
        && is_string($_SESSION['csrf_token'])
        && hash_equals($_SESSION['csrf_token'], $token);
}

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
