-- À exécuter UNE FOIS sur une base existante avant de jouer avec le moteur serveur.
ALTER TABLE combats ADD COLUMN etat_json LONGTEXT NULL;
