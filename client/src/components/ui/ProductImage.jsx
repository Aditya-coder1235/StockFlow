import { useEffect, useState } from "react";

const FALLBACK = "/product-placeholder.svg";

export default function ProductImage({ src, alt, className = "" }) {
  const [imageSrc, setImageSrc] = useState(src || FALLBACK);

  useEffect(() => {
    setImageSrc(src || FALLBACK);
  }, [src]);

  return (
    <img
      src={imageSrc}
      alt={alt}
      loading="lazy"
      onError={() => setImageSrc(FALLBACK)}
      className={`bg-slate-100 object-cover ${className}`}
    />
  );
}
