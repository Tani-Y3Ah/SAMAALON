export const BEACH_FALLBACK_IMAGE =
  "https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=1200&q=80"

export const ACCOMMODATION_FALLBACK_IMAGE =
  "https://images.unsplash.com/photo-1540555700478-4be289fbecef?auto=format&fit=crop&w=1200&q=80"

export function galleryImages(urls: string[], fallback: string): string[] {
  return urls.length > 0 ? urls : [fallback]
}
