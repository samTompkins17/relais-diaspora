<?php

namespace App\Application\Moderation;

final class DetectionResult
{
    /** @param list<string> $rules codes des règles déclenchées */
    public function __construct(
        public readonly array $rules,
        public readonly int $score,
    ) {
    }
}
