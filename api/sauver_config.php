<?php
// api/sauver_config.php — enregistre les 5 emplacements (vérifications côté serveur)
require_once __DIR__ . '/../includes/auth.php';
header('Content-Type: application/json; charset=utf-8');

function repondre(int $code, array $payload): void {
    http_response_code($code);
    echo json_encode($payload, JSON_UNESCAPED_UNICODE);
    exit;
}

if (!estConnecte())                          repondre(401, ['ok' => false, 'erreur' => 'Non connecté.']);
if ($_SERVER['REQUEST_METHOD'] !== 'POST')   repondre(405, ['ok' => false, 'erreur' => 'Méthode interdite.']);
if (!verifierJetonCsrf($_SERVER['HTTP_X_CSRF_TOKEN'] ?? null)) {
    repondre(403, ['ok' => false, 'erreur' => 'Jeton de sécurité invalide.']);
}

$data  = json_decode(file_get_contents('php://input'), true);
$slots = $data['slots'] ?? null;
if (!is_array($slots) || count($slots) !== 5) repondre(400, ['ok' => false, 'erreur' => 'Il faut exactement 5 emplacements.']);
$slots = array_values($slots);

// Chaque emplacement : entier ou null
foreach ($slots as $s) {
    if ($s !== null && !is_int($s)) repondre(400, ['ok' => false, 'erreur' => 'Valeur invalide.']);
}

// Pas de doublon
$remplis = array_filter($slots, fn($s) => $s !== null);
if (count($remplis) !== count(array_unique($remplis))) {
    repondre(400, ['ok' => false, 'erreur' => 'Un artefact ne peut être posé qu\'une fois.']);
}

// Le joueur doit posséder chaque artefact
$uid = (int)$_SESSION['user_id'];
$st = $pdo->prepare('SELECT artefact_id FROM inventaire WHERE utilisateur_id = ?');
$st->execute([$uid]);
$possedes = array_map('intval', $st->fetchAll(PDO::FETCH_COLUMN));
foreach ($remplis as $s) {
    if (!in_array($s, $possedes, true)) repondre(403, ['ok' => false, 'erreur' => 'Artefact non possédé.']);
}

$st = $pdo->prepare('INSERT INTO configurations (utilisateur_id, slot1, slot2, slot3, slot4, slot5)
                     VALUES (?, ?, ?, ?, ?, ?)
                     ON DUPLICATE KEY UPDATE slot1=VALUES(slot1), slot2=VALUES(slot2), slot3=VALUES(slot3),
                                             slot4=VALUES(slot4), slot5=VALUES(slot5)');
$st->execute([$uid, $slots[0], $slots[1], $slots[2], $slots[3], $slots[4]]);

repondre(200, ['ok' => true]);
