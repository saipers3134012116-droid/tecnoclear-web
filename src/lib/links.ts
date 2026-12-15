import { people, site } from '../data/site';

const COUNTRY_CODE = '57';

export const mainContact = people[0];

/** Enlace de WhatsApp. Sin teléfono, va al contacto principal. */
export function whatsappUrl(message: string, phone: string = mainContact.whatsapp): string {
  return `https://wa.me/${COUNTRY_CODE}${phone}?text=${encodeURIComponent(message)}`;
}

export const quoteUrl = whatsappUrl(`Hola, ${site.name}. Quiero hacer una cotización.`);

export function telUrl(phone: string): string {
  return `tel:+${COUNTRY_CODE}${phone}`;
}

/** 3112882288 -> 311 288 2288 */
export function formatPhone(phone: string): string {
  return phone.replace(/^(\d{3})(\d{3})(\d{4})$/, '$1 $2 $3');
}

export const mapsUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
  `${site.address.street}, ${site.address.city}, ${site.address.country}`,
)}`;
