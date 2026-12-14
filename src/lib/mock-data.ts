export type MealType = "Breakfast" | "Lunch" | "Dinner";
export type MealResponseStatus = "eating" | "skip" | "pending";

export interface Tenant {
  id: string;
  pgId?: string;
  name: string;
  phone: string;
  roomId: string;
  roomNumber: string;
  bedLabel: string;
  monthlyRent: number;
  address?: string;
  aadhar?: string;
  fatherPhone?: string;
  emergencyPhone?: string;
  occupation?: string;
  depositAmount?: number;
  depositDate?: string;
  signatureDataUrl?: string;
  breakfast: MealResponseStatus;
  lunch: MealResponseStatus;
  dinner: MealResponseStatus;
  guestPlates: number;
  lastReplyAt: string;
  billStatus: "paid" | "pending" | "sent";
  noticeDate?: string;
  vacatingDate?: string;
  noticeReason?: string;
  noticeStatus?: "active" | "none";
  policeVerificationStatus?: "pending" | "submitted" | "verified";
  policeVerificationRef?: string;
  policeVerificationUpdatedAt?: string;
  fatherName?: string;
  dob?: string;
  gender?: string;
  email?: string;
  officeOrCollege?: string;
  stayStartDate?: string;
  stayEndDate?: string;
  photoDataUrl?: string;
  aadharPhotoDataUrl?: string;
}

export interface Room {
  id: string;
  pgId?: string;
  number: string;
  floor: string;
  type: "AC" | "Non-AC";
  totalBeds: number;
  rentPerBed: number;
  prevMeter: number;
  currMeter: number;
}

export interface DayMenu {
  day: string;
  breakfast: string;
  lunch: string;
  dinner: string;
}

export const QUICK_DISHES: Record<MealType, string[]> = {
  Breakfast: [
    "Poha",
    "Thepla + Curd",
    "Khaman",
    "Idli Sambar",
    "Aloo Paratha",
    "Upma",
    "Tea / Coffee",
  ],
  Lunch: [
    "Roti",
    "Dal Fry",
    "Jeera Rice",
    "Sev Tameta",
    "Bhindi Masala",
    "Chhole",
    "Chaas",
    "Salad",
  ],
  Dinner: [
    "Bhakri",
    "Tawa Roti",
    "Dal Tadka",
    "Khichdi Kadhi",
    "Paneer Butter Masala",
    "Pav Bhaji",
    "Veg Pulao",
    "Papad",
  ],
};

export const INITIAL_WEEKLY_MENU: DayMenu[] = [
  {
    day: "Monday",
    breakfast: "Poha, Tea / Coffee",
    lunch: "Roti, Sev Tameta, Dal Fry, Jeera Rice, Chaas",
    dinner: "Bhakri, Khichdi Kadhi, Aloo Matar, Papad",
  },
  {
    day: "Tuesday",
    breakfast: "Thepla + Curd, Tea / Coffee",
    lunch: "Roti, Bhindi Masala, Dal Fry, Jeera Rice, Chaas",
    dinner: "Tawa Roti, Chhole, Veg Pulao, Salad",
  },
  {
    day: "Wednesday",
    breakfast: "Khaman, Tea / Coffee",
    lunch: "Roti, Mix Veg, Dal Tadka, Jeera Rice, Chaas",
    dinner: "Tawa Roti, Paneer Butter Masala, Jeera Rice, Papad",
  },
  {
    day: "Thursday",
    breakfast: "Idli Sambar, Tea / Coffee",
    lunch: "Roti, Aloo Gobi, Dal Fry, Jeera Rice, Chaas",
    dinner: "Bhakri, Dal Tadka, Veg Pulao, Chaas",
  },
  {
    day: "Friday",
    breakfast: "Aloo Paratha, Curd, Tea",
    lunch: "Roti, Rajma, Jeera Rice, Salad, Chaas",
    dinner: "Pav Bhaji, Veg Pulao, Chaas",
  },
  {
    day: "Saturday",
    breakfast: "Upma, Tea / Coffee",
    lunch: "Roti, Chana Masala, Dal Fry, Jeera Rice, Chaas",
    dinner: "Tawa Roti, Paneer Tikka Masala, Jeera Rice",
  },
  {
    day: "Sunday",
    breakfast: "Aloo Paratha, Khaman, Tea",
    lunch: "Special Thali: Puri, Paneer, Dal, Pulao, Gulab Jamun",
    dinner: "Light Khichdi Kadhi, Bhakri, Papad",
  },
];

export const INITIAL_ROOMS: Room[] = [
  {
    id: "r101",
    number: "101",
    floor: "1st Floor",
    type: "AC",
    totalBeds: 3,
    rentPerBed: 8500,
    prevMeter: 4120,
    currMeter: 4295,
  },
  {
    id: "r102",
    number: "102",
    floor: "1st Floor",
    type: "Non-AC",
    totalBeds: 3,
    rentPerBed: 6800,
    prevMeter: 2840,
    currMeter: 2925,
  },
  {
    id: "r103",
    number: "103",
    floor: "1st Floor",
    type: "AC",
    totalBeds: 2,
    rentPerBed: 9500,
    prevMeter: 1950,
    currMeter: 2110,
  },
  {
    id: "r201",
    number: "201",
    floor: "2nd Floor",
    type: "Non-AC",
    totalBeds: 4,
    rentPerBed: 6200,
    prevMeter: 3310,
    currMeter: 3420,
  },
  {
    id: "r202",
    number: "202",
    floor: "2nd Floor",
    type: "AC",
    totalBeds: 3,
    rentPerBed: 8500,
    prevMeter: 5010,
    currMeter: 5190,
  },
  {
    id: "r203",
    number: "203",
    floor: "2nd Floor",
    type: "Non-AC",
    totalBeds: 2,
    rentPerBed: 7200,
    prevMeter: 1420,
    currMeter: 1485,
  },
];

export const INITIAL_TENANTS: Tenant[] = [
  {
    id: "t1",
    name: "Aarav Patel",
    phone: "+91 98250 11204",
    roomId: "r101",
    roomNumber: "101",
    bedLabel: "Bed A",
    monthlyRent: 8500,
    breakfast: "eating",
    lunch: "eating",
    dinner: "eating",
    guestPlates: 0,
    lastReplyAt: "4:12 PM",
    billStatus: "paid",
  },
  {
    id: "t2",
    name: "Rohan Mehta",
    phone: "+91 98981 44510",
    roomId: "r101",
    roomNumber: "101",
    bedLabel: "Bed B",
    monthlyRent: 8500,
    breakfast: "skip",
    lunch: "eating",
    dinner: "skip",
    guestPlates: 0,
    lastReplyAt: "4:18 PM",
    billStatus: "pending",
  },
  {
    id: "t3",
    name: "Karan Joshi",
    phone: "+91 97240 88321",
    roomId: "r101",
    roomNumber: "101",
    bedLabel: "Bed C",
    monthlyRent: 8500,
    breakfast: "eating",
    lunch: "skip",
    dinner: "eating",
    guestPlates: 1,
    lastReplyAt: "4:25 PM",
    billStatus: "pending",
  },
  {
    id: "t4",
    name: "Devansh Shah",
    phone: "+91 99099 33102",
    roomId: "r102",
    roomNumber: "102",
    bedLabel: "Bed A",
    monthlyRent: 6800,
    breakfast: "eating",
    lunch: "eating",
    dinner: "eating",
    guestPlates: 0,
    lastReplyAt: "4:05 PM",
    billStatus: "paid",
  },
  {
    id: "t5",
    name: "Siddharth Verma",
    phone: "+91 96620 77419",
    roomId: "r102",
    roomNumber: "102",
    bedLabel: "Bed B",
    monthlyRent: 6800,
    breakfast: "eating",
    lunch: "skip",
    dinner: "skip",
    guestPlates: 0,
    lastReplyAt: "4:39 PM",
    billStatus: "sent",
  },
  {
    id: "t6",
    name: "Neel Desai",
    phone: "+91 94260 55901",
    roomId: "r103",
    roomNumber: "103",
    bedLabel: "Bed A",
    monthlyRent: 9500,
    breakfast: "skip",
    lunch: "eating",
    dinner: "eating",
    guestPlates: 0,
    lastReplyAt: "4:44 PM",
    billStatus: "pending",
  },
  {
    id: "t7",
    name: "Harshil Parmar",
    phone: "+91 98795 20411",
    roomId: "r201",
    roomNumber: "201",
    bedLabel: "Bed A",
    monthlyRent: 6200,
    breakfast: "eating",
    lunch: "eating",
    dinner: "pending",
    guestPlates: 0,
    lastReplyAt: "12:15 PM",
    billStatus: "pending",
  },
  {
    id: "t8",
    name: "Yashraj Jadeja",
    phone: "+91 99251 60982",
    roomId: "r201",
    roomNumber: "201",
    bedLabel: "Bed B",
    monthlyRent: 6200,
    breakfast: "eating",
    lunch: "eating",
    dinner: "eating",
    guestPlates: 2,
    lastReplyAt: "4:51 PM",
    billStatus: "paid",
  },
  {
    id: "t9",
    name: "Manav Trivedi",
    phone: "+91 97129 14803",
    roomId: "r201",
    roomNumber: "201",
    bedLabel: "Bed C",
    monthlyRent: 6200,
    breakfast: "skip",
    lunch: "skip",
    dinner: "skip",
    guestPlates: 0,
    lastReplyAt: "4:02 PM",
    billStatus: "sent",
  },
  {
    id: "t10",
    name: "Pranav Nair",
    phone: "+91 98244 71209",
    roomId: "r202",
    roomNumber: "202",
    bedLabel: "Bed A",
    monthlyRent: 8500,
    breakfast: "eating",
    lunch: "eating",
    dinner: "eating",
    guestPlates: 0,
    lastReplyAt: "4:30 PM",
    billStatus: "pending",
  },
  {
    id: "t11",
    name: "Kunal Rathod",
    phone: "+91 99780 65120",
    roomId: "r202",
    roomNumber: "202",
    bedLabel: "Bed B",
    monthlyRent: 8500,
    breakfast: "eating",
    lunch: "eating",
    dinner: "pending",
    guestPlates: 0,
    lastReplyAt: "11:40 AM",
    billStatus: "pending",
  },
  {
    id: "t12",
    name: "Vatsal Modi",
    phone: "+91 98980 90231",
    roomId: "r203",
    roomNumber: "203",
    bedLabel: "Bed A",
    monthlyRent: 7200,
    breakfast: "eating",
    lunch: "skip",
    dinner: "eating",
    guestPlates: 0,
    lastReplyAt: "4:48 PM",
    billStatus: "paid",
  },
];
