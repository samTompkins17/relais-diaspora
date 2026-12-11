<?php

namespace Database\Factories;

use App\Domain\Identity\UserRole;
use App\Domain\Identity\UserStatus;
use App\Models\User;
use Illuminate\Database\Eloquent\Factories\Factory;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;

/** @extends Factory<User> */
class UserFactory extends Factory
{
    /**
     * The current password being used by the factory.
     */
    protected static ?string $password;

    /**
     * Define the model's default state.
     *
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        return [
            'role' => UserRole::Client,
            'pseudonyme' => fake()->unique()->userName(),
            'email' => fake()->unique()->safeEmail(),
            'telephone' => fake()->unique()->numerify('9#######'),
            'mot_de_passe_hash' => 'motdepasse1',   // haché par le cast
            'statut' => UserStatus::Actif,
            'consentement_at' => now(),
        ];
    }

    public function intervenant(): static
    {
        return $this->state(['role' => UserRole::Intervenant, 'statut' => UserStatus::EnAttente]);
    }

    public function responsable(): static
    {
        return $this->state(['role' => UserRole::Responsable]);
    }
}
