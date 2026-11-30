export type Feature = {
  title: string
  description: string
  icon: string
  accent: "primary" | "tertiary" | "neutral"
  footer: string
}

export const features: Feature[] = [
  {
    title: "Global Consortia Database",
    description:
      "Explore curated, verified catalogues including Erasmus Mundus (EMJM), DAAD, Commonwealth, Chevening, and CSC across 50+ countries.",
    icon: "public",
    accent: "primary",
    footer: "500+ Official Portals",
  },
  {
    title: "AI Transcript Matching",
    description:
      "Instant OCR extraction of your university courses, credits, and syllabus to map ECTS equivalence without guesswork.",
    icon: "document_scanner",
    accent: "tertiary",
    footer: "Direct PDF Parsing",
  },
  {
    title: "Transparent Prerequisite Audit",
    description:
      "Know prerequisite gaps before spending months on application fees. Distinguish mandatory credits from recommended coursework.",
    icon: "fact_check",
    accent: "neutral",
    footer: "Zero False Claims",
  },
  {
    title: "Direct Dossier Builder",
    description:
      "Securely compile your SOPs, CV, and letters of recommendation in an encrypted vault with synchronized deadline reminders.",
    icon: "folder_shared",
    accent: "primary",
    footer: "Client-side Encrypted",
  },
]

export type Step = {
  number: string
  title: string
  description: string
}

export const steps: Step[] = [
  {
    number: "01",
    title: "Create your academic profile",
    description:
      "Add your completed Bachelor's degree, grading scale, language proficiencies and the countries or fields you are targeting.",
  },
  {
    number: "02",
    title: "Get matched instantly",
    description:
      "The matching engine filters the programme catalogue to surface scholarships that fit your verified background.",
  },
  {
    number: "03",
    title: "Explore requirements",
    description:
      "Read consortium requirements, course prerequisites and credit equivalences before you commit to an application.",
  },
  {
    number: "04",
    title: "Apply with confidence",
    description:
      "Organise your documents, track deadlines and keep every application moving from shortlist to submission.",
  },
]

export type University = {
  name: string
  country: string
  mark: string
  focus: string
  note: string
}

// Sample data only — clearly labelled in the UI, not live university records.
export const universities: University[] = [
  {
    name: "Technical University of Munich",
    country: "Germany",
    mark: "TUM",
    focus: "Engineering & Computer Science",
    note: "Sample data",
  },
  {
    name: "KU Leuven",
    country: "Belgium",
    mark: "KUL",
    focus: "Data Science & AI",
    note: "Sample data",
  },
  {
    name: "University of Helsinki",
    country: "Finland",
    mark: "UH",
    focus: "Environmental Sciences",
    note: "Sample data",
  },
  {
    name: "Delft University of Technology",
    country: "Netherlands",
    mark: "TU",
    focus: "Sustainable Systems",
    note: "Sample data",
  },
]

export type Testimonial = {
  quote: string
  name: string
  role: string
  initials: string
  highlighted: string
}

// Placeholder content — not a real applicant or verified success story.
export const testimonial: Testimonial = {
  quote:
    "Conflicting university requirements used to take weeks to compare. ScholarPath's transcript matcher put the exact credit equivalences in one place so I could focus on the programmes that actually fit.",
  highlighted: "in one place",
  initials: "SP",
  name: "Placeholder Scholar",
  role: "Sample testimonial",
}

export type Stat = { value: number; suffix: string; label: string }

// Design stats ribbon. Values are the design's marketing figures.
export const stats: Stat[] = [
  { value: 10000, suffix: "+", label: "Master's Programs Listed" },
  { value: 500, suffix: "+", label: "Partner Universities" },
  { value: 50, suffix: "+", label: "Countries Covered" },
  { value: 98, suffix: "%", label: "Acceptance Feasibility Accuracy" },
]

export type QuickFilter = { label: string; icon: string }

export const quickFilters: QuickFilter[] = [
  { label: "Computer Science & AI", icon: "bolt" },
  { label: "Erasmus Mundus", icon: "public" },
  { label: "DAAD Helmut-Schmidt", icon: "school" },
  { label: "Fully Funded + Monthly Stipend", icon: "payments" },
  { label: "No Tuition Fee", icon: "sell" },
  { label: "IELTS Waiver (MOI)", icon: "language" },
]

export type ProgrammeRow = { label: string; value: string; tone?: "tertiary" | "strong" }

export type Programme = {
  name: string
  flag: string
  badge: string
  funded: string
  location: string
  rows: ProgrammeRow[]
  deadline: string
}

// Sample programme data only — not verified live records. Deadlines are illustrative.
export const programmes: Programme[] = [
  {
    name: "Erasmus Mundus (EMJM)",
    flag: "🇪🇺",
    badge: "EMJM Matrix",
    funded: "Fully Funded",
    location: "Multiple EU Countries · Joint Masters",
    rows: [
      { label: "Stipend", value: "€1,400 / mo", tone: "strong" },
      { label: "Tuition", value: "100% Waived", tone: "tertiary" },
      { label: "Mobility", value: "2+ European Univs", tone: "strong" },
      { label: "Min GPA / ECTS", value: "3.0+ / 180 ECTS" },
    ],
    deadline: "Jan 15, 2027",
  },
  {
    name: "DAAD Helmut-Schmidt",
    flag: "🇩🇪",
    badge: "DAAD PPGG",
    funded: "Fully Funded",
    location: "Germany · Public Policy & Law",
    rows: [
      { label: "Stipend", value: "€934 / mo + Rent", tone: "strong" },
      { label: "Tuition", value: "Tuition-Free (DE)", tone: "tertiary" },
      { label: "Language", value: "English-Taught", tone: "strong" },
      { label: "Experience", value: "Relevant NGO/Gov" },
    ],
    deadline: "Jul 31, 2026",
  },
  {
    name: "Commonwealth Master's",
    flag: "🇬🇧",
    badge: "CSC UK",
    funded: "Fully Funded",
    location: "UK · Top-Tier Research Universities",
    rows: [
      { label: "Stipend", value: "£1,347 / mo", tone: "strong" },
      { label: "Airfare", value: "Return Flights Incl.", tone: "tertiary" },
      { label: "Tuition", value: "100% Covered", tone: "strong" },
      { label: "Eligible", value: "Commonwealth Citizen" },
    ],
    deadline: "Oct 17, 2026",
  },
  {
    name: "KAUST STEM Fellowships",
    flag: "🇸🇦",
    badge: "KAUST STEM",
    funded: "Fully Funded",
    location: "Saudi Arabia · Cutting-edge Research",
    rows: [
      { label: "Stipend", value: "$20k–$30k / yr", tone: "strong" },
      { label: "Housing", value: "Free Campus Villa", tone: "tertiary" },
      { label: "Tuition", value: "100% Free", tone: "strong" },
      { label: "Relocation", value: "Flight + Medical Incl." },
    ],
    deadline: "Jan 15, 2027",
  },
]