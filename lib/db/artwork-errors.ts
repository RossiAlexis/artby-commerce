export class ArtworkReferencedByOrderError extends Error {
  constructor(
    message = "Esta obra tiene un pedido y no se puede eliminar. Podés ocultarla.",
  ) {
    super(message);
    this.name = "ArtworkReferencedByOrderError";
  }
}

export class ArtworkPhotoMismatchError extends Error {
  constructor(
    message = "The given photo ids don't match this Artwork's current photos.",
  ) {
    super(message);
    this.name = "ArtworkPhotoMismatchError";
  }
}

export class ArtworkPhotoLimitError extends Error {
  constructor(message = "Una obra puede tener hasta 5 fotos.") {
    super(message);
    this.name = "ArtworkPhotoLimitError";
  }
}
