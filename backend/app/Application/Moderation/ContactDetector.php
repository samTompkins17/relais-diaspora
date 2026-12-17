<?php

namespace App\Application\Moderation;

/** Repère les coordonnées et tentatives de contournement dans les textes, y compris les numéros fragmentés. */
final class ContactDetector
{
    /** Préfixes togolais : mobiles 90-93, 96-99, 70-73, 79 et fixes 22. */
    private const PFX = '(?:9[0-3]|9[6-9]|7[0-3]|79|22)';
    private const SEP = '[\s.\-_/]';
    private const NUMWORDS = '(?:zero|un|deux|trois|quatre|cinq|six|sept|huit|neuf|one|two|three|four|five|seven|eight|nine)';

    private const ACCENTS = [
        'à' => 'a', 'â' => 'a', 'ä' => 'a', 'á' => 'a', 'ã' => 'a', 'å' => 'a', 'ç' => 'c',
        'é' => 'e', 'è' => 'e', 'ê' => 'e', 'ë' => 'e', 'í' => 'i', 'ì' => 'i', 'î' => 'i', 'ï' => 'i',
        'ñ' => 'n', 'ó' => 'o', 'ò' => 'o', 'ô' => 'o', 'ö' => 'o', 'õ' => 'o',
        'ú' => 'u', 'ù' => 'u', 'û' => 'u', 'ü' => 'u', 'ý' => 'y', 'ÿ' => 'y', 'œ' => 'oe', 'æ' => 'ae',
    ];

    // Les dates (avec année sur 4 chiffres) sont neutralisées avant l'analyse des numéros.
    private const DATE = '~(?<!\d)(?:0?[1-9]|[12]\d|3[01])[/\-. ](?:0?[1-9]|1[0-2])[/\-. ](?:19|20)\d{2}(?!\d)~u';

    private const PHONE_TOGO = '~(?<!\d)(?:(?:\+|00)?228' . self::SEP . '?)?' . self::PFX . '(?:' . self::SEP . '?\d\d){3}(?!\d)~u';
    private const PHONE_INTL = '~(?<!\d)(?:\+|00)\d{2,3}(?:' . self::SEP . '?\d){7,12}(?!\d)~u';
    private const PHONE_FR = '~(?<!\d)0[1-9](?:' . self::SEP . '?\d\d){4}(?!\d)~u';
    private const REGION = '~(?<!\d)(?:\d' . self::SEP . '?){8,13}(?!\d)~u';
    private const ANCHORED = '~^(?:(?:00228|228))?' . self::PFX . '\d{6}$|^0[1-9]\d{8}$~';
    private const THOUSANDS = '~^\d{1,3}(?: \d{3})+\s*$~';          // 90 000 000 : un prix, pas un numéro
    private const LEET_REGION = '~(?<![a-z0-9])(?:[0-9oli]' . self::SEP . '?){8,}(?![a-z0-9])~u';

    /** code => [poids, expression] */
    private const RULES = [
        'numero_epele' => [90, '~(?:\b' . self::NUMWORDS . '\b[\s,.\-;:]*){6,}~u'],
        'email' => [100, '~[a-z0-9._%+\-]{2,}\s?(?:@|\(at\)|\[at\]|\barobase\b|\barobaz\b)\s?[a-z0-9\-]{2,}~u'],
        'fournisseur_mail' => [60, '~\b(?:gmail|yahoo|hotmail|outlook|icloud|protonmail)\b~u'],
        'lien' => [90, '~(?:https?://|\bwww\.)\S+~u'],
        'domaine_epele' => [70, '~\b(?:dot|point) (?:com|net|org|fr|tg)\b~u'],
        'domaine' => [80, '~\b[a-z0-9\-]{2,}\.(?:com|net|org|fr|tg|io|me|co|info|biz)\b~u'],
        'identifiant' => [70, '~(?<![a-z0-9])@[a-z0-9._]{3,}~u'],
        'reseau_social' => [60, '~\b(?:whats ?app|wh?a?t?s ?ap+|wassap|ouatsap|wtsp|telegram|facebook|fb|insta|instagram|snap|snapchat|tiktok|messenger|viber|linkedin|twitter|skype)\b~u'],
        'contact_perso' => [60, '~\b(?:ton|ta|votre|vos|your|mon|ma|my)\s+(?:numero|num|contact|telephone|tel|whatsapp|mail|email|number|phone|portable)\b(?!\s*(?:de\s+)?(?:commande|suivi|colis|facture|reference|ref)\b)~u'],
        'contact_responsable' => [80, '~\b(?:numero|num|contact|telephone|tel|mail|email|number|phone|coordonnees)\s+(?:du |de la |de l |de ton |de votre |d un |of the |of your )?\s*(?:responsable|manager|administrateur|admin|moderateur)\b|\b(?:manager|admin|administrateur|responsable)(?: s)?\s+(?:contact|number|phone|email|mail|numero|num)\b~u'],
        'contournement' => [70, '~\bhors (?:de )?(?:l |la )?(?:appli|application|plateforme|app)\b|\ben dehors (?:de )?(?:l |la )?(?:appli|application|plateforme|app)\b|\bsans (?:passer par )?(?:l |la )?(?:appli|application|plateforme|app)\b|\b(?:on|nous)(?: se)? (?:continue|continuons|parle|parlons|discute|discutons|ecrit|ecrivons|contacte|contactons) (?:ailleurs|en prive|en direct|dehors|hors)\b|\ben prive (?:sur|par)\b|\bpaiement hors\b|\boutside (?:the )?(?:app|platform)\b|\boff (?:the )?(?:app|platform)\b|\blet s talk (?:elsewhere|privately)\b~u'],
    ];

    public function analyze(string $text): DetectionResult
    {
        $n = $this->normalize($text);
        $hits = [];

        if ($this->phoneHit($n)) {
            $hits['numero'] = 100;
        } else {
            foreach ($this->leetVariants($n) as $variant) {
                if ($this->phoneHit($variant)) {
                    $hits['numero_deguise'] = 100;
                    break;
                }
            }
        }

        foreach (self::RULES as $code => [$weight, $regex]) {
            if (preg_match($regex, $n) === 1) {
                $hits[$code] = $weight;
            }
        }

        return new DetectionResult(array_keys($hits), min(100, array_sum($hits)));
    }

    /** Minuscules, sans accents ni apostrophes, dates neutralisées. */
    public function normalize(string $text): string
    {
        $t = strtr(mb_strtolower($text), self::ACCENTS);
        $t = preg_replace("/[’‘`']/u", ' ', $t);
        $t = preg_replace('/[\x{00a0}\x{200b}\x{200c}\x{200d}\x{feff}]/u', ' ', $t);

        return preg_replace(self::DATE, ' date ', $t);
    }

    /** Chiffres du message normalisé (sert à repérer un numéro coupé en plusieurs messages). */
    public function digitsOf(string $text): string
    {
        return preg_replace('/\D+/', '', $this->normalize($text));
    }

    /** Le message courant complète-t-il un numéro commencé dans les messages précédents ? */
    public function completesSplitNumber(string $previousDigits, string $currentDigits): bool
    {
        if ($previousDigits === '' || $currentDigits === '') {
            return false;
        }

        $joined = $previousDigits . $currentDigits;
        if (preg_match('~(?:228)?' . self::PFX . '\d{6}$~', $joined, $m, PREG_OFFSET_CAPTURE) !== 1) {
            return false;
        }

        return $m[0][1] < strlen($previousDigits);
    }

    private function phoneHit(string $s): bool
    {
        foreach ([self::PHONE_TOGO, self::PHONE_INTL, self::PHONE_FR] as $regex) {
            if (preg_match($regex, $s) === 1) {
                return true;
            }
        }

        if (preg_match_all(self::REGION, $s, $m) > 0) {
            foreach ($m[0] as $region) {
                if (preg_match(self::THOUSANDS, $region) === 1) {
                    continue;
                }
                if (preg_match(self::ANCHORED, preg_replace('/\D+/', '', $region)) === 1) {
                    return true;
                }
            }
        }

        return false;
    }

    /** « 9O.l2.34.56 » devient « 90.12.34.56 » : o, l et i lus comme chiffres dans une suite numérique. */
    private function leetVariants(string $s): array
    {
        $out = [];

        if (preg_match_all(self::LEET_REGION, $s, $m) > 0) {
            foreach ($m[0] as $region) {
                if (preg_match_all('/\d/', $region) < 3) {
                    continue;
                }
                $out[] = strtr($region, 'oli', '011');
            }
        }

        return $out;
    }
}
