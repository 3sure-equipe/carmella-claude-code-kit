/** Link oficial de rotas do Google Maps (sem iframe/cookies de terceiros). */
export function directionsUrl(address: string): string {
  return `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(address.replace(/\n/g, ", "))}`;
}
