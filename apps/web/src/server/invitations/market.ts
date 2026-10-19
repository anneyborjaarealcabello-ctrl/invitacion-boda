/**
 * Mercado de precios (BL-4, RF-07). Propuesta provisional D-4 [P]: UE/EEE en EUR (EUROPE);
 * resto en USD (LATAM). Argentina y Brasil con moneda local quedan para post-MVP.
 * El país llega de la cabecera geográfica del CDN; sin ella se asume EUROPE.
 */
import type { Market } from "@inv/db";

const EUROPE = new Set([
  "AT", "BE", "BG", "HR", "CY", "CZ", "DK", "EE", "FI", "FR", "DE", "GR", "HU", "IE", "IT", "LV",
  "LT", "LU", "MT", "NL", "PL", "PT", "RO", "SK", "SI", "ES", "SE", "IS", "LI", "NO", "CH", "AD",
  "MC", "SM", "VA",
]);

export function marketFromCountry(country: string | null | undefined): Market {
  if (!country || !/^[A-Za-z]{2}$/.test(country)) return "EUROPE";
  return EUROPE.has(country.toUpperCase()) ? "EUROPE" : "LATAM";
}
