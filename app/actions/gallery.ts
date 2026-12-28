"use server";
import { getArtworks } from "@/lib/db/artworks";

export async function loadArtworksAction(filter: string, page: number) {
  return getArtworks(filter, { page });
}
