<?php
require_once __DIR__ . '/includes/auth.php';
if (estConnecte()) { header('Location: ' . BASE . '/index.php'); exit; }

$erreur = '';
$identifiant = '';

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    if (!verifierJetonCsrf($_POST['csrf_token'] ?? null)) {
        $erreur = 'Jeton de sécurité invalide. Rechargez la page et réessayez.';
    } else {
        $identifiant = trim($_POST['identifiant'] ?? '');
        $mdp = $_POST['mot_de_passe'] ?? '';

        $st = $pdo->prepare('SELECT id, pseudo, mot_de_passe FROM utilisateurs WHERE pseudo = ? OR email = ?');
        $st->execute([$identifiant, $identifiant]);
        $u = $st->fetch();

        if ($u && password_verify($mdp, $u['mot_de_passe'])) {
            session_regenerate_id(true);
            renouvelerJetonCsrf();
            $_SESSION['user_id'] = (int)$u['id'];
            $_SESSION['pseudo']  = $u['pseudo'];
            header('Location: ' . BASE . '/index.php');
            exit;
        }
        $erreur = 'Identifiant ou mot de passe incorrect.'; // message volontairement vague
    }
}

$titre = 'Connexion';
$classeBody = 'page-auth';
include __DIR__ . '/includes/header.php';
?>
<section class="card narrow">
  <h1>Connexion</h1>
  <?php if ($erreur): ?><p class="erreur"><?= h($erreur) ?></p><?php endif; ?>
  <form method="post">
    <input type="hidden" name="csrf_token" value="<?= h(jetonCsrf()) ?>">
    <label>Pseudo ou e-mail <input type="text" name="identifiant" value="<?= h($identifiant) ?>" required></label>
    <label>Mot de passe <input type="password" name="mot_de_passe" required></label>
    <button class="btn btn-primary" type="submit">Se connecter</button>
  </form>
  <p>Pas de compte ? <a href="<?= BASE ?>/inscription.php">Inscription</a></p>
</section>
<?php include __DIR__ . '/includes/footer.php'; ?>
