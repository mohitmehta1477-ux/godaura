import { useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";

export function ProductGallery({ images, name }: { images: string[]; name: string }) {
  const photos = images.length > 0 ? images : ["/images/p1.jpg"];
  const [active, setActive] = useState(0);
  const index = Math.min(active, photos.length - 1);
  const go = (step: number) => setActive((index + step + photos.length) % photos.length);

  return (
    <div>
      <div className="relative">
        <img
          src={photos[index]}
          alt={photos.length > 1 ? `${name} — photo ${index + 1} of ${photos.length}` : name}
          className="aspect-square w-full bg-secondary object-cover"
        />
        {photos.length > 1 ? (
          <>
            <button
              type="button"
              aria-label="Previous photo"
              onClick={() => go(-1)}
              className="absolute top-1/2 left-3 -translate-y-1/2 rounded-full bg-background/85 p-2 text-foreground shadow-sm hover:bg-background"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button
              type="button"
              aria-label="Next photo"
              onClick={() => go(1)}
              className="absolute top-1/2 right-3 -translate-y-1/2 rounded-full bg-background/85 p-2 text-foreground shadow-sm hover:bg-background"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </>
        ) : null}
      </div>
      {photos.length > 1 ? (
        <div className="mt-3 grid grid-cols-5 gap-2 sm:grid-cols-6">
          {photos.map((url, i) => (
            <button
              key={url}
              type="button"
              aria-label={`Show photo ${i + 1}`}
              aria-current={i === index}
              onClick={() => setActive(i)}
              className={`aspect-square overflow-hidden border-2 bg-secondary transition-opacity ${
                i === index ? "border-primary" : "border-transparent opacity-70 hover:opacity-100"
              }`}
            >
              <img src={url} alt="" loading="lazy" className="h-full w-full object-cover" />
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
}
