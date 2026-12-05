<?php
require_once __DIR__ . '/../includes/auth.php';
header('Content-Type: application/json; charset=utf-8');
http_response_code(410);
echo json_encode([
    'ok' => false,
    'erreur' => 'Cette API est retirée. Le résultat est calculé par le serveur pendant le combat.',
], JSON_UNESCAPED_UNICODE);
