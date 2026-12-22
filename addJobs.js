const { MongoClient } = require("mongodb");

const MONGO_URL = "mongodb://127.0.0.1:27017";
const DB_NAME = "NEXTSTEP_ENGINEER";
const COLLECTION_NAME = "jobs";

// Sample profiles for testing the NextStep Engineer recommendation page.
// These are NOT verified live vacancies.
const jobs = [
  // CSE / ISE / AI
  { title: "Software Developer", branches: ["CSE", "ISE", "AI"], skills: ["Java", "SQL"], location: "Bangalore", jobType: "Full-time", workMode: "Work From Office" },
  { title: "Java Developer", branches: ["CSE", "ISE"], skills: ["Java", "SQL"], location: "Hyderabad", jobType: "Full-time", workMode: "Hybrid" },
  { title: "Python Developer", branches: ["CSE", "ISE", "AI"], skills: ["Python", "SQL"], location: "Bengaluru", jobType: "Full-time", workMode: "Work From Home" },
  { title: "Frontend Developer", branches: ["CSE", "ISE", "AI"], skills: ["JavaScript", "HTML", "CSS"], location: "Chennai", jobType: "Full-time", workMode: "Hybrid" },
  { title: "Backend Developer", branches: ["CSE", "ISE"], skills: ["JavaScript", "SQL"], location: "Pune", jobType: "Full-time", workMode: "Work From Office" },
  { title: "Full Stack Developer", branches: ["CSE", "ISE", "AI"], skills: ["JavaScript", "Python", "SQL"], location: "Mumbai", jobType: "Full-time", workMode: "Hybrid" },
  { title: "Data Analyst", branches: ["CSE", "ISE", "AI"], skills: ["Python", "SQL", "Excel"], location: "Noida", jobType: "Full-time", workMode: "Work From Office" },
  { title: "Machine Learning Engineer", branches: ["CSE", "ISE", "AI"], skills: ["Python", "SQL"], location: "Bangalore", jobType: "Full-time", workMode: "Hybrid" },
  { title: "Database Assistant", branches: ["CSE", "ISE"], skills: ["SQL", "Excel"], location: "Hyderabad", jobType: "Part-time", workMode: "Work From Office" },
  { title: "Remote Web Developer", branches: ["CSE", "ISE", "AI"], skills: ["JavaScript", "HTML", "CSS"], location: "Bengaluru", jobType: "Full-time", workMode: "Work From Home" },
  { title: "Programming Assistant", branches: ["CSE", "ISE"], skills: ["Python", "Java"], location: "Chennai", jobType: "Part-time", workMode: "Hybrid" },
  { title: "Remote Software Developer", branches: ["CSE", "ISE", "AI"], skills: ["Java", "SQL"], location: "Pune", jobType: "Full-time", workMode: "Work From Home" },
  { title: "Technical Support Assistant", branches: ["CSE", "ISE", "ECE"], skills: ["C", "SQL"], location: "Mumbai", jobType: "Full-time", workMode: "Work From Office" },
  { title: "QA Tester", branches: ["CSE", "ISE", "AI"], skills: ["Java", "Python"], location: "Gurgaon", jobType: "Full-time", workMode: "Hybrid" },
  { title: "UI Developer", branches: ["CSE", "ISE"], skills: ["JavaScript", "HTML", "CSS"], location: "Noida", jobType: "Part-time", workMode: "Work From Home" },
  { title: "SQL Developer", branches: ["CSE", "ISE", "AI"], skills: ["SQL", "Python"], location: "Bangalore", jobType: "Full-time", workMode: "Hybrid" },
  { title: "Cloud Support Associate", branches: ["CSE", "ISE", "ECE"], skills: ["Python", "C"], location: "Hyderabad", jobType: "Full-time", workMode: "Work From Office" },
  { title: "Cybersecurity Associate", branches: ["CSE", "ISE"], skills: ["Python", "C"], location: "Chennai", jobType: "Full-time", workMode: "Hybrid" },
  { title: "Technical Documentation Assistant", branches: ["CSE", "ISE", "ECE"], skills: ["Excel", "Java"], location: "Pune", jobType: "Part-time", workMode: "Work From Home" },
  { title: "Remote Data Assistant", branches: ["CSE", "ISE", "AI"], skills: ["Excel", "SQL"], location: "Mumbai", jobType: "Part-time", workMode: "Work From Home" },

  // ECE / EEE
  { title: "Embedded Systems Engineer", branches: ["ECE", "EEE"], skills: ["C"], location: "Bangalore", jobType: "Full-time", workMode: "Work From Office" },
  { title: "Electronics Design Engineer", branches: ["ECE", "EEE"], skills: ["C", "Excel"], location: "Hyderabad", jobType: "Full-time", workMode: "Hybrid" },
  { title: "VLSI Design Associate", branches: ["ECE", "EEE"], skills: ["C"], location: "Chennai", jobType: "Full-time", workMode: "Work From Office" },
  { title: "Hardware Testing Engineer", branches: ["ECE", "EEE"], skills: ["C", "Excel"], location: "Pune", jobType: "Full-time", workMode: "Work From Office" },
  { title: "Electrical Design Assistant", branches: ["EEE", "ECE"], skills: ["Excel", "C"], location: "Mumbai", jobType: "Part-time", workMode: "Hybrid" },
  { title: "Power Systems Assistant", branches: ["EEE"], skills: ["Excel", "C"], location: "Noida", jobType: "Full-time", workMode: "Work From Office" },
  { title: "Industrial Automation Engineer", branches: ["EEE", "ECE", "ME"], skills: ["C", "Python"], location: "Gurgaon", jobType: "Full-time", workMode: "Work From Office" },
  { title: "MATLAB Support Assistant", branches: ["ECE", "EEE"], skills: ["Python", "Excel"], location: "Bengaluru", jobType: "Part-time", workMode: "Work From Home" },
  { title: "Electronics Testing Associate", branches: ["ECE", "EEE"], skills: ["C", "Excel"], location: "Hyderabad", jobType: "Full-time", workMode: "Hybrid" },
  { title: "Technical Documentation Assistant - Electronics", branches: ["ECE", "EEE"], skills: ["Excel", "C"], location: "Chennai", jobType: "Part-time", workMode: "Work From Home" },

  // Mechanical
  { title: "Mechanical Design Engineer", branches: ["ME"], skills: ["Excel", "C"], location: "Bangalore", jobType: "Full-time", workMode: "Work From Office" },
  { title: "CAD Design Assistant", branches: ["ME", "CE"], skills: ["Excel", "AutoCAD"], location: "Hyderabad", jobType: "Part-time", workMode: "Hybrid" },
  { title: "Production Engineer", branches: ["ME"], skills: ["Excel"], location: "Chennai", jobType: "Full-time", workMode: "Work From Office" },
  { title: "Quality Control Associate", branches: ["ME", "ECE", "EEE"], skills: ["Excel", "C"], location: "Pune", jobType: "Full-time", workMode: "Work From Office" },
  { title: "Maintenance Engineer", branches: ["ME", "EEE"], skills: ["Excel", "C"], location: "Mumbai", jobType: "Full-time", workMode: "Work From Office" },
  { title: "HVAC Design Assistant", branches: ["ME"], skills: ["Excel", "AutoCAD"], location: "Noida", jobType: "Part-time", workMode: "Hybrid" },
  { title: "Remote CAD Documentation Assistant", branches: ["ME", "CE"], skills: ["Excel", "AutoCAD"], location: "Gurgaon", jobType: "Part-time", workMode: "Work From Home" },
  { title: "Manufacturing Support Engineer", branches: ["ME"], skills: ["Excel", "C"], location: "Bengaluru", jobType: "Full-time", workMode: "Work From Office" },
  { title: "Mechanical Drafting Assistant", branches: ["ME", "CE"], skills: ["AutoCAD", "Excel"], location: "Hyderabad", jobType: "Part-time", workMode: "Work From Home" },
  { title: "3D Design Assistant", branches: ["ME"], skills: ["AutoCAD", "Excel"], location: "Chennai", jobType: "Full-time", workMode: "Hybrid" },

  // Civil
  { title: "Civil Design Engineer", branches: ["CE"], skills: ["AutoCAD", "Excel"], location: "Bangalore", jobType: "Full-time", workMode: "Work From Office" },
  { title: "Site Engineer", branches: ["CE"], skills: ["Excel", "AutoCAD"], location: "Hyderabad", jobType: "Full-time", workMode: "Work From Office" },
  { title: "Structural Design Assistant", branches: ["CE"], skills: ["AutoCAD", "Excel"], location: "Chennai", jobType: "Full-time", workMode: "Hybrid" },
  { title: "Quantity Estimation Assistant", branches: ["CE"], skills: ["Excel", "AutoCAD"], location: "Pune", jobType: "Part-time", workMode: "Hybrid" },
  { title: "BIM Modelling Assistant", branches: ["CE", "ME"], skills: ["AutoCAD", "Excel"], location: "Mumbai", jobType: "Full-time", workMode: "Work From Office" },
  { title: "CAD Drafting Assistant", branches: ["CE", "ME"], skills: ["AutoCAD", "Excel"], location: "Noida", jobType: "Part-time", workMode: "Work From Home" },
  { title: "Planning Engineer", branches: ["CE", "ME"], skills: ["Excel", "AutoCAD"], location: "Gurgaon", jobType: "Full-time", workMode: "Work From Office" },
  { title: "Quantity Surveying Assistant", branches: ["CE"], skills: ["Excel", "AutoCAD"], location: "Bengaluru", jobType: "Part-time", workMode: "Hybrid" },
  { title: "Remote Civil CAD Assistant", branches: ["CE"], skills: ["AutoCAD", "Excel"], location: "Hyderabad", jobType: "Part-time", workMode: "Work From Home" },
  { title: "Construction Documentation Assistant", branches: ["CE"], skills: ["Excel", "AutoCAD"], location: "Chennai", jobType: "Full-time", workMode: "Hybrid" }
];

async function main() {
    const client = new MongoClient(MONGO_URL);

    try {
        await client.connect();

        const db = client.db(DB_NAME);
        const collection = db.collection(COLLECTION_NAME);

        const operations = jobs.map(job => {
            const document = {
                ...job,
                company: "Sample Company (Demo Data)",
                experienceLevel: "Fresher",
                applyUrl: "",
                isSample: true
            };

            return {
                updateOne: {
                    filter: {
                        title: document.title,
                        company: document.company,
                        location: document.location,
                        jobType: document.jobType
                    },
                    update: { $setOnInsert: document },
                    upsert: true
                }
            };
        });

        const result = await collection.bulkWrite(operations, { ordered: false });

        console.log("Bulk job import completed!");
        console.log("Sample jobs in this script:", jobs.length);
        console.log("New records inserted:", result.upsertedCount);
        console.log("Existing matching records kept:", result.matchedCount);
        console.log("No existing records were deleted.");
    } catch (error) {
        console.error("Bulk import failed:", error.message);
    } finally {
        await client.close();
    }
}

main();