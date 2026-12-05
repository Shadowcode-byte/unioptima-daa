export const campusLocations = [
  { name: 'Main Gate', x: 55, y: 165 },
  { name: 'Admin Block', x: 170, y: 65 },
  { name: 'Computing Block', x: 220, y: 190 },
  { name: 'Library', x: 355, y: 70 },
  { name: 'Cafeteria', x: 355, y: 245 },
  { name: 'Hostel', x: 500, y: 185 },
  { name: 'Auditorium', x: 505, y: 65 },
  { name: 'Sports Complex', x: 625, y: 270 },
]

// Fictional walking distances. Every route can be travelled in either direction.
export const campusRoutes = [
  { from: 0, to: 1, cost: 3 },
  { from: 0, to: 2, cost: 5 },
  { from: 1, to: 2, cost: 2 },
  { from: 1, to: 3, cost: 5 },
  { from: 2, to: 3, cost: 3 },
  { from: 2, to: 4, cost: 4 },
  { from: 2, to: 6, cost: 6 },
  { from: 3, to: 4, cost: 2 },
  { from: 3, to: 5, cost: 7 },
  { from: 4, to: 5, cost: 3 },
  { from: 4, to: 6, cost: 4 },
  { from: 5, to: 6, cost: 5 },
  { from: 5, to: 7, cost: 6 },
  { from: 6, to: 7, cost: 3 },
]
