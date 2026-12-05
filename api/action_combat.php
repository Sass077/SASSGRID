<?php
require_once __DIR__ . '/../includes/auth.php';
require_once __DIR__ . '/../includes/combat_engine.php';
header('Content-Type: application/json; charset=utf-8');

function repondreCombat(int $code, array $payload): void {
    http_response_code($code);
    echo json_encode($payload, JSON_UNESCAPED_UNICODE);
    exit;
}

function decoderEtatCombat($json): ?array {
    if (!is_string($json) || $json === '') return null;
    $etat = json_decode($json, true);
    return is_array($etat) && CombatEngine::etatValide($etat) ? $etat : null;
}

if (!estConnecte()) repondreCombat(401, ['ok' => false, 'erreur' => 'Non connecté.']);
$uid = (int)$_SESSION['user_id'];

if ($_SERVER['REQUEST_METHOD'] === 'GET') {
    $combatId = (int)($_GET['combat_id'] ?? 0);
    if ($combatId <= 0) repondreCombat(400, ['ok' => false, 'erreur' => 'Combat invalide.']);

    $st = $pdo->prepare('SELECT statut, etat_json FROM combats WHERE id = ? AND utilisateur_id = ?');
    $st->execute([$combatId, $uid]);
    $combat = $st->fetch();
    if (!$combat) repondreCombat(404, ['ok' => false, 'erreur' => 'Combat introuvable.']);
    $etat = decoderEtatCombat($combat['etat_json']);
    if (!$etat || $etat['status'] !== $combat['statut']) {
        repondreCombat(500, ['ok' => false, 'erreur' => 'État du combat illisible.']);
    }
    repondreCombat(200, [
        'ok' => true,
        'state' => $etat,
        'status' => $combat['statut'],
        'finished' => $combat['statut'] !== 'en_cours',
    ]);
}

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    header('Allow: GET, POST');
    repondreCombat(405, ['ok' => false, 'erreur' => 'Méthode interdite.']);
}
if (!verifierJetonCsrf($_SERVER['HTTP_X_CSRF_TOKEN'] ?? null)) {
    repondreCombat(403, ['ok' => false, 'erreur' => 'Jeton de sécurité invalide.']);
}

$data = json_decode(file_get_contents('php://input'), true);
if (!is_array($data)
    || !isset($data['combat_id'], $data['version'], $data['action'])
    || !is_int($data['combat_id'])
    || !is_int($data['version'])
    || !is_string($data['action'])
    || $data['combat_id'] <= 0
    || $data['version'] < 0
    || !in_array($data['action'], ['atk', 'def', 'combo', 'abandon'], true)
) {
    repondreCombat(400, ['ok' => false, 'erreur' => 'Données invalides.']);
}

try {
    $pdo->beginTransaction();
    $st = $pdo->prepare('SELECT statut, etat_json FROM combats WHERE id = ? AND utilisateur_id = ? FOR UPDATE');
    $st->execute([$data['combat_id'], $uid]);
    $combat = $st->fetch();
    if (!$combat) {
        $pdo->rollBack();
        repondreCombat(404, ['ok' => false, 'erreur' => 'Combat introuvable.']);
    }

    $etat = decoderEtatCombat($combat['etat_json']);
    if (!$etat || $etat['status'] !== $combat['statut']) {
        $pdo->rollBack();
        error_log('Combat sans état serveur : ' . (int)$data['combat_id']);
        repondreCombat(500, ['ok' => false, 'erreur' => 'État du combat illisible.']);
    }
    if ($combat['statut'] !== 'en_cours') {
        $pdo->rollBack();
        repondreCombat(409, [
            'ok' => false,
            'erreur' => 'Combat déjà terminé.',
            'state' => $etat,
            'status' => $combat['statut'],
            'finished' => true,
        ]);
    }
    if ($etat['version'] !== $data['version']) {
        $pdo->rollBack();
        repondreCombat(409, [
            'ok' => false,
            'erreur' => 'Le combat a changé. État resynchronisé.',
            'state' => $etat,
            'status' => $combat['statut'],
            'finished' => false,
        ]);
    }

    $resultat = $data['action'] === 'abandon'
        ? CombatEngine::abandonner($etat)
        : CombatEngine::action($etat, $data['action']);

    $status = $resultat['state']['status'];
    $deltaTroph = 0;
    $deltaXp = 0;
    $artefactDebloque = null;
    if ($resultat['finished']) {
        $st = $pdo->prepare('SELECT xp, trophees FROM utilisateurs WHERE id = ? FOR UPDATE');
        $st->execute([$uid]);
        $utilisateur = $st->fetch();
        if (!$utilisateur) {
            $pdo->rollBack();
            error_log('Utilisateur du combat introuvable : ' . $uid);
            repondreCombat(500, ['ok' => false, 'erreur' => 'Erreur serveur.']);
        }

        if ($status === 'victoire') {
            $deltaTroph = 20;
            $deltaXp = 50;
            $st = $pdo->prepare('SELECT a.id FROM artefacts a
                                 WHERE a.code = ? AND a.id NOT IN
                                   (SELECT artefact_id FROM inventaire WHERE utilisateur_id = ?)');
            foreach (['SURGE', 'ECHO', 'NOVA'] as $code) {
                $st->execute([$code, $uid]);
                $artefact = $st->fetch();
                if ($artefact) {
                    $pdo->prepare('INSERT INTO inventaire (utilisateur_id, artefact_id) VALUES (?, ?)')
                        ->execute([$uid, $artefact['id']]);
                    $artefactDebloque = (int)$artefact['id'];
                    break;
                }
            }
        } else {
            $deltaTroph = -min(10, (int)$utilisateur['trophees']);
            $deltaXp = 15;
        }

        $nouvelXp = (int)$utilisateur['xp'] + $deltaXp;
        $nouveauxTrophees = (int)$utilisateur['trophees'] + $deltaTroph;
        $nouveauNiveau = 1 + intdiv($nouvelXp, 100);
        $pdo->prepare('UPDATE utilisateurs SET xp = ?, trophees = ?, niveau = ? WHERE id = ?')
            ->execute([$nouvelXp, $nouveauxTrophees, $nouveauNiveau, $uid]);
    }

    $etatJson = json_encode($resultat['state'], JSON_UNESCAPED_UNICODE);
    if ($etatJson === false) {
        $pdo->rollBack();
        error_log('État du combat non sérialisable : ' . (int)$data['combat_id']);
        repondreCombat(500, ['ok' => false, 'erreur' => 'Impossible d’enregistrer le combat.']);
    }
    $pdo->prepare('UPDATE combats
                   SET statut = ?, trophees_gagnes = ?, xp_gagne = ?, artefact_debloque = ?, etat_json = ?
                   WHERE id = ? AND utilisateur_id = ?')
        ->execute([$status, $deltaTroph, $deltaXp, $artefactDebloque, $etatJson, $data['combat_id'], $uid]);

    $pdo->commit();
    repondreCombat(200, [
        'ok' => true,
        'state' => $resultat['state'],
        'events' => $resultat['events'],
        'status' => $status,
        'finished' => $resultat['finished'],
        'artefact_debloque' => $artefactDebloque,
    ]);
} catch (InvalidArgumentException $e) {
    if ($pdo->inTransaction()) $pdo->rollBack();
    repondreCombat(400, ['ok' => false, 'erreur' => $e->getMessage()]);
} catch (LogicException $e) {
    if ($pdo->inTransaction()) $pdo->rollBack();
    repondreCombat(409, ['ok' => false, 'erreur' => $e->getMessage()]);
} catch (PDOException $e) {
    if ($pdo->inTransaction()) $pdo->rollBack();
    error_log('Erreur API combat : ' . $e->getMessage());
    repondreCombat(500, ['ok' => false, 'erreur' => 'Erreur serveur.']);
} catch (RuntimeException $e) {
    if ($pdo->inTransaction()) $pdo->rollBack();
    error_log('Erreur interne API combat : ' . $e->getMessage());
    repondreCombat(500, ['ok' => false, 'erreur' => 'Erreur serveur.']);
}
