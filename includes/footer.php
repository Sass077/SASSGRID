</main>
<footer class="footer">SYNTRA · station-forge · MVP</footer>
<script src="https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js"></script>
<script src="<?= BASE ?>/assets/js/artefacts3d.js?v=<?= filemtime(__DIR__ . '/../assets/js/artefacts3d.js') ?>"></script>
<script src="<?= BASE ?>/assets/js/space.js?v=<?= filemtime(__DIR__ . '/../assets/js/space.js') ?>"></script>
<script src="<?= BASE ?>/assets/js/ui.js?v=<?= filemtime(__DIR__ . '/../assets/js/ui.js') ?>"></script>
<?php foreach (($scripts ?? []) as $s): $scriptPath = __DIR__ . '/../assets/js/' . $s; ?>
<script src="<?= BASE ?>/assets/js/<?= h($s) ?>?v=<?= filemtime($scriptPath) ?>"></script>
<?php endforeach; ?>
</body>
</html>
