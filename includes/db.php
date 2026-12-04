<?php
// includes/db.php — connexion PDO (XAMPP : utilisateur root, mot de passe vide)
$pdo = new PDO(
    'mysql:host=localhost;dbname=sassgrid;charset=utf8mb4',
    'root',
    '',
    [
        PDO::ATTR_ERRMODE            => PDO::ERRMODE_EXCEPTION,
        PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
        PDO::ATTR_EMULATE_PREPARES   => false,
    ]
);
