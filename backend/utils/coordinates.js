export const parseCoordinates = (latitude, longitude) => {
  const latitudeMissing = latitude === undefined || latitude === null || latitude === '';
  const longitudeMissing = longitude === undefined || longitude === null || longitude === '';

  if (latitudeMissing && longitudeMissing) {
    return { latitude: null, longitude: null };
  }
  if (latitudeMissing || longitudeMissing) return null;

  const parsedLatitude = Number(latitude);
  const parsedLongitude = Number(longitude);
  if (
    !Number.isFinite(parsedLatitude) ||
    !Number.isFinite(parsedLongitude) ||
    parsedLatitude < -90 ||
    parsedLatitude > 90 ||
    parsedLongitude < -180 ||
    parsedLongitude > 180
  ) {
    return null;
  }

  return { latitude: parsedLatitude, longitude: parsedLongitude };
};
