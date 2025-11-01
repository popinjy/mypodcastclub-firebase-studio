
'use client';

import { useState } from 'react';
import { useJsApiLoader, Autocomplete } from '@react-google-maps/api';
import { Input } from '@/components/ui/input';
import { MapPin } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';

interface LocationAutocompleteInputProps {
  value: string;
  onChange: (value: string) => void;
}

const libraries: ('places')[] = ['places'];

export function LocationAutocompleteInput({ value, onChange }: LocationAutocompleteInputProps) {
  const { toast } = useToast();
  const [autocomplete, setAutocomplete] = useState<google.maps.places.Autocomplete | null>(null);

  const { isLoaded, loadError } = useJsApiLoader({
    googleMapsApiKey: process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY || '',
    libraries,
  });

  const handleLoad = (autocompleteInstance: google.maps.places.Autocomplete) => {
    setAutocomplete(autocompleteInstance);
  };

  const handlePlaceChanged = () => {
    if (autocomplete) {
      const place = autocomplete.getPlace();
      onChange(place.formatted_address || '');
    }
  };

  if (loadError) {
    toast({
      variant: 'destructive',
      title: 'Map Error',
      description: 'Could not load Google Maps. Please check your API key and configuration.',
    });
    // Fallback to a regular input if the API fails to load
    return (
        <div className="relative">
            <MapPin className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
                id="location"
                name="location"
                placeholder="e.g., Central Park"
                className="pl-9"
                value={value}
                onChange={(e) => onChange(e.target.value)}
            />
        </div>
    );
  }

  if (!isLoaded) {
    return (
        <div className="relative">
            <MapPin className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input disabled placeholder="Loading map..." className="pl-9" />
        </div>
    );
  }

  return (
    <Autocomplete
      onLoad={handleLoad}
      onPlaceChanged={handlePlaceChanged}
      fields={['formatted_address']}
    >
      <div className="relative">
        <MapPin className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        <Input
          id="location"
          name="location"
          placeholder="e.g., 123 Main St, Anytown"
          className="pl-9"
          value={value}
          onChange={(e) => onChange(e.target.value)}
        />
      </div>
    </Autocomplete>
  );
}
