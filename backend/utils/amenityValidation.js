export const parseAmenities = (amenities) => {
  if (amenities === undefined || amenities === null || amenities === '') return [];

  const parsed = Array.isArray(amenities) ? amenities : JSON.parse(amenities);
  return parsed.map((amenity) => String(amenity).trim()).filter(Boolean);
};

export const getUnlistedAmenities = (amenities, allowedAmenities) => {
  const allowed = new Set(allowedAmenities.map((amenity) => amenity.trim().toLowerCase()));
  return [...new Set(
    amenities.filter((amenity) => !allowed.has(amenity.trim().toLowerCase()))
  )];
};

export const preserveAssignedAmenities = (amenities, assignedAmenities) => {
  const preservedAmenities = getUnlistedAmenities(assignedAmenities, amenities);

  return {
    amenities: [...amenities, ...preservedAmenities],
    preservedAmenities,
  };
};
