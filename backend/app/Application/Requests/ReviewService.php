<?php

namespace App\Application\Requests;

use App\Models\Mission;
use App\Models\Review;
use App\Models\User;
use Illuminate\Pagination\LengthAwarePaginator;
use Illuminate\Support\Facades\DB;

/** Autorise les avis après clôture et fournit les avis ainsi que leur résumé pour un intervenant. */
final class ReviewService
{
    /** Le client note l'intervenant de la mission, une fois la mission clôturée, une seule fois. */
    public function create(User $client, Mission $mission, int $rating, ?string $comment): Review
    {
        return DB::transaction(function () use ($client, $mission, $rating, $comment) {
            $m = Mission::with('offer')->whereKey($mission->id)->lockForUpdate()->firstOrFail();

            if ($m->cloturee_at === null) {
                abort(409, 'Un avis n’est possible qu’une fois la mission clôturée.');
            }

            if (Review::where('mission_id', $m->id)->where('auteur_id', $client->id)->exists()) {
                abort(409, 'Vous avez déjà déposé un avis pour cette mission.');
            }

            $review = Review::create([
                'mission_id' => $m->id,
                'auteur_id' => $client->id,
                'note' => $rating,
                'commentaire' => $comment,
            ]);

            // l'intervenant évalué se déduit de l'offre de la mission (jamais fourni par le client)
            $review->setAttribute('intervenant_id', $m->offer->intervenant_id);

            return $review->load('author');
        });
    }

    /** @return array{0: LengthAwarePaginator, 1: array{average_rating: float|null, review_count: int}} */
    public function listFor(int $intervenantId, int $perPage): array
    {
        $base = fn () => Review::query()
            ->join('missions', 'missions.id', '=', 'reviews.mission_id')
            ->join('offers', 'offers.id', '=', 'missions.offer_id')
            ->where('offers.intervenant_id', $intervenantId);

        $page = $base()
            ->select('reviews.*', 'offers.intervenant_id')
            ->with('author')
            ->orderByDesc('reviews.id')
            ->paginate($perPage);

        // le résumé porte sur tous les avis, quelle que soit la page
        $stats = $base()->selectRaw('COUNT(*) AS review_count, AVG(reviews.note) AS average_rating')->first();
        $count = (int) $stats->review_count;

        return [$page, [
            'average_rating' => $count > 0 ? round((float) $stats->average_rating, 2) : null,
            'review_count' => $count,
        ]];
    }
}
