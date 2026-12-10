<?php

declare(strict_types=1);

namespace ArabicKit;

/**
 * One entry point with the same function names as the JavaScript package.
 * Options are arrays with the same keys as the JavaScript option objects.
 */
final class Arabic
{
    /** @param array<string, mixed> $options */
    public static function normalize(string $text, array $options = []): string
    {
        return Text::normalize($text, $options);
    }

    public static function removeDiacritics(string $text): string
    {
        return Text::removeDiacritics($text);
    }

    public static function removeTatweel(string $text): string
    {
        return Text::removeTatweel($text);
    }

    public static function toLatinDigits(string $text): string
    {
        return Text::toLatinDigits($text);
    }

    public static function toArabicDigits(string $text): string
    {
        return Text::toArabicDigits($text);
    }

    public static function searchKey(string $text): string
    {
        return Text::searchKey($text);
    }

    public static function compare(string $a, string $b): int
    {
        return Text::compare($a, $b);
    }

    /** @param array<string, mixed> $options */
    public static function numberToWords(int|float|string $n, array $options = []): string
    {
        return Words::numberToWords($n, $options);
    }

    /**
     * @param string|array<string, mixed> $currency
     * @param array<string, mixed> $options
     */
    public static function amountToWords(int|float|string $amount, string|array $currency, array $options = []): string
    {
        return Words::amountToWords($amount, $currency, $options);
    }

    /**
     * @param array<string, mixed> $options
     * @return array{year: int, month: int, day: int, monthName: string}
     */
    public static function toHijri(string|int|\DateTimeInterface $date, array $options = []): array
    {
        return Hijri::toHijri($date, $options);
    }

    /** @param array<string, mixed> $options */
    public static function formatHijri(string|int|\DateTimeInterface $date, array $options = []): string
    {
        return Hijri::formatHijri($date, $options);
    }

    /**
     * @param array<string, mixed> $options
     * @return array{country: string, nationalNumber: string, e164: string}|null
     */
    public static function parseMobile(string $input, array $options = []): ?array
    {
        return Phone::parseMobile($input, $options);
    }

    public static function isValidMobile(string $input, ?string $country = null): bool
    {
        return Phone::isValidMobile($input, $country);
    }

    /** @param array<string, mixed> $options */
    public static function formatMobile(string $input, array $options = []): ?string
    {
        return Phone::formatMobile($input, $options);
    }

    /** @return array{country: string, checkDigits: string, bban: string, iban: string}|null */
    public static function parseIban(string $input): ?array
    {
        return Iban::parseIban($input);
    }

    public static function isValidIban(string $input, ?string $country = null): bool
    {
        return Iban::isValidIban($input, $country);
    }

    public static function formatIban(string $input): ?string
    {
        return Iban::formatIban($input);
    }
}
