import { lodgingImageAlt, lodgingImageMeta } from "@/lib/lodgingImages";

export function LodgePhoto({
  src,
  fallback,
  eager = false,
  className,
}: {
  src: string;
  fallback: string;
  eager?: boolean;
  className?: string;
}) {
  const meta = lodgingImageMeta(src);
  return (
    <img
      src={src}
      alt={lodgingImageAlt(src, fallback)}
      width={meta.width}
      height={meta.height}
      className={className}
      loading={eager ? "eager" : "lazy"}
      decoding="async"
      fetchPriority={eager ? "high" : "auto"}
    />
  );
}
