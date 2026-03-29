import { useEffect, useState } from 'react';

interface ResponsiveFlags {
  is2xl: boolean;
  isDesktop: boolean;
  isLaptop: boolean;
  isTablet: boolean;
  isMobile: boolean;
  isSmallMobile: boolean;
}

function mapWidth(width: number): ResponsiveFlags {
  return {
    is2xl: width >= 1440,
    isDesktop: width >= 1280,
    isLaptop: width >= 1024 && width < 1280,
    isTablet: width >= 768 && width < 1024,
    isMobile: width < 768,
    isSmallMobile: width <= 390,
  };
}

export function useResponsiveHomepageLayout(): ResponsiveFlags {
  const [flags, setFlags] = useState<ResponsiveFlags>(() =>
    typeof window !== 'undefined' ? mapWidth(window.innerWidth) : mapWidth(1440)
  );

  useEffect(() => {
    const update = () => setFlags(mapWidth(window.innerWidth));
    update();
    window.addEventListener('resize', update, { passive: true });
    return () => window.removeEventListener('resize', update);
  }, []);

  return flags;
}
