import React from 'react';

interface MapsProviderProps {
  children: React.ReactNode;
}

/**
 * OpenStreetMap / Leaflet does not require a global API provider wrapper.
 * Kept as a pass-through component for clean compatibility.
 */
export const MapsProvider: React.FC<MapsProviderProps> = ({ children }) => {
  return <>{children}</>;
};
