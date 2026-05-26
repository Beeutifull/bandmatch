import Image from "next/image";

const GRADIENTS = [
  "from-[#e7c021] to-[#f59e0b]",
  "from-[#2563eb] to-[#7c3aed]",
  "from-[#059669] to-[#88cb10]",
  "from-[#ed5468] to-[#c36fef]",
  "from-[#c36fef] to-[#2d1b4e]",
  "from-[#f59e0b] to-[#ed5468]",
  "from-[#88cb10] to-[#2563eb]",
  "from-[#e7c021] to-[#ed5468]",
];

type Props = {
  id: number;
  alt: string;
  src: string | null;
  className?: string;
  sizes?: string;
  priority?: boolean;
};

export function PortraitPlaceholder({ id, alt, src, className, sizes, priority }: Props) {
  if (src) {
    return (
      <Image
        src={src}
        alt={alt}
        fill
        sizes={sizes ?? "(max-width: 768px) 50vw, 25vw"}
        className={className}
        priority={priority}
      />
    );
  }

  const gradient = GRADIENTS[id % GRADIENTS.length];
  return (
    <div
      aria-label={alt}
      role="img"
      className={`bg-gradient-to-br ${gradient} ${className ?? ""}`}
    />
  );
}
