import { useEffect, useState } from 'react';
import { hostelApi } from '../services/api';

export const useHostelCities = () => {
  const [cities, setCities] = useState<string[]>([]);

  useEffect(() => {
    let active = true;

    hostelApi
      .getCities()
      .then((response) => {
        if (active && response.data.success) {
          setCities(response.data.cities);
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
    { value: 'all', label: 'All Cities' },
    ...cities.map((city) => ({ value: city, label: city })),
  ];
};
