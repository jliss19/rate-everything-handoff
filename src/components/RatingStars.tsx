import { useState } from "react";
import { Star } from "lucide-react";
import { cn } from "@/lib/utils";

interface RatingStarsProps {
  rating: number;
  onRatingChange?: (rating: number) => void;
  readonly?: boolean;
  size?: "sm" | "md" | "lg";
}

const SIZES: Record<string, { cls: string; px: number }> = {
  sm: { cls: "h-4 w-4", px: 16 },
  md: { cls: "h-5 w-5", px: 20 },
  lg: { cls: "h-6 w-6", px: 24 },
};

export const RatingStars = ({
  rating,
  onRatingChange,
  readonly = false,
  size = "md",
}: RatingStarsProps) => {
  const [hoverRating, setHoverRating] = useState(0);
  const displayRating = hoverRating || rating;
  const { cls, px } = SIZES[size];

  const handleClick = (value: number) => {
    if (!readonly && onRatingChange) onRatingChange(value);
  };

  return (
    <div className="flex items-center gap-1">
      {[1, 2, 3, 4, 5].map((star) => {
        const isFull = displayRating >= star;
        const isHalf = !isFull && displayRating >= star - 0.5;
        return (
          <div key={star} className="relative" style={{ width: px, height: px }}>
            {/* Empty star base */}
            <Star className={cn(cls, "absolute inset-0 text-muted-foreground")} />

            {/* Filled overlay — full or left-half clip */}
            {(isFull || isHalf) && (
              <div
                className="absolute inset-0 overflow-hidden"
                style={{ width: isFull ? "100%" : "50%" }}
              >
                <Star className={cn(cls, "fill-rating-gold text-rating-gold")} />
              </div>
            )}

            {/* Interactive hit areas */}
            {!readonly && (
              <>
                {/* Left half → half star */}
                <button
                  type="button"
                  aria-label={`${star - 0.5} stars`}
                  className="absolute inset-y-0 left-0 cursor-pointer"
                  style={{ width: "50%" }}
                  onClick={() => handleClick(star - 0.5)}
                  onMouseEnter={() => setHoverRating(star - 0.5)}
                  onMouseLeave={() => setHoverRating(0)}
                />
                {/* Right half → full star */}
                <button
                  type="button"
                  aria-label={`${star} stars`}
                  className="absolute inset-y-0 right-0 cursor-pointer"
                  style={{ width: "50%" }}
                  onClick={() => handleClick(star)}
                  onMouseEnter={() => setHoverRating(star)}
                  onMouseLeave={() => setHoverRating(0)}
                />
              </>
            )}
          </div>
        );
      })}
      {rating > 0 && (
        <span className="ml-2 text-sm text-muted-foreground">
          {rating.toFixed(1)}
        </span>
      )}
    </div>
  );
};
