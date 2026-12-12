export interface CountryPaymentConfig {
  countryCode: string;
  countryName: string;
  currency: string;
  displayPrice: string;
  provider: "RAZORPAY" | "STRIPE";
  methodsLabel: string;
}

const COUNTRY_CONFIGS: Record<string, CountryPaymentConfig> = {
  IN: {
    countryCode: "IN",
    countryName: "India",
    currency: "INR",
    displayPrice: "₹149 / month",
    provider: "RAZORPAY",
    methodsLabel: "UPI, RuPay, Cards & Netbanking (Razorpay)",
  },
  JP: {
    countryCode: "JP",
    countryName: "Japan",
    currency: "JPY",
    displayPrice: "¥500 / month",
    provider: "STRIPE",
    methodsLabel: "Cards, Konbini & Apple Pay (Stripe)",
  },
  GB: {
    countryCode: "GB",
    countryName: "United Kingdom",
    currency: "GBP",
    displayPrice: "£3.49 / month",
    provider: "STRIPE",
    methodsLabel: "Cards, Apple Pay & Google Pay (Stripe)",
  },
  EU: {
    countryCode: "EU",
    countryName: "European Union",
    currency: "EUR",
    displayPrice: "€3.99 / month",
    provider: "STRIPE",
    methodsLabel: "SEPA, iDEAL, Cards & Apple Pay (Stripe)",
  },
  US: {
    countryCode: "US",
    countryName: "United States / Global",
    currency: "USD",
    displayPrice: "$3.99 / month",
    provider: "STRIPE",
    methodsLabel: "Cards, Link, Apple Pay & Google Pay (Stripe)",
  },
};

export const SUPPORTED_COUNTRIES = Object.values(COUNTRY_CONFIGS);

export function getPaymentConfigForCountry(
  countryCode?: string | null
): CountryPaymentConfig {
  const code = (countryCode || "US").toUpperCase();
  return COUNTRY_CONFIGS[code] ?? COUNTRY_CONFIGS.US;
}
