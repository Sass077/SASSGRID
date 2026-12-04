<?php
// api/fin_combat.php — le SERVEUR calcule les gains (le navigateur envoie seulement victoire/défaite)
require_once __DIR__ . '/../includes/auth.php';
header('Content-Type: application/json; charset=utf-8');

function repondre(int $code, array $payload): void {
    http_response_code($code);
    echo json_encode($payload, JSON_UNESCAPED_UNICODE);
    exit;
}

if (!estConnecte())                        repondre(401, ['ok' => false, 'erreur' => 'Non connecté.']);
if ($_SERVER['REQUEST_METHOD'] !== 'POST') repondre(405, ['ok' => false, 'erreur' => 'Méthode interdite.']);

$data     = json_decode(file_get_contents('php://input'), true);
$combatId = (int)($data['combat_id'] ?? 0);
$resultat = $data['resultat'] ?? '';
if ($combatId <= 0 || !in_array($resultat, ['victoire', 'defaite'], true)) {
    repondre(400, ['ok' => false, 'erreur' => 'Données invalides.']);
}
$uid = (int)$_SESSION['user_id'];

// Ordre de déblocage (NOVA en dernier)
const ORDRE_DEBLOCAGE = ['SURGE', 'ECHO', 'NOVA'];

try {
    $pdo->beginTransaction();

    // Le combat doit appartenir au joueur et être encore en cours (verrou anti double envoi)
    $st = $pdo->prepare("SELECT id FROM combats WHERE id = ? AND utilisateur_id = ? AND statut = 'en_cours' FOR UPDATE");
    $st->execute([$combatId, $uid]);
    if (!$st->fetch()) { $pdo->rollBack(); repondre(409, ['ok' => false, 'erreur' => 'Combat introuvable ou déjà terminé.']); }

    $st = $pdo->prepare('SELECT xp, trophees FROM utilisateurs WHERE id = ? FOR UPDATE');
    $st->execute([$uid]);
    $u = $st->fetch();

    $artefactDebloque = null;
    if ($resultat === 'victoire') {
        $deltaTroph = 20;
        $deltaXp    = 50;
        // Premier artefact de la liste non possédé
        $st = $pdo->prepare('SELECT a.id, a.code FROM artefacts a
                             WHERE a.code = ? AND a.id NOT IN (SELECT artefact_id FROM inventaire WHERE utilisateur_id = ?)');
        foreach (ORDRE_DEBLOCAGE as $code) {
            $st->execute([$code, $uid]);
            $a = $st->fetch();
            if ($a) {
                $pdo->prepare('INSERT INTO inventaire (utilisateur_id, artefact_id) VALUES (?, ?)')->execute([$uid, $a['id']]);
                $artefactDebloque = (int)$a['id'];
                break;
            }
        }
    } else {
        $deltaTroph = -min(10, (int)$u['trophees']);   // jamais sous 0
        $deltaXp    = 15;
    }

    $nouvelXp   = (int)$u['xp'] + $deltaXp;
    $nouvTroph  = (int)$u['trophees'] + $deltaTroph;
    $nouveauNiv = 1 + intdiv($nouvelXp, 100);

    $pdo->prepare('UPDATE utilisateurs SET xp = ?, trophees = ?, niveau = ? WHERE id = ?')
        ->execute([$nouvelXp, $nouvTroph, $nouveauNiv, $uid]);

    $pdo->prepare('UPDATE combats SET statut = ?, trophees_gagnes = ?, xp_gagne = ?, artefact_debloque = ? WHERE id = ?')
        ->execute([$resultat, $deltaTroph, $deltaXp, $artefactDebloque, $combatId]);

    $pdo->commit();
    repondre(200, ['ok' => true]);
} catch (PDOException $e) {
    if ($pdo->inTransaction()) $pdo->rollBack();
    repondre(500, ['ok' => false, 'erreur' => 'Erreur serveur.']);
}
