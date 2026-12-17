<?php

return [
    // OTP fixe uniquement pour une démonstration locale; vide ailleurs.
    'demo_otp_code' => env('PAYMENT_DEMO_OTP_CODE') ?: null,
    'otp_resend_cooldown' => 30,
];
