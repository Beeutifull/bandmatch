import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { cn } from "@/lib/utils";
import { getGradientClass, getInitial } from "@/lib/utils/avatar";

interface UserAvatarProps {
  name: string | null | undefined;
  image?: string | null;
  className?: string;
  fallbackClassName?: string;
}

export function UserAvatar({
  name,
  image,
  className,
  fallbackClassName,
}: UserAvatarProps) {
  const displayName = name ?? "";
  return (
    <Avatar className={className}>
      {image ? <AvatarImage src={image} alt={displayName} /> : null}
      <AvatarFallback
        className={cn(
          "bg-gradient-to-br text-white font-semibold",
          getGradientClass(displayName),
          fallbackClassName,
        )}
      >
        {getInitial(name)}
      </AvatarFallback>
    </Avatar>
  );
}
