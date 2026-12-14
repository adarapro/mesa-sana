import { resolveAssetUrl, resolveThumbUrl } from "@/lib/assets";
import type { IconVariant } from "@/lib/schemas";
import { RecipeFoodArt } from "./RecipeFoodArt";

interface RecipeVisualProps {
  title: string;
  image?: string;
  iconVariant: IconVariant;
  priority?: boolean;
  className?: string;
  compact?: boolean;
}

export function RecipeVisual({
  title,
  image,
  iconVariant,
  priority = false,
  compact = false,
  className = "h-40 w-full",
}: RecipeVisualProps) {
  if (image) {
    const src = compact && !priority ? resolveThumbUrl(image) : resolveAssetUrl(image);
    return (
      <div className={`relative overflow-hidden bg-[#eef4e5] ${className}`}>
        <img
          src={src}
          alt={title}
          width={compact ? 192 : 720}
          height={compact ? 144 : 540}
          loading={priority ? "eager" : "lazy"}
          fetchPriority={priority ? "high" : "low"}
          decoding={priority ? "sync" : "async"}
          className="h-full w-full object-cover"
        />
      </div>
    );
  }

  return (
    <div className={`relative overflow-hidden bg-[#efe9de] ${className}`}>
      <RecipeFoodArt title={title} iconVariant={iconVariant} className="h-full w-full" />
    </div>
  );
}
