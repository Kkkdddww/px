import Image from "next/image";
import photo from "@/assets/court-dusk.jpg";

/** 직접 찍은 저녁 코트 사진. 위쪽은 하늘이라 글씨를, 아래쪽은 골대라 비워 둔다. */
export function CourtPhoto({ className = "", sizes = "100vw", alt = "" }: { className?: string; sizes?: string; alt?: string }) {
  return <Image src={photo} alt={alt} sizes={sizes} preload className={`pointer-events-none select-none ${className}`} />;
}
