import { useEffect, useState } from 'react';
import { hostelApi } from '../services/api';

interface HostelCity {
  name: string;
  image?: string;
}

export const useHostelCities = () => {
  const [cities, setCities] = useState<HostelCity[]>([]);

  useEffect(() => {
    let active = true;

    hostelApi
      .getCities()
      .then((response) => {
        if (active && response.data.success) {
          setCities(
            response.data.cities.map((city: HostelCity) => ({
              name: city.name,
              image: city.image || undefined,
            }))
          );
        }
      })
      .catch((error) => {
        console.error('Failed to load hostel cities:', error);
      });

    return () => {
      active = false;
    };
  }, []);

  return [
    { value: 'all', label: 'All Cities', image: undefined },
    ...cities.map((city) => ({
      value: city.name,
      label: city.name,
      image: city.image,
    })),
  ];
};
