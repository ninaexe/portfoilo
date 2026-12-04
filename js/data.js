/* ============================================================
   NINA.EXE — all site content lives here.
   Edit this file to change text, projects, skills and links.
   Anything marked TODO is a placeholder.
   ============================================================ */
window.NINA = {
  name: "Nina",

  // TODO: role + description
  role: "Computer Science student // game developer",
  description:
    "I build games and software that sit somewhere between logic and art: worlds with their own rules, strange visuals, and projects that light up like circuits in the dark.",

  // Shown as tags in the hero
  interests: ["game development", "software development", "creative coding", "AI", "web"],

  // Optional: path to a photo (e.g. "img/nina.jpg"). It gets a red duotone + glitch.
  // Leave empty to show the chrome sigil instead.
  portrait: "",

  // TODO: about paragraphs
  about: [
    "Hi, I'm Nina. I study Computer Science and I like taking things apart to see how the current flows through them.",
    "I'm drawn to projects where engineering meets aesthetics: interfaces with personality, systems that feel alive, and code that is as tidy as the circuits it runs on.",
    "When I'm not building games, I'm playing them, paying close attention to level design, game feel, and the small details that make a world worth exploring.",
  ],

  // Little fake terminal next to "about"
  stats: {
    location: "Niš, Serbia", // TODO
    status: "studying + building",
    stack: "whatever the project needs",
    focus: "game development",
    mode: "dark // always",
  },

  // TODO: replace with real projects
  projects: [
    {
      title: "Project One",
      category: "01 / GAME DEVELOPMENT",
      description: "Short description of the project — what it does and why it exists.",
      technologies: ["JavaScript", "HTML", "CSS"],
      github: "https://github.com/",
      demo: "",
      image: "", // optional, e.g. "img/project1.png"
    },
    {
      title: "Project Two",
      category: "02 / MACHINE LEARNING",
      description: "Short description of the project — what it does and why it exists.",
      technologies: ["Python", "PyTorch"],
      github: "https://github.com/",
      demo: "",
      image: "",
    },
    {
      title: "Project Three",
      category: "03 / SOFTWARE DEVELOPMENT",
      description: "Short description of the project — what it does and why it exists.",
      technologies: ["C#", ".NET", "SQL"],
      github: "https://github.com/",
      demo: "",
      image: "",
    },
  ],

  // TODO: adjust skills
  skills: [
    { title: "Languages", items: ["C", "C++", "C#", "Java", "Python", "JavaScript", "SQL"] },
    { title: "Frameworks & tools", items: [".NET", "React", "Node.js", "Git", "Figma"] },
    { title: "Systems & platforms", items: ["Linux", "Windows", "Docker"] },
    { title: "Areas of interest", items: ["Game development", "Game design", "AI / ML", "UI / UX"] },
  ],

  // status: "completed" | "in-progress" | "planned"
  certifications: [
    { title: "Certification name", issuer: "Issuer", category: "Category", status: "completed", year: 2025, url: "" },
    { title: "Certification name", issuer: "Issuer", category: "Category", status: "in-progress", year: 2026, url: "" },
  ],

  // TODO: real links
  contact: [
    { label: "GitHub", href: "https://github.com/" },
    { label: "LinkedIn", href: "https://www.linkedin.com/" },
    { label: "ninaexedev@gmail.com", href: "mailto:ninaexedev@gmail.com" },
  ],
};
