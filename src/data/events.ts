export interface Event {
  id: string;
  title: string;
  category: string;
  date: string;
  deadline: string;
  venue: string;
  image: string;
  description: string;
  detailedDescription: string;
  organizer: string;
  department: string;
  coeRef: string;
  seats: number;
  registered: number;
  fee: number; // Entry fee in INR (₹). 0 = Free Entry
  allowExternalColleges?: boolean; // True for Spardha & Cultural events
  whatsappUrl?: string; // Appears after registration
  teamSize?: string;
  prizePool?: string;
  formUrl: string;
  tags: string[];
}

export const events: Event[] = [
  {
    id: "1",
    title: "Byte Battles 3.0 (24 Hours Hackathon)",
    category: "Technical",
    date: "November 24, 2026",
    deadline: "November 20, 2026",
    venue: "Main Auditorium & Block A Labs, CMRIT",
    image: "https://images.unsplash.com/photo-1504384308090-c894fdcc538d?w=900",
    description: "CMRIT's flagship 24-hour coding marathon by T&P Dept & Coding Clubs.",
    detailedDescription:
      "Byte Battles 3.0 brings together top student builders at CMRIT for a relentless 24-hour hackathon listed in the Odd Sem 2026–27 Calendar of Events. Compete in tracks across Agentic AI, FinTech, HealthTech, and Smart Campus. Includes overnight mentorship, midnight snacks, and internship fast-tracks.",
    organizer: "Training & Placement Dept, CMRIT",
    department: "CSE / ISE / AIML",
    coeRef: "CoE Odd Sem · 24.11.26",
    seats: 240,
    registered: 186,
    fee: 250,
    allowExternalColleges: false,
    whatsappUrl: "https://chat.whatsapp.com/CMRITByteBattles3Official",
    teamSize: "2–4 Members",
    prizePool: "₹75,000 + Internships",
    tags: ["Hackathon", "24 Hours", "CMRIT Only"],
    formUrl: "https://forms.gle/PYgY2chrFMb9uGPZ8",
  },
  {
    id: "2",
    title: "STUDENT's AURA'26 Cultural Fest",
    category: "Cultural",
    date: "October 08, 2026",
    deadline: "October 04, 2026",
    venue: "CMRIT Open Air Amphitheatre & Ground",
    image: "https://images.unsplash.com/photo-1492684223066-81342ee5ff30?w=900",
    description: "Inter-Collegiate Cultural Fest celebrating music, dance, fashion & drama.",
    detailedDescription:
      "STUDENT's AURA'26 is CMRIT's grand annual cultural extravaganza scheduled in the Official Calendar of Events. Open to both CMRIT and external college students across Bengaluru! Participate in Battle of Bands, Group Choreography, Classical Solo, Street Play, and Stand-up Comedy.",
    organizer: "Student Cultural Committee, CMRIT",
    department: "All UG & PG Departments",
    coeRef: "CoE Odd Sem · 08.10.26",
    seats: 600,
    registered: 468,
    fee: 150,
    allowExternalColleges: true,
    whatsappUrl: "https://chat.whatsapp.com/CMRITAura26CulturalFest",
    teamSize: "Solo / Group",
    prizePool: "₹50,000 + Rolling Trophy",
    tags: ["AURA 26", "Cultural Fest", "All Colleges Open"],
    formUrl: "https://forms.gle/xfv9vQzfRfNCCVbG7",
  },
  {
    id: "3",
    title: "LLMOps & Agentic AI Workshop",
    category: "Workshop",
    date: "August 17, 2026",
    deadline: "August 14, 2026",
    venue: "CSE Block, AI & XAI Innovation Lab",
    image: "https://images.unsplash.com/photo-1531482615713-2afd69097998?w=900",
    description: "5-day hands-on workshop building and deploying enterprise Agentic AI apps.",
    detailedDescription:
      "Hosted by the Department of CSE & CoE-XAI, this intensive hands-on workshop walks students through LLM fine-tuning, RAG pipelines, multi-agent orchestration, and production deployment. Official CMRIT E-Certificate & IEEE credit points provided upon completion.",
    organizer: "CSE Dept & CoE-XAI, CMRIT",
    department: "CSE & AIML",
    coeRef: "CoE Odd Sem · 17.08.26",
    seats: 80,
    registered: 69,
    fee: 199,
    allowExternalColleges: false,
    whatsappUrl: "https://chat.whatsapp.com/CMRITLLMOpsWorkshop26",
    teamSize: "Individual",
    prizePool: "Verified CoE Certificate",
    tags: ["Agentic AI", "LLMOps", "CMRIT Only"],
    formUrl: "https://forms.gle/MPnTJVWkFmRAkE9L6",
  },
  {
    id: "4",
    title: "SPARDHA'26 Inter-Collegiate Sports Fest",
    category: "Sports",
    date: "October 07, 2026",
    deadline: "October 01, 2026",
    venue: "CMRIT Sports Complex & Main Ground",
    image: "https://images.unsplash.com/photo-1461896836934-ffe607ba8211?w=900",
    description: "3-day State Level Inter-Collegiate Sports Championship — Open to All Colleges!",
    detailedDescription:
      "SPARDHA'26 unites athletes from engineering colleges across Karnataka (including SMVIT, RVCE, BMSCE, MSRIT & CMRIT) at CMRIT Bengaluru. Tournaments include Cricket, Football, Basketball 3x3, Volleyball, Badminton, Chess, and Track Athletics. Registration fee includes jersey bib, hydration kits, and officiating.",
    organizer: "Department of Physical Education, CMRIT",
    department: "Sports & Athletics Cell",
    coeRef: "CoE Odd Sem · 07–09.10.26",
    seats: 350,
    registered: 244,
    fee: 300,
    allowExternalColleges: true,
    whatsappUrl: "https://chat.whatsapp.com/CMRITSpardha26SportsFest",
    teamSize: "Individual / Squad",
    prizePool: "Championship Trophies & Medals",
    tags: ["SPARDHA 26", "Inter-College", "All Colleges Open"],
    formUrl: "https://forms.gle/YKSxTsJffi9Wow4a8",
  },
  {
    id: "5",
    title: "TEDx-CMRIT: Ideas That Move Us",
    category: "Cultural",
    date: "September 16, 2026",
    deadline: "September 12, 2026",
    venue: "CMRIT Main Auditorium, AECS Layout",
    image: "https://images.unsplash.com/photo-1556761175-b413da4baf72?w=900",
    description: "Independently organized TEDx conference featuring visionaries & founders.",
    detailedDescription:
      "TEDx-CMRIT brings together technologists, artists, entrepreneurs, and researchers on one iconic red-dot stage. Open to CMRIT and visiting college delegates. Receives curated TEDx merchandise kits, networking lunch passes, and exclusive Q&A access.",
    organizer: "TEDx CMRIT Student Organizing Team",
    department: "Institute Wide",
    coeRef: "CoE Odd Sem · 16.09.26",
    seats: 250,
    registered: 215,
    fee: 499,
    allowExternalColleges: true,
    whatsappUrl: "https://chat.whatsapp.com/CMRTTEDx2026Delegates",
    teamSize: "Individual Delegate",
    prizePool: "Delegate Kit + Refreshments",
    tags: ["TEDx", "Cultural & Talks", "All Colleges Open"],
    formUrl: "https://forms.gle/PYgY2chrFMb9uGPZ8",
  },
  {
    id: "6",
    title: "Texplore-2026 Tech & Hardware Expo",
    category: "Technical",
    date: "November 14, 2026",
    deadline: "November 10, 2026",
    venue: "Block A Quadrangle & ECE Innovation Hub",
    image: "https://images.unsplash.com/photo-1518770660439-4636190af475?w=900",
    description: "Annual hardware, robotics, IoT & IEEE prototype showcase — Free Entry.",
    detailedDescription:
      "Organized jointly by I&E-ECE and IEEE Student Branch CMRIT, Texplore-2026 lets CMRIT student inventors exhibit working prototypes in IoT, Embedded Systems, Assistive Tech, and Green Energy. Entry and stall registration are completely free for CMRIT students.",
    organizer: "I&E-ECE & IEEE SB CMRIT",
    department: "ECE / EEE / Makerspace",
    coeRef: "CoE Odd Sem · 14.11.26",
    seats: 150,
    registered: 92,
    fee: 0,
    allowExternalColleges: false,
    whatsappUrl: "https://chat.whatsapp.com/CMRITTexplore2026IEEE",
    teamSize: "1–4 Members",
    prizePool: "₹25,000 Innovation Grant",
    tags: ["IEEE SB", "IoT & Robotics", "CMRIT Only"],
    formUrl: "https://forms.gle/xfv9vQzfRfNCCVbG7",
  },
  {
    id: "7",
    title: "Hack-a-Matrix (Applied Math & AI Hackathon)",
    category: "Technical",
    date: "September 16, 2026",
    deadline: "September 13, 2026",
    venue: "Seminar Hall 2, Academic Block",
    image: "https://images.unsplash.com/photo-1526374965328-7f61d4dc18c5?w=900",
    description: "Solve algorithmic modeling, optimization & data science puzzles.",
    detailedDescription:
      "Conducted by the Science Club & Department of Mathematics, Hack-a-Matrix challenges CMRIT teams to apply linear algebra, probability, and ML modeling to real-world urban traffic & sustainability datasets.",
    organizer: "Science Club — Dept. of Mathematics",
    department: "Basic Sciences & CSE",
    coeRef: "CoE Odd Sem · 16.09.26",
    seats: 120,
    registered: 78,
    fee: 100,
    allowExternalColleges: false,
    whatsappUrl: "https://chat.whatsapp.com/CMRITHackAMatrix26",
    teamSize: "2–3 Members",
    prizePool: "₹15,000 + Certificates",
    tags: ["Data Science", "Algorithms", "CMRIT Only"],
    formUrl: "https://forms.gle/MPnTJVWkFmRAkE9L6",
  },
  {
    id: "8",
    title: "Code Sprint — Competitive Coding",
    category: "Technical",
    date: "September 16, 2026",
    deadline: "September 14, 2026",
    venue: "Central Computing Lab, Block B",
    image: "https://images.unsplash.com/photo-1515879218367-8466d910aaa4?w=900",
    description: "Fast-paced ICPC-style DSA coding sprint by CodeChef CMRIT Chapter.",
    detailedDescription:
      "Sharpen your placement readiness in a 3-hour timed competitive programming contest covering Dynamic Programming, Graphs, and Greedy Algorithms. Free registration for all CMRIT students across semesters.",
    organizer: "CodeChef CMRIT Campus Chapter",
    department: "CSE / ISE / MCA",
    coeRef: "CoE Odd Sem · 16.09.26",
    seats: 160,
    registered: 118,
    fee: 0,
    allowExternalColleges: false,
    whatsappUrl: "https://chat.whatsapp.com/CMRITCodeSprint26",
    teamSize: "Individual",
    prizePool: "CodeChef Laddus + Placement Prep",
    tags: ["DSA", "Competitive Coding", "CMRIT Only"],
    formUrl: "https://forms.gle/YKSxTsJffi9Wow4a8",
  },
];

export function isOpenToExternalColleges(event: Pick<Event, "category" | "allowExternalColleges" | "title">): boolean {
  if (typeof event.allowExternalColleges === "boolean") {
    return event.allowExternalColleges;
  }
  const cat = event.category.toLowerCase();
  const title = event.title.toLowerCase();
  return cat === "sports" || cat === "cultural" || title.includes("spardha") || title.includes("aura");
}
