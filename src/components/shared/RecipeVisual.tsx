import { resolveAssetUrl } from "@/lib/assets";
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
  className = "h-40 w-full",
}: RecipeVisualProps) {
  if (image) {
    return (
      <div className={`relative overflow-hidden bg-[#eef4e5] ${className}`}>
        <img
          src={resolveAssetUrl(image)}
          alt={title}
          loading={priority ? "eager" : "lazy"}
          fetchPriority={priority ? "high" : "auto"}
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
