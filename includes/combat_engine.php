<?php
final class CombatEngine {
    const MAX_TOURS = 10;
    const HP_MAX = 100;
    const STOCK_MAX = 6;
    const BONUS_PAR_POINT = 0.25;
    const EFFICACITE_BOUCLIER = 1.0;
    const BONUS_CORE = 0.25;
    const NOVA_RECHARGE = 2;
    const RIPOSTE = 0.4;
    const IA_LECTURE = 3;

    private const VALEURS = [
        'CORE' => ['atk' => 0, 'def' => 0, 'combo' => 1],
        'PULSE' => ['atk' => 8, 'def' => 2, 'combo' => 2],
        'BARRIER' => ['atk' => 2, 'def' => 8, 'combo' => 1],
        'GLITCH' => ['atk' => 5, 'def' => 2, 'combo' => 2],
        'ECHO' => ['atk' => 0, 'def' => 0, 'combo' => 0],
        'MEND' => ['atk' => 2, 'def' => 3, 'combo' => 2, 'soin' => 4],
        'SURGE' => ['atk' => 16, 'def' => 1, 'combo' => 3],
        'NOVA' => ['atk' => 24, 'def' => 3, 'combo' => 4],
    ];

    private const RARETE = [
        'CORE' => 'commun', 'PULSE' => 'commun', 'BARRIER' => 'commun',
        'GLITCH' => 'rare', 'ECHO' => 'rare', 'MEND' => 'epique',
        'SURGE' => 'epique', 'NOVA' => 'legendaire',
    ];

    public static function nouvelEtat(array $codesJoueur, int $niveau, string $pseudo): array {
        return [
            'version' => 0,
            'tour' => 1,
            'active' => 'joueur',
            'status' => 'en_cours',
            'resultat' => null,
            'dernieres_actions' => [],
            'joueur' => self::creerCamp($pseudo, $codesJoueur),
            'ia' => self::creerCamp('IA', self::configurationIA($niveau)),
        ];
    }

    public static function etatValide(array $etat): bool {
        if (!isset($etat['version'], $etat['tour'], $etat['active'], $etat['status'])
            || !array_key_exists('resultat', $etat)
            || !isset($etat['dernieres_actions'], $etat['joueur'], $etat['ia'])
            || !is_int($etat['version']) || $etat['version'] < 0
            || !is_int($etat['tour']) || $etat['tour'] < 1 || $etat['tour'] > self::MAX_TOURS
            || $etat['active'] !== 'joueur'
            || !in_array($etat['status'], ['en_cours', 'victoire', 'defaite'], true)
            || !is_array($etat['dernieres_actions'])
            || !self::campValide($etat['joueur'])
            || !self::campValide($etat['ia'])
        ) {
            return false;
        }
        return $etat['status'] === 'en_cours'
            ? $etat['resultat'] === null
            : $etat['resultat'] === $etat['status'];
    }

    public static function action(array &$etat, string $action, ?callable $random = null): array {
        if (!in_array($action, ['atk', 'def', 'combo'], true)) {
            throw new InvalidArgumentException('Action de combat invalide.');
        }
        if (($etat['status'] ?? null) !== 'en_cours' || ($etat['active'] ?? null) !== 'joueur') {
            throw new LogicException('Le combat n’attend pas une action du joueur.');
        }

        $random = $random ?? static function (): float {
            return mt_rand() / (mt_getrandmax() + 1);
        };
        $events = [];
        $joueur =& $etat['joueur'];
        $ia =& $etat['ia'];

        $events[] = self::evenement('joueur', $joueur, $ia, $action, $random);
        if (self::termine($etat)) {
            return self::terminerTour($etat, $events);
        }

        self::finDeTour($joueur);
        $iaBouclierDissipe = self::debutTour($ia);
        $actionIA = self::choixIA($ia, $joueur, $random);
        $events[] = self::evenement('ia', $ia, $joueur, $actionIA, $random, $iaBouclierDissipe);
        if (self::termine($etat)) {
            return self::terminerTour($etat, $events);
        }

        self::finDeTour($ia);
        $etat['tour']++;
        if ($etat['tour'] > self::MAX_TOURS) {
            $etat['tour'] = self::MAX_TOURS;
            $etat['status'] = $joueur['hp'] > $ia['hp'] ? 'victoire' : 'defaite';
            $etat['resultat'] = $etat['status'];
            return self::terminerTour($etat, $events);
        }

        if (self::debutTour($joueur)) {
            $events[] = ['actor' => 'system', 'message' => 'Votre bouclier se dissipe'];
        }
        return self::terminerTour($etat, $events);
    }

    public static function abandonner(array &$etat): array {
        if (($etat['status'] ?? null) !== 'en_cours') {
            throw new LogicException('Le combat est déjà terminé.');
        }
        $etat['status'] = 'defaite';
        $etat['resultat'] = 'defaite';
        $etat['version']++;
        $events = [['actor' => 'system', 'message' => 'Abandon du combat']];
        $etat['dernieres_actions'] = $events;
        return ['finished' => true, 'events' => $events, 'state' => $etat];
    }

    public static function configurationIA(int $niveau): array {
        if ($niveau >= 6) return ['SURGE', 'CORE', 'NOVA', 'ECHO', 'BARRIER'];
        if ($niveau >= 4) return ['ECHO', 'PULSE', 'CORE', 'SURGE', 'BARRIER'];
        if ($niveau >= 2) return ['PULSE', 'CORE', 'SURGE', 'BARRIER', 'MEND'];
        return ['PULSE', 'CORE', 'BARRIER', 'GLITCH', 'MEND'];
    }

    public static function calcul(array $camp, string $type): array {
        $chaine = self::chaine($camp, $type);
        $somme = array_sum(array_column($chaine, 'v'));
        $bonus = 1 + $camp['stock'] * self::BONUS_PAR_POINT;

        if ($type === 'atk') {
            $nova = array_sum(array_map(
                static function ($p) { return $p['sourceCode'] === 'NOVA' ? $p['v'] : 0; },
                $chaine
            ));
            return ['ch' => $chaine, 'normal' => ($somme - $nova) * $bonus, 'nova' => $nova * $bonus];
        }
        if ($type === 'def') {
            $soin = 0;
            foreach ($chaine as $p) {
                if ($p['sourceCode'] === 'MEND') $soin += self::VALEURS['MEND']['soin'] * self::mult($camp, $p['i']);
            }
            return [
                'ch' => $chaine,
                'shield' => $somme * $bonus * self::EFFICACITE_BOUCLIER,
                'soin' => $soin,
            ];
        }

        $varietes = [];
        foreach ($chaine as $p) $varietes[self::RARETE[$p['code']]] = true;
        $variete = count($varietes);
        $gain = count($chaine) ? (int)floor(($somme + $variete) / 2) : 0;
        if ($chaine) $gain = max(1, min(self::STOCK_MAX, $gain));
        return ['ch' => $chaine, 'gain' => $gain, 'variete' => $variete, 'somme' => $somme];
    }

    private static function creerCamp(string $nom, array $codes): array {
        if (count($codes) !== 5) throw new InvalidArgumentException('Une configuration doit contenir cinq emplacements.');
        $slots = [];
        foreach ($codes as $code) {
            if ($code !== null && !isset(self::VALEURS[$code])) {
                throw new InvalidArgumentException('Code d’artefact invalide.');
            }
            $slots[] = $code === null ? null : ['code' => $code, 'off' => false, 'cd' => 0];
        }
        return ['nom' => $nom, 'hp' => self::HP_MAX, 'stock' => 0, 'bouclier' => 0, 'slots' => $slots];
    }

    private static function campValide($camp): bool {
        if (!is_array($camp)
            || !isset($camp['nom'], $camp['hp'], $camp['stock'], $camp['bouclier'], $camp['slots'])
            || !is_string($camp['nom'])
            || !is_int($camp['hp']) || $camp['hp'] < 0 || $camp['hp'] > self::HP_MAX
            || !is_int($camp['stock']) || $camp['stock'] < 0 || $camp['stock'] > self::STOCK_MAX
            || !is_int($camp['bouclier']) || $camp['bouclier'] < 0
            || !is_array($camp['slots']) || count($camp['slots']) !== 5
        ) {
            return false;
        }
        foreach ($camp['slots'] as $slot) {
            if ($slot === null) continue;
            if (!is_array($slot)
                || !isset($slot['code'], $slot['off'], $slot['cd'])
                || !isset(self::VALEURS[$slot['code']])
                || !is_bool($slot['off'])
                || !is_int($slot['cd']) || $slot['cd'] < 0
            ) {
                return false;
            }
        }
        return !isset($camp['derniere']) || $camp['derniere'] === null
            || in_array($camp['derniere'], ['atk', 'def', 'combo'], true);
    }

    private static function sourceEcho(array $camp, int $index): int {
        $gauche = $camp['slots'][$index - 1] ?? null;
        $droite = $camp['slots'][$index + 1] ?? null;
        if ($gauche && !$gauche['off'] && $gauche['code'] !== 'ECHO') return $index - 1;
        if ($droite && !$droite['off'] && $droite['code'] !== 'ECHO') return $index + 1;
        return -1;
    }

    private static function base(array $camp, int $index, string $type): float {
        $slot = $camp['slots'][$index] ?? null;
        if (!$slot) return 0;
        if ($slot['code'] === 'ECHO') {
            $source = self::sourceEcho($camp, $index);
            if ($source < 0) return 0;
            $copie = $camp['slots'][$source];
            if ($copie['code'] === 'NOVA' && $type === 'atk' && $copie['cd'] > 0) return 0;
            return self::VALEURS[$copie['code']][$type];
        }
        if ($slot['code'] === 'NOVA' && $type === 'atk' && $slot['cd'] > 0) return 0;
        return self::VALEURS[$slot['code']][$type];
    }

    private static function mult(array $camp, int $index): float {
        $mult = 1.0;
        foreach ([$index - 1, $index + 1] as $neighbor) {
            $slot = $camp['slots'][$neighbor] ?? null;
            if ($slot && $slot['code'] === 'CORE' && !$slot['off']) $mult += self::BONUS_CORE;
        }
        return $mult;
    }

    private static function chaine(array $camp, string $type): array {
        $chaine = [];
        foreach ($camp['slots'] as $index => $slot) {
            if (!$slot || $slot['off']) continue;
            $sourceIndex = $slot['code'] === 'ECHO' ? self::sourceEcho($camp, $index) : $index;
            $sourceCode = $sourceIndex >= 0 ? $camp['slots'][$sourceIndex]['code'] : $slot['code'];
            $chaine[] = [
                'i' => $index,
                'code' => $slot['code'],
                'sourceCode' => $sourceCode,
                'sourceIndex' => $sourceIndex,
                'v' => self::base($camp, $index, $type) * self::mult($camp, $index),
            ];
        }
        return $chaine;
    }

    private static function appliquer(array &$camp, array &$adv, string $type, callable $random): array {
        $camp['derniere'] = $type;
        $calcul = self::calcul($camp, $type);
        $out = ['type' => $type, 'ch' => $calcul['ch']];

        if ($type === 'atk') {
            $absorbe = min($adv['bouclier'], $calcul['normal']);
            $adv['bouclier'] -= $absorbe;
            $out['degats'] = max(0, (int)round($calcul['normal'] - $absorbe + $calcul['nova']));
            $out['absorbe'] = (int)round($absorbe);
            $out['brut'] = (int)round($calcul['normal'] + $calcul['nova']);
            $adv['hp'] = max(0, $adv['hp'] - $out['degats']);
            $out['riposte'] = (int)round($absorbe * self::RIPOSTE);
            if ($out['riposte'] > 0) $camp['hp'] = max(0, $camp['hp'] - $out['riposte']);

            foreach ($calcul['ch'] as $p) {
                if ($p['sourceCode'] === 'NOVA' && $p['v'] > 0) {
                    $camp['slots'][$p['sourceIndex']]['cd'] = self::NOVA_RECHARGE + 1;
                }
            }
            $desactives = [];
            foreach ($calcul['ch'] as $p) {
                if ($p['sourceCode'] !== 'GLITCH') continue;
                $cibles = [];
                foreach ($adv['slots'] as $index => $slot) {
                    if ($slot && !$slot['off']) $cibles[] = $index;
                }
                if (!$cibles) continue;
                $choix = min(count($cibles) - 1, max(0, (int)floor($random() * count($cibles))));
                $index = $cibles[$choix];
                $adv['slots'][$index]['off'] = true;
                $desactives[] = $adv['slots'][$index]['code'];
            }
            if ($desactives) $out['glitch'] = implode(', ', $desactives);
            $camp['stock'] = 0;
        } elseif ($type === 'def') {
            $camp['bouclier'] = (int)round($calcul['shield']);
            $out['bouclier'] = $camp['bouclier'];
            if ($calcul['soin'] > 0) {
                $avant = $camp['hp'];
                $camp['hp'] = min(self::HP_MAX, $camp['hp'] + (int)round($calcul['soin']));
                $out['soin'] = $camp['hp'] - $avant;
            }
            $camp['stock'] = 0;
        } else {
            $avant = $camp['stock'];
            $camp['stock'] = min(self::STOCK_MAX, $camp['stock'] + $calcul['gain']);
            $out['gain'] = $camp['stock'] - $avant;
        }
        return $out;
    }

    private static function evenement(
        string $actor,
        array &$camp,
        array &$adv,
        string $action,
        callable $random,
        bool $bouclierDissipe = false
    ): array {
        return [
            'actor' => $actor,
            'action' => $action,
            'outcome' => self::appliquer($camp, $adv, $action, $random),
            'bouclierDissipe' => $bouclierDissipe,
        ];
    }

    private static function debutTour(array &$camp): bool {
        $actif = $camp['bouclier'] > 0;
        $camp['bouclier'] = 0;
        return $actif;
    }

    private static function finDeTour(array &$camp): void {
        foreach ($camp['slots'] as &$slot) {
            if (!$slot) continue;
            $slot['off'] = false;
            if ($slot['cd'] > 0) $slot['cd']--;
        }
        unset($slot);
    }

    private static function choixIA(array $ia, array $adv, callable $random): string {
        $poids = ['atk' => 3.0, 'def' => 2.0, 'combo' => 2.0];
        if ($ia['stock'] >= 3) { $poids['atk'] += 4; $poids['combo'] = 0.3; }
        if ($ia['stock'] >= self::STOCK_MAX) $poids['combo'] = 0;
        if ($ia['hp'] < 35) $poids['def'] += 3;
        if ($adv['stock'] >= 4) $poids['def'] += 2;
        if ($adv['bouclier'] >= 8 && $ia['stock'] < 2) { $poids['combo'] += 2; $poids['atk'] -= 1.5; }
        $contre = ['atk' => 'def', 'def' => 'combo', 'combo' => 'atk'];
        if (!empty($adv['derniere'])) $poids[$contre[$adv['derniere']]] += self::IA_LECTURE;
        $total = array_sum($poids);
        $tirage = $random() * $total;
        foreach ($poids as $action => $poidsAction) {
            $tirage -= $poidsAction;
            if ($tirage < 0) return $action;
        }
        return 'combo';
    }

    private static function termine(array &$etat): bool {
        if ($etat['joueur']['hp'] > 0 && $etat['ia']['hp'] > 0) return false;
        $etat['status'] = $etat['joueur']['hp'] > $etat['ia']['hp'] ? 'victoire' : 'defaite';
        $etat['resultat'] = $etat['status'];
        return true;
    }

    private static function terminerTour(array &$etat, array $events): array {
        $etat['version']++;
        $etat['dernieres_actions'] = $events;
        return [
            'finished' => $etat['status'] !== 'en_cours',
            'events' => $events,
            'state' => $etat,
        ];
    }
}
