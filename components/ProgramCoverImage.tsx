import type { ComponentPropsWithoutRef } from "react";

const CATALOG_SIZES = "(min-width: 768px) 352px, (min-width: 640px) calc((100vw - 64px) / 2), calc(100vw - 40px)";

type Props = Pick<ComponentPropsWithoutRef<"img">, "className" | "loading" | "style"> & {
  src: string;
  alt: string;
  sizes?: string;
  priority?: boolean;
  wide?: "always" | "desktop";
};

export function ProgramCoverImage({ src, alt, className, style, loading, sizes = CATALOG_SIZES, priority = false, wide }: Props) {
  const responsive = src.startsWith("/programs/covers/");
  const srcSet = responsive ? `${src.replace(/\.webp$/, "-352.webp")} 352w, ${src} 640w` : undefined;

  /* These WebP files are resized ahead of time for the static export. */
  /* eslint-disable-next-line @next/next/no-img-element */
  const image = <img
    src={src}
    srcSet={srcSet}
    sizes={responsive ? (priority ? sizes : `auto, ${sizes}`) : undefined}
    width={responsive ? 640 : undefined}
    height={responsive ? 480 : undefined}
    alt={alt}
    loading={responsive ? (priority ? "eager" : "lazy") : loading}
    fetchPriority={responsive && priority ? "high" : undefined}
    decoding={responsive ? "async" : undefined}
    className={className}
    style={style}
  />;

  if (!responsive || !wide) return image;

  const base = src.replace(/\.webp$/, "");
  return (
    <picture className="contents">
      <source
        media={wide === "desktop" ? "(min-width: 640px)" : undefined}
        srcSet={`${base}-wide-384.webp 384w, ${base}-wide.webp 768w`}
        sizes={sizes}
        width={768}
        height={336}
      />
      {image}
    </picture>
  );
}
