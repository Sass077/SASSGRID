-- SYNTRA — script complet (local, XAMPP / phpMyAdmin)
CREATE DATABASE IF NOT EXISTS sassgrid CHARACTER SET utf8mb4;
USE sassgrid;

CREATE TABLE IF NOT EXISTS utilisateurs (
  id INT AUTO_INCREMENT PRIMARY KEY,
  pseudo VARCHAR(30) NOT NULL UNIQUE,
  email VARCHAR(100) NOT NULL UNIQUE,
  mot_de_passe VARCHAR(255) NOT NULL,
  xp INT NOT NULL DEFAULT 0,
  niveau INT NOT NULL DEFAULT 1,
  trophees INT NOT NULL DEFAULT 0,
  cree_le TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS artefacts (
  id INT AUTO_INCREMENT PRIMARY KEY,
  code VARCHAR(20) NOT NULL UNIQUE,
  nom VARCHAR(30) NOT NULL,
  rarete ENUM('commun','rare','epique','legendaire','mythique') NOT NULL,
  puissance INT NOT NULL DEFAULT 0,
  rythme INT NOT NULL DEFAULT 0,
  description VARCHAR(255) NOT NULL
);

CREATE TABLE IF NOT EXISTS inventaire (
  utilisateur_id INT NOT NULL,
  artefact_id INT NOT NULL,
  PRIMARY KEY (utilisateur_id, artefact_id),
  FOREIGN KEY (utilisateur_id) REFERENCES utilisateurs(id),
  FOREIGN KEY (artefact_id) REFERENCES artefacts(id)
);

CREATE TABLE IF NOT EXISTS configurations (
  utilisateur_id INT PRIMARY KEY,
  slot1 INT NULL, slot2 INT NULL, slot3 INT NULL,
  slot4 INT NULL, slot5 INT NULL,
  FOREIGN KEY (utilisateur_id) REFERENCES utilisateurs(id)
);

CREATE TABLE IF NOT EXISTS combats (
  id INT AUTO_INCREMENT PRIMARY KEY,
  utilisateur_id INT NOT NULL,
  statut ENUM('en_cours','victoire','defaite') NOT NULL DEFAULT 'en_cours',
  trophees_gagnes INT NOT NULL DEFAULT 0,
  xp_gagne INT NOT NULL DEFAULT 0,
  artefact_debloque INT NULL,
  etat_json LONGTEXT NULL,
  cree_le TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (utilisateur_id) REFERENCES utilisateurs(id)
);

INSERT IGNORE INTO artefacts (code,nom,rarete,puissance,rythme,description) VALUES
('CORE','CORE','commun',25,0,'Renforce de 25 % ses voisins (gauche et droite). Combo +1.'),
('PULSE','PULSE','commun',6,3,'Polyvalent : Attaque 8 · Défense 2 · Combo 2.'),
('BARRIER','BARRIER','commun',15,0,'Spécialiste de la défense : Défense 8 · Attaque 2.'),
('GLITCH','GLITCH','rare',3,5,'Attaque 5. En attaque, désactive un artefact adverse à son prochain tour.'),
('ECHO','ECHO','rare',0,4,'Copie les valeurs de l''artefact à sa gauche (sinon à sa droite).'),
('MEND','MEND','epique',4,4,'Défense 3. Quand tu défends, il te soigne de 4.'),
('SURGE','SURGE','epique',15,6,'Gros attaquant : Attaque 16 · Combo 3.'),
('NOVA','NOVA','legendaire',30,10,'Attaque 24, ignore les boucliers. Recharge de 2 tours après un tir.');
