import * as React from "react"
import { Avatar as AvatarPrimitive } from "@base-ui/react/avatar"

import { cn } from "@/lib/utils"

function Avatar({
  className,
  size = "default",
  status,
  ...props
}: AvatarPrimitive.Root.Props & {
  size?: "default" | "sm" | "lg"
  status?: "online" | "away" | "busy" | string
}) {
  return (
    <AvatarPrimitive.Root
      data-slot="avatar"
      data-size={size}
      className={cn(
        "group/avatar relative flex size-8 shrink-0 rounded-full select-none after:absolute after:inset-0 after:rounded-full after:border after:border-border after:mix-blend-darken data-[size=lg]:size-10 data-[size=sm]:size-6 dark:after:mix-blend-lighten",
        className
      )}
      {...props}
    >
      {props.children}
      {status && (
        <span
          className={cn(
            "absolute z-30 rounded-full ring-2 ring-[#0C101A] flex items-center justify-center shrink-0",
            size === "sm" ? "size-1.5 right-[-1px] bottom-[-1px]" : size === "lg" ? "size-3 right-[2px] bottom-[2px]" : "size-2.5 right-0 bottom-0",
            status === "online" && "bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.8)]",
            status === "away" && "bg-amber-400 shadow-[0_0_8px_rgba(251,191,36,0.5)]",
            status === "busy" && "bg-rose-500 shadow-[0_0_8px_rgba(244,63,94,0.5)]"
          )}
          title={`Status: ${status}`}
        >
          {status === "online" && (
            <span className="absolute inset-0 rounded-full bg-emerald-500 animate-ping opacity-75" style={{ animationDuration: '2s' }} />
          )}
        </span>
      )}
    </AvatarPrimitive.Root>
  )
}

function AvatarImage({ className, src, ...props }: AvatarPrimitive.Image.Props) {
  const [isIntersecting, setIsIntersecting] = React.useState(false);
  const [isLoaded, setIsLoaded] = React.useState(false);
  const ref = React.useRef<HTMLDivElement>(null);

  React.useEffect(() => {
    if (!src) return;
    if (typeof window === "undefined" || !("IntersectionObserver" in window)) {
      setIsIntersecting(true);
      return;
    }
    const ob = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
        setIsIntersecting(true);
        ob.disconnect();
      }
    }, { rootMargin: "100px", threshold: 0.01 });
    
    const currentRef = ref.current;
    if (currentRef) {
      ob.observe(currentRef);
    }
    return () => ob.disconnect();
  }, [src]);

  return (
    <div ref={ref} className="relative size-full overflow-hidden rounded-full bg-zinc-800/20 shrink-0">
      {/* Blur-up placeholder of profile photo */}
      {!isLoaded && src && (
        <div 
          className="absolute inset-0 bg-cover bg-center filter blur-md opacity-40 scale-110 pointer-events-none transition-opacity duration-500 z-10"
          style={{ backgroundImage: `url(${src})` }}
        />
      )}
      
      {/* Premium Shimmer slide */}
      {!isLoaded && (
        <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/5 to-transparent animate-shimmer-fast z-10" />
      )}

      {isIntersecting && src && (
        <AvatarPrimitive.Image
          data-slot="avatar-image"
          src={src}
          className={cn(
            "aspect-square size-full rounded-full object-cover transition-all duration-700 ease-out gpu-accelerated",
            isLoaded ? "opacity-100 scale-100 blur-0" : "opacity-0 scale-103 blur-sm",
            className
          )}
          onLoad={(e) => {
            setIsLoaded(true);
            if (props.onLoad) props.onLoad(e);
          }}
          {...props}
        />
      )}
    </div>
  )
}

function AvatarFallback({
  className,
  ...props
}: AvatarPrimitive.Fallback.Props) {
  return (
    <AvatarPrimitive.Fallback
      data-slot="avatar-fallback"
      className={cn(
        "flex size-full items-center justify-center rounded-full bg-muted text-sm text-muted-foreground group-data-[size=sm]/avatar:text-xs",
        className
      )}
      {...props}
    />
  )
}

function AvatarBadge({ className, ...props }: React.ComponentProps<"span">) {
  return (
    <span
      data-slot="avatar-badge"
      className={cn(
        "absolute right-0 bottom-0 z-10 inline-flex items-center justify-center rounded-full bg-primary text-primary-foreground bg-blend-color ring-2 ring-background select-none",
        "group-data-[size=sm]/avatar:size-2 group-data-[size=sm]/avatar:[&>svg]:hidden",
        "group-data-[size=default]/avatar:size-2.5 group-data-[size=default]/avatar:[&>svg]:size-2",
        "group-data-[size=lg]/avatar:size-3 group-data-[size=lg]/avatar:[&>svg]:size-2",
        className
      )}
      {...props}
    />
  )
}

function AvatarGroup({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="avatar-group"
      className={cn(
        "group/avatar-group flex -space-x-2 *:data-[slot=avatar]:ring-2 *:data-[slot=avatar]:ring-background",
        className
      )}
      {...props}
    />
  )
}

function AvatarGroupCount({
  className,
  ...props
}: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="avatar-group-count"
      className={cn(
        "relative flex size-8 shrink-0 items-center justify-center rounded-full bg-muted text-sm text-muted-foreground ring-2 ring-background group-has-data-[size=lg]/avatar-group:size-10 group-has-data-[size=sm]/avatar-group:size-6 [&>svg]:size-4 group-has-data-[size=lg]/avatar-group:[&>svg]:size-5 group-has-data-[size=sm]/avatar-group:[&>svg]:size-3",
        className
      )}
      {...props}
    />
  )
}

export {
  Avatar,
  AvatarImage,
  AvatarFallback,
  AvatarGroup,
  AvatarGroupCount,
  AvatarBadge,
}
