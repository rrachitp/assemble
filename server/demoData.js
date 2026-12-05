// Builds optional demo data with fictional people (any resemblance to real persons is coincidental).
// A fixed random seed means every `npm run seed:demo` produces exactly the same data and demo accounts.

const NAMES = [
  "Aanya Kapoor",
  "Kabir Sethi",
  "Meera Joshi",
  "Arjun Rao",
  "Zara Khan",
  "Ishaan Verma",
  "Diya Menon",
  "Vihaan Shah",
  "Riya Das",
  "Aditya Nair",
  "Sara Thomas",
  "Nikhil Bose",
  "Tara Iyer",
  "Omar Siddiqui",
  "Leela Pillai",
  "Rohan Malhotra",
  "Anika Reddy",
  "Dev Chatterjee",
  "Maya Fernandes",
  "Kunal Bhatt",
  "Nisha Gill",
  "Arnav Kulkarni",
  "Ira Saxena",
  "Yash Agarwal",
  "Pooja Narang",
  "Samar Qureshi",
  "Elena DSouza",
  "Kiran Dutta",
  "Neel Banerjee",
  "Ananya Bhatia",
  "Farhan Ali",
  "Gauri Deshpande",
  "Jai Sood",
  "Lavanya Krishnan",
  "Manav Tiwari",
  "Naina Arora",
  "Parth Mehra",
  "Rhea Sinha",
  "Trisha Paul",
  "Zubin Mistry",
];

const SKILLS = {
  "Frontend Developer": ["React", "JavaScript", "TypeScript", "HTML", "CSS", "Tailwind CSS", "Next.js"],
  "Backend Developer": ["Node.js", "Express", "MongoDB", "MySQL", "Java", "Spring Boot", "PostgreSQL"],
  "Full Stack Developer": ["React", "Node.js", "Express", "MongoDB", "TypeScript", "Next.js"],
  "UI/UX Designer": ["Figma", "Adobe XD", "Canva", "User Research", "Prototyping"],
  "AI/ML Developer": ["Python", "TensorFlow", "PyTorch", "Scikit-learn", "Pandas", "OpenCV", "LangChain"],
  "Data Analyst": ["Python", "SQL", "Pandas", "Excel", "Power BI", "Tableau"],
  "Cloud/DevOps Engineer": ["Docker", "AWS", "Linux", "Kubernetes", "Git", "Azure"],
};
const ROLES = Object.keys(SKILLS);
const ROLE_WEIGHTS = [18, 16, 18, 10, 16, 12, 8];
const DOMAINS = ["AI/ML", "Web", "FinTech", "HealthTech", "EdTech", "Cybersecurity", "IoT"];
const DOMAIN_WEIGHTS = [26, 26, 12, 10, 12, 8, 6];
const COLLEGES = ["Demo Institute of Technology", "Example College of Engineering", "Sample University"];
const AREAS = ["Andheri", "Borivali", "Thane", "Dadar", "Navi Mumbai", "Kandivali", "Malad", "Vile Parle", "Ghatkopar", "Kalyan", "Mira Road", "Chembur", "Bandra", "Vasai"];
const BIOS = {
  "Frontend Developer": ["I like turning designs into fast, clean interfaces.", "Mostly React; I care about the small UI details.", "Frontend first, learning a bit of backend on the side."],
  "Backend Developer": ["APIs, databases and keeping things running.", "I enjoy designing data models and REST APIs.", "Backend developer who likes clean, tested code."],
  "Full Stack Developer": ["Happy anywhere between the database and the browser.", "I build complete features end to end.", "Full stack with React and Node, always shipping something."],
  "UI/UX Designer": ["I design simple flows for real users.", "Wireframes, prototypes and a lot of user feedback.", "Designer who can also hand over clean specs to developers."],
  "AI/ML Developer": ["Interested in machine learning and applied AI.", "I like training models and seeing them used in real apps.", "Exploring computer vision and NLP projects."],
  "Data Analyst": ["I turn messy data into clear dashboards.", "SQL, Python and charts that answer real questions.", "Data analysis and visual storytelling."],
  "Cloud/DevOps Engineer": ["Deployments, containers and CI pipelines.", "I make sure the app actually runs in production.", "Cloud and DevOps, mostly AWS and Docker."],
};
const COMMENTS = [
  "Great teammate, always delivered on time.", "Explained ideas clearly and kept everyone updated.", "Picked up new tools very quickly.",
  "Solid work on their part of the project.", "Helped others whenever someone got stuck.", "Calm under pressure during the final hours.",
  "Good work overall; could share progress a little more often.", "Reliable and easy to work with.", "Brought creative ideas to the team.",
  "Did a lot of the heavy lifting on the demo day.",
];
const TEAM_NAMES = ["Byte Brigade", "Null Pointers", "Stack Overflowers", "Code Crafters", "Pixel Pioneers", "Debug Squad",
  "Neural Ninjas", "Cloud Nine", "Data Drifters", "Logic Lords", "Async Avengers", "Query Queens", "Hack Pack", "Bit Benders", "Kernel Krew"];
const TEAM_IDEAS = ["A campus lost-and-found app with image matching.", "An AI study planner built from your timetable.",
  "A UPI expense splitter for hostel roommates.", "A symptom checker for rural clinics.", "Flashcards generated from lecture notes.",
  "A phishing-link detector browser extension.", "Air-quality sensors for housing societies.", "A peer tutoring marketplace for juniors.",
  "Smart parking slots with live availability.", "A mental health check-in bot for students.", "A credit-score explainer for first-time borrowers.",
  "An accessible reader for visually impaired students.", "Hospital bed availability dashboard.", "Bus arrival predictions for city routes.",
  "Fraud alerts for small online shops."];

function mulberry32(seed) {
  return function () {
    seed |= 0; seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function buildSeed(now = Date.now()) {
  const rnd = mulberry32(20262027);
  const int = (a, b) => a + Math.floor(rnd() * (b - a + 1));
  const pick = (arr) => arr[Math.floor(rnd() * arr.length)];
  const weighted = (items, weights) => {
    let r = rnd() * weights.reduce((a, b) => a + b, 0);
    for (let i = 0; i < items.length; i++) if ((r -= weights[i]) < 0) return items[i];
    return items[items.length - 1];
  };
  const shuffle = (arr) => {
    const a = [...arr];
    for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
    return a;
  };
  const sample = (arr, n) => shuffle(arr).slice(0, n);
  const day = 864e5;
  const inDays = (n) => new Date(now + n * day);

  // ---- Students ----
  const students = NAMES.map((full) => {
    const parts = full.split(" ");
    const name = parts.length > 2 ? parts[0] + " " + parts[parts.length - 1] : full;
    const email = name.toLowerCase().replace(/[^a-z ]/g, "").split(" ").join(".") + "@example.com";
    const primary = weighted(ROLES, ROLE_WEIGHTS);
    const roles = rnd() < 0.3 ? [primary, pick(ROLES.filter((r) => r !== primary))] : [primary];
    const pool = [...new Set(roles.flatMap((r) => SKILLS[r]))];
    const domains = [];
    const nDomains = weighted([1, 2, 3], [30, 50, 20]);
    while (domains.length < nDomains) { const d = weighted(DOMAINS, DOMAIN_WEIGHTS); if (!domains.includes(d)) domains.push(d); }
    return {
      name, email, college: pick(COLLEGES), courseYear: pick(["BE 2", "BE 3", "BE 4", "MCA 1", "MCA 2", "BSc IT 3"]), location: pick(AREAS),
      roles, skills: sample(pool, Math.min(pool.length, int(3, 5))), domains,
      experience: weighted(["Beginner", "Intermediate", "Advanced"], [35, 45, 20]),
      available: rnd() < 0.85, bio: pick(BIOS[primary]),
    };
  });
  const emails = new Set(students.map((s) => s.email));
  if (emails.size !== students.length) throw new Error("Duplicate demo emails");

  // ---- Hackathons ----
  const hackathons = {
    ai: { name: "AI Innovation Challenge", description: "Build AI-powered solutions in 36 hours.", domain: "AI/ML", mode: "Online", startDate: inDays(20), endDate: inDays(22), deadline: inDays(10), minTeam: 2, maxTeam: 5, prize: "Rs 1,00,000", link: "https://devfolio.co/hackathons" },
    fintech: { name: "FinTech Hack", description: "Solve payment and banking problems.", domain: "FinTech", mode: "Offline", startDate: inDays(40), endDate: inDays(41), deadline: inDays(30), minTeam: 2, maxTeam: 4, prize: "Rs 50,000", link: "https://unstop.com/hackathons" },
    health: { name: "HealthTech Innovate", description: "Build digital health tools for patients, hospitals and wellness.", domain: "HealthTech", mode: "Online", startDate: inDays(25), endDate: inDays(27), deadline: inDays(5), minTeam: 2, maxTeam: 4, prize: "Rs 75,000", link: "https://devfolio.co/hackathons" },
    edtech: { name: "EdTech Builders Summit", description: "Create tools that make learning easier and more accessible.", domain: "EdTech", mode: "Offline", startDate: inDays(35), endDate: inDays(36), deadline: inDays(25), minTeam: 2, maxTeam: 5, prize: "Rs 60,000", link: "https://unstop.com/hackathons" },
    cyber: { name: "CyberShield Hackathon", description: "Secure apps, find vulnerabilities and defend systems.", domain: "Cybersecurity", mode: "Online", startDate: inDays(50), endDate: inDays(52), deadline: inDays(40), minTeam: 1, maxTeam: 4, prize: "Rs 80,000", link: "https://www.hackerearth.com/challenges/hackathon/" },
    iot: { name: "IoT Smart City Challenge", description: "Design connected-device solutions for smarter cities.", domain: "IoT", mode: "Offline", startDate: inDays(60), endDate: inDays(62), deadline: inDays(45), minTeam: 3, maxTeam: 5, prize: "Rs 1,20,000", link: "https://devpost.com/hackathons" },
    week: { name: "Global AI Hack Week", description: "A week-long online sprint to ship an AI-powered product.", domain: "AI/ML", mode: "Online", startDate: inDays(-2), endDate: inDays(5), deadline: inDays(-4), minTeam: 1, maxTeam: 4, prize: "$2,000", link: "https://mlh.io" },
    wizards: { name: "Web Wizards 2026", description: "Creative web apps hackathon.", domain: "Web", mode: "Online", startDate: inDays(-10), endDate: inDays(-8), deadline: inDays(-15), minTeam: 1, maxTeam: 4, prize: "Goodies", link: "https://devpost.com/hackathons" },
    sprint: { name: "Mumbai Code Sprint 2026", description: "A 24-hour city-wide sprint on civic and campus problems.", domain: "Web", mode: "Offline", startDate: inDays(-40), endDate: inDays(-39), deadline: inDays(-46), minTeam: 2, maxTeam: 4, prize: "Rs 40,000", link: "https://unstop.com/hackathons" },
  };

  // ---- Demo accounts: picked at random (but the same every time) ----
  const order = shuffle(students.map((_, i) => i));
  const [pastLeader, currentLeader, member] = order;
  // the newcomer's role must be one the current leader's team still needs
  const newcomer = order.slice(3).find((i) => !students[currentLeader].roles.includes(students[i].roles[0]));
  const rest = order.filter((i) => ![pastLeader, currentLeader, member, newcomer].includes(i));

  // ---- Teams ----
  const teams = [];
  const inHackathon = {};
  Object.keys(hackathons).forEach((k) => (inHackathon[k] = new Set()));
  const names = shuffle(TEAM_NAMES);
  const ideas = shuffle(TEAM_IDEAS);
  const free = (hk, banned = []) => rest.filter((i) => !inHackathon[hk].has(i) && !banned.includes(i));

  function makeTeam({ hk, size, count, leader, forced = [], missing = [], isPublic = true, banned = [] }) {
    const members = [leader, ...forced];
    // people who would fill a "missing" position are left out, so it stays open
    const candidates = shuffle(free(hk, [...members, ...banned])).filter((i) => !students[i].roles.some((r) => missing.includes(r)));
    while (members.length < count) members.push(candidates.shift());
    const used = [];
    const memberRows = members.map((u) => {
      const role = students[u].roles.find((r) => !used.includes(r)) || students[u].roles[0];
      used.push(role);
      inHackathon[hk].add(u);
      return { user: u, role };
    });
    const positions = [...used];
    for (const r of missing) if (positions.length < size && !positions.includes(r)) positions.push(r);
    while (positions.length < Math.min(size, count + 2)) {
      const r = pick(ROLES);
      if (!positions.includes(r)) positions.push(r);
    }
    const requiredSkills = [...new Set(positions.map((p) => pick(SKILLS[p])))].slice(0, 4);
    const team = { key: "T" + teams.length, name: names[teams.length], description: ideas[teams.length], hk, maxSize: size, leader, members: memberRows, positions, requiredSkills, isPublic };
    teams.push(team);
    return team;
  }

  // Past teams (hackathons already over) - their members have reviewed each other
  const p1 = makeTeam({ hk: "wizards", size: 4, count: 3, leader: pastLeader });
  const p2 = makeTeam({ hk: "wizards", size: 3, count: 3, leader: rest[0], forced: [member] });
  const p3 = makeTeam({ hk: "wizards", size: 4, count: 4, leader: rest[1] });
  const p4 = makeTeam({ hk: "sprint", size: 3, count: 3, leader: rest[2], forced: [member] });
  const p5 = makeTeam({ hk: "sprint", size: 4, count: 3, leader: rest[3] });

  // Current teams: the newcomer and the past leader stay free so the demo can show joining
  const keepFree = [newcomer, pastLeader];
  const missingForNewcomer = students[newcomer].roles[0];
  const c1 = makeTeam({ hk: "ai", size: 4, count: 2, leader: currentLeader, missing: [missingForNewcomer], banned: keepFree });
  const c2 = makeTeam({ hk: "health", size: 4, count: 3, leader: rest[4], forced: [member], banned: keepFree });
  const free2 = (hk) => shuffle(free(hk, [...keepFree, member, currentLeader]));
  makeTeam({ hk: "ai", size: 3, count: 3, leader: free2("ai")[0], banned: [...keepFree, member] });
  const c4 = makeTeam({ hk: "ai", size: 5, count: 2, leader: free2("ai")[0], banned: [...keepFree, member] });
  const c5 = makeTeam({ hk: "fintech", size: 4, count: 2, leader: free2("fintech")[0], banned: [...keepFree, member] });
  const c6 = makeTeam({ hk: "fintech", size: 2, count: 2, leader: free2("fintech")[0], banned: [...keepFree, member] });
  makeTeam({ hk: "health", size: 3, count: 1, leader: free2("health")[0], banned: [...keepFree, member] });
  makeTeam({ hk: "edtech", size: 4, count: 3, leader: free2("edtech")[0], banned: [...keepFree, member] });
  const c9 = makeTeam({ hk: "cyber", size: 3, count: 2, leader: free2("cyber")[0], banned: [...keepFree, member] });
  makeTeam({ hk: "iot", size: 5, count: 3, leader: free2("iot")[0], banned: [...keepFree, member], isPublic: false });

  // ---- Requests and invitations ----
  const requests = [];
  const isFree = (hk, u) => !inHackathon[hk].has(u);
  // a free student for that hackathon, preferring someone who actually has the role
  const nextFree = (hk, role, banned = []) => {
    const list = shuffle(free(hk, [...banned, ...keepFree, member, currentLeader]));
    return list.find((i) => students[i].roles.includes(role)) ?? list[0];
  };
  const openRole = (t) => t.positions.find((p) => !t.members.some((m) => m.role === p)) || t.positions[0];

  // someone asks to join the current leader's team (shows the leader's red badge)
  const askRole = openRole({ ...c1, positions: c1.positions.filter((p) => p !== missingForNewcomer) });
  const asker = nextFree("ai", askRole);
  requests.push({ team: c1.key, user: asker, type: "join", role: askRole, message: "I'd love to help with this idea, I have built something similar before.", status: "pending" });
  // the current leader has invited the newcomer
  requests.push({ team: c1.key, user: newcomer, type: "invite", invitedBy: currentLeader, role: missingForNewcomer, message: "Your profile fits the role we are missing. Want to join us?", status: "pending" });
  // more activity so other pages are not empty
  requests.push({ team: c2.key, user: nextFree("health", openRole(c2), [asker]), type: "join", role: openRole(c2), message: "I can take this role and help with testing.", status: "pending" });
  requests.push({ team: c4.key, user: nextFree("ai", openRole(c4), [asker]), type: "join", role: openRole(c4), message: "Interested in this project.", status: "pending" });
  requests.push({ team: c5.key, user: nextFree("fintech", openRole(c5)), type: "invite", invitedBy: c5.leader, role: openRole(c5), message: "We need one more person for FinTech Hack.", status: "pending" });
  requests.push({ team: c9.key, user: nextFree("cyber", openRole(c9)), type: "join", role: openRole(c9), message: "Security is my favourite topic.", status: "rejected" });
  requests.push({ team: c6.key, user: c6.members[1].user, type: "join", role: c6.members[1].role, message: "Count me in!", status: "accepted" });
  requests.forEach((r) => { if (r.status === "pending" && !isFree(teams.find((t) => t.key === r.team).hk, r.user)) throw new Error("Request for a member"); });

  // ---- Reviews for past teams (the past leader has not rated anyone yet) ----
  const reviews = [];
  [p1, p2, p3, p4, p5].forEach((t) => {
    t.members.forEach((a) => t.members.forEach((b) => {
      if (a.user === b.user || a.user === pastLeader) return;
      const mustRate = b.user === pastLeader || b.user === member;
      if (!mustRate && rnd() > 0.8) return;
      reviews.push({
        team: t.key, hk: t.hk, reviewer: a.user, reviewee: b.user,
        rating: weighted([5, 4, 3], [45, 40, 15]), comment: rnd() < 0.75 ? pick(COMMENTS) : "",
      });
    }));
  });

  const demo = [
    { label: "Leader, past team (rate teammates)", ...pick2(pastLeader) },
    { label: "Leader, current team", ...pick2(currentLeader) },
    { label: "Team member with reviews", ...pick2(member) },
    { label: "New student (has an invite)", ...pick2(newcomer) },
  ];
  function pick2(i) { return { name: students[i].name, email: students[i].email }; }

  return { students, hackathons, teams, requests, reviews, demo, people: { pastLeader, currentLeader, member, newcomer } };
}

module.exports = { buildSeed, NAMES };
