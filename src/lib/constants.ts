export const CITIES = [
  "Coimbatore",
  "Chennai",
  "Bangalore",
  "Madurai",
  "Tirupur",
  "Salem",
  "Erode",
  "Trichy",
] as const;

export const COMPANY_INFO = {
  name: "RETHANESH BUS SERVICE",
  shortName: "Rethanesh",
  tagline: "Travel with Comfort. Reach with Confidence.",
  motto: "Safe • Comfortable • On Time",
  badge: "Your Trusted Travel Partner",
  gstin: "33AABCR4829L1Z5",
  pan: "AABCR4829L",
  address: "42, Omni Bus Stand Road, Gandhipuram, Coimbatore, Tamil Nadu - 641012",
  phone: "+91 95855 69778",
  whatsapp: "919585569778",
  email: "info@rethaneshbusbooking.com",
  supportHours: "24/7 Customer & Fleet Support",
};

export const BUS_TYPE_LABELS: Record<string, string> = {
  AC_SLEEPER: "AC Sleeper (2+1)",
  AC_SEATER: "AC Seater (2+2)",
  NON_AC_SEATER: "Non-AC Seater (2+2)",
  AC_SEATER_SLEEPER: "AC Seater + Sleeper",
};

export const AMENITIES_META: Record<string, { label: string; icon: string }> = {
  AC: { label: "Climate AC", icon: "Snowflake" },
  WiFi: { label: "Free Wi-Fi", icon: "Wifi" },
  Charging: { label: "USB / Power Point", icon: "Zap" },
  Water: { label: "Mineral Water", icon: "Droplets" },
  Blanket: { label: "Fresh Blanket", icon: "BedDouble" },
  CCTV: { label: "CCTV Security", icon: "Camera" },
  GPS: { label: "Live GPS Tracking", icon: "MapPin" },
  ReadingLight: { label: "Reading Light", icon: "Sun" },
};

export const POPULAR_COUPONS = [
  { code: "RETHANESH10", label: "10% OFF up to ₹200" },
  { code: "FIRSTTRIP", label: "Flat ₹150 OFF on ₹800+" },
  { code: "FAMILY200", label: "Flat ₹200 OFF on ₹1,500+" },
];

export const SEAT_LOCK_MINUTES = 10;
export const MAX_SEATS_PER_BOOKING = 6;
