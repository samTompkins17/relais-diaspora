<?php

namespace App\Application\Payments;

/** Génère un PDF d'une page (texte seul) sans dépendance externe. */
final class ReceiptPdf
{
    /** @param list<string> $lines */
    public function render(string $title, array $lines): string
    {
        // PDF 1.4, police Helvetica en WinAnsi : on convertit l'UTF-8 pour garder les accents
        $escape = fn (string $text): string => str_replace(
            ['\\', '(', ')'],
            ['\\\\', '\\(', '\\)'],
            mb_convert_encoding($text, 'Windows-1252', 'UTF-8'),
        );

        $content = "BT\n/F1 16 Tf\n50 790 Td\n(".$escape($title).") Tj\n/F1 11 Tf\n";
        foreach ($lines as $line) {
            $content .= "0 -18 Td\n(".$escape($line).") Tj\n";
        }
        $content .= 'ET';

        $objects = [
            '<< /Type /Catalog /Pages 2 0 R >>',
            '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
            '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>',
            '<< /Length '.strlen($content)." >>\nstream\n{$content}\nendstream",
            '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>',
        ];

        $pdf = "%PDF-1.4\n";
        $offsets = [];
        foreach ($objects as $i => $body) {
            $offsets[] = strlen($pdf);
            $pdf .= ($i + 1)." 0 obj\n{$body}\nendobj\n";
        }

        $xref = strlen($pdf);
        $pdf .= "xref\n0 ".(count($objects) + 1)."\n0000000000 65535 f \n";
        foreach ($offsets as $offset) {
            $pdf .= sprintf("%010d 00000 n \n", $offset);
        }
        $pdf .= 'trailer\n<< /Size '.(count($objects) + 1)." /Root 1 0 R >>\nstartxref\n{$xref}\n%%EOF";

        return $pdf;
    }
}
