<?php

namespace App\Application\Moderation;

/** Résultat immuable de l’analyse de modération : règles déclenchées et score agrégé. */
final class DetectionResult
{
    /** @param list<string> $rules codes des règles déclenchées */
    public function __construct(
        public readonly array $rules,
        public readonly int $score,
    ) {
    }
}
