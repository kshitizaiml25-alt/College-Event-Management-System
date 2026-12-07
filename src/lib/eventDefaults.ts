import { OFFICIAL_WHATSAPP_GROUP_URL } from "@/data/events";

export const DEFAULT_IMAGES_BY_CATEGORY: Record<string, string> = {
  Technical: "https://images.unsplash.com/photo-1504384308090-c894fdcc538d?w=900",
  Cultural: "https://images.unsplash.com/photo-1492684223066-81342ee5ff30?w=900",
  Workshop: "https://images.unsplash.com/photo-1531482615713-2afd69097998?w=900",
  Sports: "https://images.unsplash.com/photo-1461896836934-ffe607ba8211?w=900",
};

export function getDefaultEventImage(category: string): string {
  return (
    DEFAULT_IMAGES_BY_CATEGORY[category] ||
    "https://images.unsplash.com/photo-1523580494863-6f3031224c94?w=900"
  );
}

export function normalizeWhatsappUrl(url?: string): string {
  if (!url || url.includes("chat.whatsapp.com/CMRIT")) {
    return OFFICIAL_WHATSAPP_GROUP_URL;
  }
  return url;
}
