<?php
require_once __DIR__ . '/includes/auth.php';
if (estConnecte()) { header('Location: ' . BASE . '/index.php'); exit; }

$erreurs = [];
$pseudo = '';
$email = '';

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    if (!verifierJetonCsrf($_POST['csrf_token'] ?? null)) {
        $erreurs[] = 'Jeton de sécurité invalide. Rechargez la page et réessayez.';
    } else {
        $pseudo = trim($_POST['pseudo'] ?? '');
        $email  = trim($_POST['email'] ?? '');
        $mdp    = $_POST['mot_de_passe'] ?? '';
        $mdp2   = $_POST['mot_de_passe2'] ?? '';

        if (!preg_match('/^[A-Za-z0-9_]{3,30}$/', $pseudo))
            $erreurs[] = 'Pseudo : 3 à 30 caractères (lettres, chiffres, underscore).';
        if (!filter_var($email, FILTER_VALIDATE_EMAIL) || strlen($email) > 100)
            $erreurs[] = 'Adresse e-mail invalide.';
        if (strlen($mdp) < 8)
            $erreurs[] = 'Le mot de passe doit contenir au moins 8 caractères.';
        if ($mdp !== $mdp2)
            $erreurs[] = 'Les deux mots de passe ne sont pas identiques.';

        if (!$erreurs) {
            $st = $pdo->prepare('SELECT COUNT(*) FROM utilisateurs WHERE pseudo = ? OR email = ?');
            $st->execute([$pseudo, $email]);
            if ($st->fetchColumn() > 0) $erreurs[] = 'Ce pseudo ou cet e-mail est déjà utilisé.';
        }

        if (!$erreurs) {
            try {
                $pdo->beginTransaction();
                $st = $pdo->prepare('INSERT INTO utilisateurs (pseudo, email, mot_de_passe) VALUES (?, ?, ?)');
                $st->execute([$pseudo, $email, password_hash($mdp, PASSWORD_DEFAULT)]);
                $id = (int)$pdo->lastInsertId();

                // 5 artefacts de départ
                $pdo->prepare("INSERT INTO inventaire (utilisateur_id, artefact_id)
                               SELECT ?, id FROM artefacts
                               WHERE code IN ('CORE','PULSE','BARRIER','GLITCH','MEND')")->execute([$id]);
                // configuration vide
                $pdo->prepare('INSERT INTO configurations (utilisateur_id) VALUES (?)')->execute([$id]);
                $pdo->commit();

                session_regenerate_id(true);
                renouvelerJetonCsrf();
                $_SESSION['user_id'] = $id;
                $_SESSION['pseudo']  = $pseudo;
                header('Location: ' . BASE . '/histoire.php');
                exit;
            } catch (PDOException $e) {
                if ($pdo->inTransaction()) $pdo->rollBack();
                $erreurs[] = 'Erreur serveur, réessayez.';
            }
        }
    }
}

$titre = 'Inscription';
$classeBody = 'page-auth';
include __DIR__ . '/includes/header.php';
?>
<section class="card narrow">
  <h1>Devenir Opérateur</h1>
  <?php foreach ($erreurs as $e): ?><p class="erreur"><?= h($e) ?></p><?php endforeach; ?>
  <form method="post" autocomplete="off">
    <input type="hidden" name="csrf_token" value="<?= h(jetonCsrf()) ?>">
    <label>Pseudo <input type="text" name="pseudo" value="<?= h($pseudo) ?>" required maxlength="30"></label>
    <label>E-mail <input type="email" name="email" value="<?= h($email) ?>" required maxlength="100"></label>
    <label>Mot de passe <input type="password" name="mot_de_passe" required minlength="8"></label>
    <label>Confirmer <input type="password" name="mot_de_passe2" required minlength="8"></label>
    <button class="btn btn-primary" type="submit">Créer mon compte</button>
  </form>
  <p>Déjà inscrit ? <a href="<?= BASE ?>/connexion.php">Connexion</a></p>
</section>
<?php include __DIR__ . '/includes/footer.php'; ?>
