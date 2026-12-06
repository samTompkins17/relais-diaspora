<?php

use App\Domain\Payments\PaymentStatus;

it('n’autorise que les transitions prévues, toutes les autres sont refusées', function () {
    $allowed = [
        'initie' => ['attente_fonds'],
        'attente_fonds' => ['sequestre', 'echec'],
        'sequestre' => ['versement_envoye', 'litige'],
        'versement_envoye' => ['attente_confirmation'],
        'attente_confirmation' => ['cloture', 'litige'],
        'litige' => ['versement_envoye', 'rembourse'],
        'echec' => [],
        'cloture' => [],
        'rembourse' => [],
    ];

    foreach (PaymentStatus::cases() as $from) {
        foreach (PaymentStatus::cases() as $to) {
            expect($from->canTransitionTo($to))
                ->toBe(in_array($to->value, $allowed[$from->value], true), "{$from->value} -> {$to->value}");
        }
    }
});
