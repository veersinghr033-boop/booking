export const getOccupiedBedNumbers = (bookings, capacity) => {
  const occupied = new Set();
  let unnumberedBookings = 0;

  for (const booking of bookings) {
    const assignedBedNumbers =
      booking.bedNumbers?.length > 0
        ? booking.bedNumbers
        : booking.bedNumber !== undefined && booking.bedNumber !== null
        ? [booking.bedNumber]
        : [];

    if (assignedBedNumbers.length === 0) {
      unnumberedBookings += 1;
      continue;
    }

    for (const bedNumber of assignedBedNumbers) {
      if (Number.isInteger(bedNumber) && bedNumber >= 1 && bedNumber <= capacity) {
        if (occupied.has(bedNumber)) {
          unnumberedBookings += 1;
        } else {
          occupied.add(bedNumber);
        }
      } else {
        unnumberedBookings += 1;
      }
    }
  }

  for (let bedNumber = 1; bedNumber <= capacity && unnumberedBookings > 0; bedNumber += 1) {
    if (!occupied.has(bedNumber)) {
      occupied.add(bedNumber);
      unnumberedBookings -= 1;
    }
  }

  return [...occupied].sort((a, b) => a - b);
};
