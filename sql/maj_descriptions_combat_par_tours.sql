-- À exécuter UNE FOIS dans phpMyAdmin (base sassgrid) : met à jour les descriptions pour le combat par tours
UPDATE artefacts SET description='Renforce de 25 % ses voisins (gauche et droite). Combo +1.' WHERE code='CORE';
UPDATE artefacts SET description='Polyvalent : Attaque 8 · Défense 2 · Combo 2.' WHERE code='PULSE';
UPDATE artefacts SET description='Spécialiste de la défense : Défense 8 · Attaque 2.' WHERE code='BARRIER';
UPDATE artefacts SET description='Attaque 5. En attaque, désactive un artefact adverse à son prochain tour.' WHERE code='GLITCH';
UPDATE artefacts SET description='Copie les valeurs de l''artefact à sa gauche (sinon à sa droite).' WHERE code='ECHO';
UPDATE artefacts SET description='Défense 3. Quand tu défends, il te soigne de 4.' WHERE code='MEND';
UPDATE artefacts SET description='Gros attaquant : Attaque 16 · Combo 3.' WHERE code='SURGE';
UPDATE artefacts SET description='Attaque 24, ignore les boucliers. Recharge de 2 tours après un tir.' WHERE code='NOVA';
