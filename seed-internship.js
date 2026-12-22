const { MongoClient } = require("mongodb");

const MONGO_URL = "mongodb://127.0.0.1:27017";
const DB_NAME = "NEXTSTEP_ENGINEER";

const companies = [
  {
    company: "Microsoft",
    link: "https://careers.microsoft.com/v2/global/en/universityinternship"
  },
  {
    company: "Amazon",
    link: "https://www.amazon.jobs/content/en/career-programs/university/internships-for-students"
  },
  {
    company: "IBM",
    link: "https://www.ibm.com/in-en/careers/internships"
  },
  {
    company: "Google",
    link: "https://www.google.com/about/careers/applications/"
  },
  {
    company: "AICTE",
    link: "https://internship.aicte-india.org/"
  },
  {
    company: "Infosys",
    link: "https://www.infosys.com/careers/"
  },
  {
    company: "TCS",
    link: "https://www.tcs.com/careers"
  },
  {
    company: "Wipro",
    link: "https://careers.wipro.com/"
  },
  {
    company: "Cisco",
    link: "https://jobs.cisco.com/"
  },
  {
    company: "Intel",
    link: "https://jobs.intel.com/"
  }
];

const roles = [
  {
    domain: "Software Development",
    role: "Software Development Intern",
    branches: ["CSE", "ISE", "AI"],
    skills: ["Python", "Java", "Data Structures"]
  },
  {
    domain: "Web Development",
    role: "Web Development Intern",
    branches: ["CSE", "ISE", "AI"],
    skills: ["HTML", "CSS", "JavaScript"]
  },
  {
    domain: "AI/ML",
    role: "AI and Machine Learning Intern",
    branches: ["CSE", "ISE", "AI", "ECE"],
    skills: ["Python", "Machine Learning", "Data Analysis"]
  },
  {
    domain: "Data Analytics",
    role: "Data Analytics Intern",
    branches: ["CSE", "ISE", "AI", "EEE"],
    skills: ["Python", "SQL", "Excel"]
  },
  {
    domain: "Cloud Computing",
    role: "Cloud Computing Intern",
    branches: ["CSE", "ISE", "AI", "ECE"],
    skills: ["Cloud Basics", "Linux", "Networking"]
  },
  {
    domain: "Cybersecurity",
    role: "Cybersecurity Intern",
    branches: ["CSE", "ISE", "AI", "ECE"],
    skills: ["Networking", "Linux", "Security Basics"]
  },
  {
    domain: "Embedded Systems",
    role: "Embedded Systems Intern",
    branches: ["ECE", "EEE"],
    skills: ["C", "Microcontrollers", "Electronics"]
  },
  {
    domain: "VLSI",
    role: "VLSI Design Intern",
    branches: ["ECE", "EEE"],
    skills: ["Digital Electronics", "Verilog", "Logic Design"]
  },
  {
    domain: "Mechanical Design",
    role: "Mechanical Design Intern",
    branches: ["ME"],
    skills: ["CAD", "Engineering Drawing", "Design"]
  },
  {
    domain: "Civil Engineering",
    role: "Civil Engineering Intern",
    branches: ["CE"],
    skills: ["AutoCAD", "Structural Design", "Surveying"]
  }
];

async function saveInternships() {
  const client = new MongoClient(MONGO_URL);

  try {
    await client.connect();
    console.log("MongoDB connected successfully.");

    const db = client.db(DB_NAME);
    const collection = db.collection("internships");

    const documents = [];

    for (let i = 0; i < 50; i++) {
      const company = companies[i % companies.length];
      const role = roles[i % roles.length];

      documents.push({
        internshipKey: `NEXTSTEP-${String(i + 1).padStart(3, "0")}`,
        company: company.company,
        role: role.role,
        domain: role.domain,
        branches: role.branches,
        skills: role.skills,
        location: "Check official listing",
        workMode: "Check official listing",
        eligibility: "Check the employer's current vacancy requirements.",
        applicationLink: company.link,
        stipend: "Not specified",
        deadline: null,
        isVerifiedLiveVacancy: false,
        status: "Sample record - verify official listing",
        createdAt: new Date()
      });
    }

    let insertedCount = 0;

    for (const document of documents) {
      const result = await collection.updateOne(
        { internshipKey: document.internshipKey },
        { $setOnInsert: document },
        { upsert: true }
      );

      insertedCount += result.upsertedCount;
    }

    console.log(`${insertedCount} new records inserted.`);
    console.log(
      `Total records in collection: ${await collection.countDocuments()}`
    );
    console.log(`Database: ${DB_NAME}`);
    console.log("Collection: internships");
  } catch (error) {
    console.error("Could not save internships:", error.message);
  } finally {
    await client.close();
  }
}

saveInternships();