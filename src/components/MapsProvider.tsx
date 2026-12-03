import React from 'react';
import { APIProvider } from '@vis.gl/react-google-maps';

interface MapsProviderProps {
  children: React.ReactNode;
}

export const MapsProvider: React.FC<MapsProviderProps> = ({ children }) => {
  const apiKey = import.meta.env.VITE_GOOGLE_MAPS_API_KEY;

  if (!apiKey) {
    return <>{children}</>;
  }

  return (
    <APIProvider
      apiKey={apiKey}
      language="fr"
      region="FR"
      libraries={['places', 'marker', 'geometry']}
    >
      {children}
    </APIProvider>
  );
};
