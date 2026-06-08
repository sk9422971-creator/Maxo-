import React, { useState, useEffect, useRef } from 'react';
import { cn } from '@/lib/utils';

export interface LazyImageProps extends React.ImgHTMLAttributes<HTMLImageElement> {
  src: string;
  alt?: string;
  className?: string;
  wrapperClassName?: string;
  aspectRatio?: string; // e.g. "aspect-square", "aspect-video", "aspect-[4/3]"
  placeholderColor?: string; // custom placeholder color
  onLoadComplete?: () => void;
}

export const LazyImage: React.FC<LazyImageProps> = ({
  src,
  alt = '',
  className,
  wrapperClassName,
  aspectRatio,
  placeholderColor = 'bg-zinc-800/40',
  onLoadComplete,
  ...props
}) => {
  const [isIntersecting, setIsIntersecting] = useState(false);
  const [isLoaded, setIsLoaded] = useState(false);
  const observerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (typeof window === 'undefined') return;

    // Fallback if IntersectionObserver is unsupported
    if (!('IntersectionObserver' in window)) {
      setIsIntersecting(true);
      return;
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setIsIntersecting(true);
          observer.disconnect();
        }
      },
      {
        rootMargin: '120px', // load slightly ahead of scroll view
        threshold: 0.01,
      }
    );

    const currentRef = observerRef.current;
    if (currentRef) {
      observer.observe(currentRef);
    }

    return () => {
      observer.disconnect();
    };
  }, []);

  const handleLoad = (e: React.SyntheticEvent<HTMLImageElement, Event>) => {
    setIsLoaded(true);
    if (onLoadComplete) {
      onLoadComplete();
    }
    if (props.onLoad) {
      props.onLoad(e);
    }
  };

  return (
    <div
      ref={observerRef}
      className={cn(
        "relative overflow-hidden w-full h-full",
        aspectRatio,
        wrapperClassName
      )}
    >
      {/* Background/Blur-up or flat placeholder */}
      {!isLoaded && (
        <div className={cn("absolute inset-0 select-none pointer-events-none z-10 transition-opacity duration-500", placeholderColor)}>
          {/* Accent-colored blurred copy of the image itself */}
          {src && (
            <div
              className="absolute inset-0 bg-cover bg-center filter blur-xl scale-115 opacity-40 mix-blend-screen brightness-75"
              style={{ backgroundImage: `url(${src})` }}
            />
          )}
          {/* Shimmer overlay */}
          <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/5 to-transparent animate-shimmer-fast" />
        </div>
      )}

      {/* Actual lazy-loaded image tag */}
      {isIntersecting && (
        <img
          src={src}
          alt={alt}
          onLoad={handleLoad}
          referrerPolicy="no-referrer"
          className={cn(
            "w-full h-full object-cover transition-all duration-700 ease-out gpu-accelerated",
            isLoaded 
              ? "opacity-100 scale-100 blur-0" 
              : "opacity-0 scale-103 blur-sm"
          )}
          {...props}
        />
      )}
    </div>
  );
};

export default LazyImage;
