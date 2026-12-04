</main>
<footer class="footer">SYNTRA – MVP</footer>
<?php foreach (($scripts ?? []) as $s): ?>
<script src="<?= BASE ?>/assets/js/<?= h($s) ?>"></script>
<?php endforeach; ?>
</body>
</html>
