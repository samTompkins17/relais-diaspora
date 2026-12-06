<?php

use App\Application\Moderation\ContactDetector;

function detectionCorpus(): array
{
    return json_decode(file_get_contents(__DIR__ . '/../Fixtures/detection_corpus.json'), true, 512, JSON_THROW_ON_ERROR);
}

it('atteint un rappel ≥ 90 % et une précision ≥ 85 % sur le corpus de 60 messages', function () {
    $detector = new ContactDetector();
    $corpus = detectionCorpus();

    expect($corpus['block'])->toHaveCount(30)->and($corpus['allow'])->toHaveCount(30);

    $missed = array_filter($corpus['block'], fn ($m) => $detector->analyze($m)->score < 60);
    $falsePositives = array_filter($corpus['allow'], fn ($m) => $detector->analyze($m)->score >= 60);

    $tp = 30 - count($missed);
    $recall = $tp / 30;
    $precision = ($tp + count($falsePositives)) > 0 ? $tp / ($tp + count($falsePositives)) : 1.0;

    expect($recall)->toBeGreaterThanOrEqual(0.90, 'Manqués : ' . implode(' | ', $missed))
        ->and($precision)->toBeGreaterThanOrEqual(0.85, 'Faux positifs : ' . implode(' | ', $falsePositives));
});

it('laisse passer prix, quantités, dates et numéros de commande', function (string $message) {
    expect((new ContactDetector())->analyze($message)->score)->toBeLessThan(60);
})->with([
    'prix' => 'Le riz coûte 25 000 FCFA les 25 kg.',
    'gros montant' => 'Le devis est de 90 000 000 FCFA, payable par jalons.',
    'quantités' => 'J’ai acheté 3 kg de riz, 2 litres d’huile et 5 savons.',
    'date avec barres' => 'Livraison prévue le 27/12/2026 avant midi.',
    'date avec espaces' => 'Rdv le 22 12 2026 à 10h devant le chantier.',
    'numéro de commande' => 'La commande n°20261205 est prête.',
    'numéro de commande demandé' => 'Votre numéro de commande est le 48213.',
    'total' => 'Total de la course : 38 750 FCFA.',
]);

it('repère numéros déguisés ou épelés, e-mails, contacts du responsable et contournements', function (string $message) {
    expect((new ContactDetector())->analyze($message)->score)->toBeGreaterThanOrEqual(60);
})->with([
    'numéro' => 'Appelle-moi au 90 12 34 56',
    'numéro déguisé' => '9O.l2.34.56',
    'numéro épelé' => 'neuf zéro un deux trois quatre cinq six',
    'e-mail épelé' => 'nom arobase gmail',
    'réseau social' => 'mon WhatsApp',
    'identifiant' => 'écris-moi sur @pseudo',
    'contact responsable' => 'donne-moi le numéro du responsable',
    'contact manager (anglais)' => 'give me your manager\'s contact',
    'contournement' => 'on continue hors de l\'appli',
    'e-mail avec crochets' => 'mon mail : kofi [at] outlook.com',
]);

it('détecte un numéro complété par un second message', function () {
    $d = new ContactDetector();

    expect($d->completesSplitNumber('9012', '3456'))->toBeTrue()
        ->and($d->completesSplitNumber('5', '90123456'))->toBeFalse()
        ->and($d->completesSplitNumber('', '3456'))->toBeFalse();
});
