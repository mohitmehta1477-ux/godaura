import { useRef, useState } from "react";
import { ChevronLeft, ChevronRight, ImagePlus, Loader2, Star, X } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { PHOTO_ACCEPT } from "@/lib/photo-upload";
import {
  PRODUCT_PHOTO_LIMIT,
  addPhotos,
  makeMainPhoto,
  movePhoto,
  removePhoto,
  uploadProductPhotos,
} from "@/lib/product-photos";

type Props = {
  value: string[];
  onChange: (next: string[]) => void;
  onUploadingChange?: (uploading: boolean) => void;
};

export function ProductPhotosField({ value, onChange, onUploadingChange }: Props) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");
  const [link, setLink] = useState("");
  const [dragging, setDragging] = useState(false);
  const room = PRODUCT_PHOTO_LIMIT - value.length;

  const setBusy = (busy: boolean) => {
    setUploading(busy);
    onUploadingChange?.(busy);
  };

  const handleFiles = async (list: FileList | File[] | null) => {
    const files = Array.from(list ?? []);
    if (files.length === 0 || uploading) return;
    if (room <= 0) {
      toast.error(`You can add up to ${PRODUCT_PHOTO_LIMIT} photos`);
      return;
    }
    const picked = files.slice(0, room);
    if (files.length > room) toast.message(`Only the first ${room} photo(s) were added — limit is ${PRODUCT_PHOTO_LIMIT}`);
    setError("");
    setBusy(true);
    try {
      const { urls, errors } = await uploadProductPhotos(picked);
      if (urls.length) {
        onChange(addPhotos(value, urls));
        toast.success(`${urls.length} photo${urls.length > 1 ? "s" : ""} uploaded`);
      }
      if (errors.length) setError(errors.join(" · "));
    } finally {
      setBusy(false);
      if (inputRef.current) inputRef.current.value = "";
    }
  };

  return (
    <div className="space-y-2">
      <div className="flex items-baseline justify-between">
        <Label>Photos</Label>
        <span className="text-xs text-muted-foreground">
          {value.length}/{PRODUCT_PHOTO_LIMIT} · first photo is the main one
        </span>
      </div>

      {value.length > 0 ? (
        <ul className="grid grid-cols-3 gap-2 sm:grid-cols-4">
          {value.map((url, i) => (
            <li key={url} className="group relative aspect-square overflow-hidden border border-border bg-secondary">
              <img src={url} alt={`Product photo ${i + 1}`} className="h-full w-full object-cover" />
              {i === 0 ? (
                <span className="absolute top-1 left-1 bg-primary px-1.5 py-0.5 text-[10px] tracking-wider text-primary-foreground uppercase">
                  Main
                </span>
              ) : null}
              <button
                type="button"
                aria-label={`Remove photo ${i + 1}`}
                className="absolute top-1 right-1 rounded-full bg-background/90 p-1 text-foreground shadow-sm hover:bg-destructive hover:text-destructive-foreground"
                onClick={() => onChange(removePhoto(value, i))}
              >
                <X className="h-3 w-3" />
              </button>
              <div className="absolute inset-x-0 bottom-0 flex justify-between bg-background/85 p-0.5">
                <button
                  type="button"
                  aria-label={`Move photo ${i + 1} left`}
                  disabled={i === 0}
                  className="p-1 disabled:opacity-30"
                  onClick={() => onChange(movePhoto(value, i, -1))}
                >
                  <ChevronLeft className="h-3.5 w-3.5" />
                </button>
                {i > 0 ? (
                  <button
                    type="button"
                    aria-label={`Make photo ${i + 1} the main photo`}
                    title="Make main photo"
                    className="p-1 text-primary"
                    onClick={() => onChange(makeMainPhoto(value, i))}
                  >
                    <Star className="h-3.5 w-3.5" />
                  </button>
                ) : null}
                <button
                  type="button"
                  aria-label={`Move photo ${i + 1} right`}
                  disabled={i === value.length - 1}
                  className="p-1 disabled:opacity-30"
                  onClick={() => onChange(movePhoto(value, i, 1))}
                >
                  <ChevronRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </li>
          ))}
        </ul>
      ) : null}

      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          void handleFiles(e.dataTransfer.files);
        }}
        className={`flex flex-col items-center gap-2 border border-dashed p-4 text-center text-sm transition-colors ${
          dragging ? "border-primary bg-primary/5" : "border-border"
        }`}
      >
        <input
          ref={inputRef}
          type="file"
          accept={PHOTO_ACCEPT}
          multiple
          className="hidden"
          aria-label="Choose product photos"
          onChange={(e) => void handleFiles(e.target.files)}
        />
        <Button
          type="button"
          variant="outline"
          disabled={uploading || room <= 0}
          onClick={() => inputRef.current?.click()}
        >
          {uploading ? <Loader2 className="h-4 w-4 animate-spin" /> : <ImagePlus className="h-4 w-4" />}
          {uploading ? "Uploading photos…" : "Upload photos"}
        </Button>
        <p className="text-xs text-muted-foreground">
          Select several at once or drag them here · JPG, PNG or WebP up to 10 MB each
        </p>
      </div>
      {error ? (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      ) : null}

      <div className="flex gap-2">
        <Input
          placeholder="Or paste a photo link (https://…)"
          value={link}
          onChange={(e) => setLink(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              if (link.trim()) {
                onChange(addPhotos(value, [link]));
                setLink("");
              }
            }
          }}
        />
        <Button
          type="button"
          variant="ghost"
          disabled={!link.trim() || room <= 0}
          onClick={() => {
            onChange(addPhotos(value, [link]));
            setLink("");
          }}
        >
          Add
        </Button>
      </div>
    </div>
  );
}
