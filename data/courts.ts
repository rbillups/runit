export type Court = {
  id: string;
  name: string;
  latitude: number;
  longitude: number;
  type: "Indoor" | "Outdoor";
  playersGoing: number;
  nextRunTime: string;
};

export const COURTS: Court[] = [
  {
    id: "1",
    name: "Sunset Park Courts",
    latitude: 40.6453,
    longitude: -74.0121,
    type: "Outdoor",
    playersGoing: 6,
    nextRunTime: "Tonight · 7:30 PM",
  },
  {
    id: "2",
    name: "Metro Rec Center",
    latitude: 40.6559,
    longitude: -74.0014,
    type: "Indoor",
    playersGoing: 4,
    nextRunTime: "Tomorrow · 6:00 PM",
  },
  {
    id: "3",
    name: "Riverside Hoops",
    latitude: 40.6692,
    longitude: -73.9835,
    type: "Outdoor",
    playersGoing: 9,
    nextRunTime: "Today · 5:45 PM",
  },
  {
    id: "4",
    name: "Westside Gymnasium",
    latitude: 40.6764,
    longitude: -73.9718,
    type: "Indoor",
    playersGoing: 2,
    nextRunTime: "Sat · 10:00 AM",
  },
  {
    id: "5",
    name: "Prospect Courts",
    latitude: 40.6608,
    longitude: -73.968,
    type: "Outdoor",
    playersGoing: 7,
    nextRunTime: "Today · 8:15 PM",
  },
  {
    id: "6",
    name: "Downtown Fieldhouse",
    latitude: 40.7017,
    longitude: -73.9891,
    type: "Indoor",
    playersGoing: 5,
    nextRunTime: "Fri · 7:00 PM",
  },
];
