<?php
require_once __DIR__ . '/includes/auth.php';
$titre = 'Histoire';
$classeBody = 'page-histoire';
$pseudo = estConnecte() ? $_SESSION['pseudo'] : 'Opérateur inconnu';
$suite  = estConnecte() ? BASE . '/collection.php' : BASE . '/inscription.php';
$scripts = ['story.js'];
include __DIR__ . '/includes/header.php';
?>
<div id="story" data-next="<?= h($suite) ?>">

  <section id="phase-crawl" class="crawl-wrap">
    <div class="crawl">
      <p class="kicker">TRANSMISSION 001 — SECTEUR MORT</p>
      <h1>SYNTRA</h1>
      <p>Il y a longtemps, avant les cartes, avant les noms, une civilisation a cessé de construire des armes.</p>
      <p>Les <strong>Architectes</strong> n'ont forgé qu'une seule chose : des <strong>Artefacts</strong>. Des éclats d'une conscience unique, la <strong>Matrice</strong>, capable de penser, de frapper, de réparer et de se souvenir.</p>
      <p>Aucun artefact n'est puissant seul. Chacun écoute ses voisins. Placé au bon endroit, un simple Noyau fait chanter tout un système. Placé au mauvais, il se tait.</p>
      <p>Puis les Architectes ont disparu. Il ne reste d'eux qu'une station-forge à la dérive, <strong>SYNTRA</strong>, qui continue de tourner dans le noir.</p>
      <p>Sa gardienne, <strong>ARCHON</strong>, n'a jamais cessé d'obéir à son dernier protocole : éprouver tout visiteur dans l'Arène, jusqu'à ce que l'un d'eux prouve qu'il mérite la Matrice.</p>
      <p>Personne n'a répondu au signal depuis des siècles.</p>
      <p>Cette nuit, un récepteur s'est allumé.</p>
      <p><strong>Opérateur <?= h($pseudo) ?></strong>, vos cinq premiers artefacts dorment dans la soute. Cinq emplacements. Huit éclats connus. Une seule règle :</p>
      <p class="grand">L'ORDRE EST TOUT.</p>
      <p class="muted">Il paraît qu'un neuvième éclat existe, d'une rareté que même ARCHON refuse de nommer…</p>
    </div>
  </section>

  <section id="phase-decouverte" class="hidden">
    <canvas id="stage"></canvas>
    <div id="scan-log" class="scan-log"></div>
    <button id="btn-enter" class="btn btn-primary hidden" type="button">Entrer dans la station ›</button>
  </section>

  <button id="btn-skip" class="btn skip" type="button">Passer ›</button>
</div>
<?php include __DIR__ . '/includes/footer.php'; ?>
