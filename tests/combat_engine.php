<?php
require_once __DIR__ . '/../includes/combat_engine.php';

function verifier(bool $condition, string $message): void {
    if (!$condition) throw new RuntimeException($message);
}

$nova = CombatEngine::nouvelEtat(['NOVA', 'ECHO', null, null, null], 1, 'Test');
$nova['ia']['bouclier'] = 100;
$resultat = CombatEngine::action($nova, 'atk', static function (): float { return 0.0; });
verifier($resultat['events'][0]['outcome']['degats'] === 48, 'ÉCHO doit copier les dégâts et l’effet de NOVA.');
verifier($nova['joueur']['slots'][0]['cd'] === 2, 'Le tir copié doit déclencher la recharge de NOVA.');
verifier(CombatEngine::calcul($nova['joueur'], 'atk')['nova'] == 0, 'ÉCHO doit respecter la recharge de NOVA.');

$mend = CombatEngine::nouvelEtat(['MEND', 'ECHO', null, null, null], 1, 'Test');
$mend['joueur']['hp'] = 50;
$resultat = CombatEngine::action($mend, 'def', static function (): float { return 0.0; });
verifier($resultat['events'][0]['outcome']['soin'] === 8, 'ÉCHO doit reproduire l’effet de soin de MEND.');

$glitch = CombatEngine::nouvelEtat(['GLITCH', 'ECHO', null, null, null], 1, 'Test');
$resultat = CombatEngine::action($glitch, 'atk', static function (): float { return 0.0; });
verifier($resultat['events'][0]['outcome']['glitch'] === 'PULSE, CORE', 'Chaque effet GLITCH copié doit s’appliquer.');
verifier($resultat['state']['version'] === 1, 'Chaque tour validé doit incrémenter la version.');

try {
    CombatEngine::action($glitch, 'victoire', static function (): float { return 0.0; });
    throw new RuntimeException('Une action invalide a été acceptée.');
} catch (InvalidArgumentException $e) {
}

echo "Combat engine checks: OK\n";
