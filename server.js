const http = require("http");
const fs = require("fs");
const path = require("path");
const {
    MongoClient,
    GridFSBucket,
    ObjectId
} = require("mongodb");

const Busboy = require("busboy");
const mammoth = require("mammoth");
const pdfParse = require("pdf-parse");
const formidable = require("formidable");

// ==========================================
// CONFIGURATION
// ==========================================

const PORT = process.env.PORT || 3000;
const MONGO_URL = process.env.MONGO_URL;
const DB_NAME = process.env.DB_NAME || "NEXTSTEP_ENGINEER";

if (!MONGO_URL) {
    throw new Error("MONGO_URL environment variable is missing");
}
const COLLECTION_NAME = "COLLEGES";
const MAX_RESUME_SIZE = 5 * 1024 * 1024;

const client = new MongoClient(MONGO_URL);

// ==========================================
// COMMON HELPERS
// ==========================================

function sendJson(res, status, data) {
    if (res.writableEnded) return;

    res.writeHead(status, {
        "Content-Type": "application/json; charset=utf-8",
        "Access-Control-Allow-Origin": "*",
        "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
        "Access-Control-Allow-Headers": "Content-Type"
    });

    res.end(JSON.stringify(data));
}

async function readJsonBody(req, maxBytes = 100000) {
    let body = "";

    for await (const chunk of req) {
        body += chunk.toString();

        if (Buffer.byteLength(body) > maxBytes) {
            const error = new Error("Request is too large.");
            error.statusCode = 413;
            throw error;
        }
    }

    try {
        return JSON.parse(body || "{}");
    } catch {
        const error = new Error("Invalid JSON request.");
        error.statusCode = 400;
        throw error;
    }
}

function normalizeEmail(value) {
    return String(value || "").trim().toLowerCase();
}

function validEmail(email) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

function fieldValue(value) {
    return Array.isArray(value) ? value[0] : value;
}

// ==========================================
// SKILL EXTRACTION
// ==========================================

const SKILL_NAMES = [
    "JavaScript",
    "TypeScript",
    "Python",
    "Java",
    "C++",
    "C",
    "HTML",
    "CSS",
    "React",
    "Node.js",
    "Express",
    "MongoDB",
    "MySQL",
    "SQL",
    "PostgreSQL",
    "Git",
    "GitHub",
    "REST API",
    "API Testing",
    "Manual Testing",
    "Automation Testing",
    "Software Testing",
    "Selenium",
    "Cypress",
    "Playwright",
    "Postman",
    "Jest",
    "JIRA",
    "SDLC",
    "STLC",
    "Data Structures",
    "Machine Learning",
    "Data Analysis",
    "Excel",
    "Power BI",
    "AWS",
    "Azure",
    "Docker",
    "Linux",
    "Communication",
    "Problem Solving"
];

function normalizeText(value) {
    return String(value || "")
        .toLowerCase()
        .replace(/node\.js/g, "nodejs")
        .replace(/c\+\+/g, "cplusplus")
        .replace(/rest\s*api/g, "restapi")
        .replace(/api\s+testing/g, "apitesting")
        .replace(/manual\s+testing/g, "manualtesting")
        .replace(/automation\s+testing/g, "automationtesting")
        .replace(/software\s+testing/g, "softwaretesting")
        .replace(/data\s+structures/g, "datastructures")
        .replace(/problem\s+solving/g, "problemsolving")
        .replace(/machine\s+learning/g, "machinelearning")
        .replace(/data\s+analysis/g, "dataanalysis")
        .replace(/power\s+bi/g, "powerbi")
        .replace(/communication\s+skills/g, "communication");
}

function extractSkills(text) {
    const normalized = normalizeText(text);

    return SKILL_NAMES.filter(skill => {
        const key = normalizeText(skill).trim();

        // Avoid false matches for short skill names.
        if (["c", "c++", "java", "sql", "aws"].includes(
            skill.toLowerCase()
        )) {
            const escaped = skill.replace(
                /[.*+?^${}()|[\]\\]/g,
                "\\$&"
            );

            return new RegExp(
                `(^|[^a-z0-9])${escaped}($|[^a-z0-9])`,
                "i"
            ).test(text);
        }

        return normalized.includes(key);
    });
}

// ==========================================
// RESUME UPLOAD PARSER
// ==========================================

function readResumeUpload(req) {
    return new Promise((resolve, reject) => {
        let busboy;

        try {
            busboy = Busboy({
                headers: req.headers,
                limits: {
                    files: 1,
                    fileSize: MAX_RESUME_SIZE
                }
            });
        } catch {
            return reject(
                new Error("Please upload a valid PDF or DOCX resume.")
            );
        }

        let fileBuffer = null;
        let filename = "";
        let fileCount = 0;
        let email = "";
        let tooLarge = false;

        busboy.on("field", (name, value) => {
            if (name === "email") {
                email = normalizeEmail(value);
            }
        });

        busboy.on("file", (name, stream, info) => {
            if (name !== "resume") {
                stream.resume();
                return;
            }

            fileCount++;
            filename = info.filename || "";

            const chunks = [];

            stream.on("data", chunk => chunks.push(chunk));

            stream.on("limit", () => {
                tooLarge = true;
            });

            stream.on("end", () => {
                if (!tooLarge) {
                    fileBuffer = Buffer.concat(chunks);
                }
            });
        });

        busboy.on("error", () => {
            reject(new Error("Unable to read uploaded file."));
        });

        busboy.on("finish", () => {
            if (tooLarge) {
                return reject(
                    new Error("Resume must be smaller than 5 MB.")
                );
            }

            if (
                fileCount !== 1 ||
                !fileBuffer ||
                fileBuffer.length === 0
            ) {
                return reject(
                    new Error("Please select one resume file.")
                );
            }

            const extension = filename
                .toLowerCase()
                .split(".")
                .pop();

            if (!["pdf", "docx"].includes(extension)) {
                return reject(
                    new Error("Only PDF and DOCX files are supported.")
                );
            }

            resolve({
                fileBuffer,
                extension,
                email
            });
        });

        req.on("aborted", () => {
            reject(new Error("Resume upload was interrupted."));
        });

        req.pipe(busboy);
    });
}

// ==========================================
// EXTRACT PDF / DOCX TEXT
// ==========================================

async function extractResumeText(fileBuffer, extension) {
    if (extension === "pdf") {
        if (fileBuffer.subarray(0, 5).toString() !== "%PDF-") {
            throw new Error("The uploaded file is not a valid PDF.");
        }

        const result = await pdfParse(fileBuffer);
        return result.text || "";
    }

    if (
        fileBuffer.length < 4 ||
        fileBuffer[0] !== 0x50 ||
        fileBuffer[1] !== 0x4b
    ) {
        throw new Error("The uploaded file is not a valid DOCX.");
    }

    const result = await mammoth.extractRawText({
        buffer: fileBuffer
    });

    return result.value || "";
}

// ==========================================
// JOB MATCHING HELPERS
// ==========================================

function firstJobField(job, names, fallback = "") {
    for (const name of names) {
        if (
            typeof job[name] === "string" &&
            job[name].trim()
        ) {
            return job[name].trim();
        }
    }

    return fallback;
}

function calculateJobMatch(job, resumeSkills) {
    const jobText = [
        job.title,
        job.jobTitle,
        job.role,
        job.position,
        job.description,
        job.jobDescription,
        job.requirements,
        job.skills,
        job.requiredSkills
    ]
        .map(value => {
            if (Array.isArray(value)) return value.join(" ");
            if (typeof value === "string") return value;
            return "";
        })
        .join(" ");

    const jobSkills = extractSkills(jobText);

    const matchedSkills = resumeSkills.filter(skill =>
        jobSkills.includes(skill)
    );

    const missingSkills = jobSkills.filter(skill =>
        !resumeSkills.includes(skill)
    );

    const percentage = jobSkills.length
        ? Math.round(
            (matchedSkills.length / jobSkills.length) * 100
        )
        : 0;

    return {
        jobId: String(job._id),
        jobTitle: firstJobField(
            job,
            ["title", "jobTitle", "role", "position", "name"],
            "Job opportunity"
        ),
        company: firstJobField(
            job,
            ["company", "companyName", "employer"],
            "Company not specified"
        ),
        location: firstJobField(
            job,
            ["location", "city", "workLocation"],
            "Location not specified"
        ),
        applyUrl: firstJobField(
            job,
            [
                "applicationUrl",
                "applyUrl",
                "applyLink",
                "apply_url",
                "url",
                "link"
            ]
        ),
        matchPercentage: percentage,
        matchedSkills,
        missingSkills,
        totalJobSkills: jobSkills.length
    };
}
function calculateInternshipMatch(internship, resumeSkills) {
    const requiredSkills = Array.isArray(internship.skills)
        ? internship.skills.flatMap(skill =>
            extractSkills(String(skill))
        )
        : extractSkills(
            String(internship.skills || "") + " " +
            String(internship.role || "") + " " +
            String(internship.domain || "")
        );

    const uniqueRequiredSkills = [...new Set(requiredSkills)];

    const matchedSkills = uniqueRequiredSkills.filter(skill =>
        resumeSkills.includes(skill)
    );

    const missingSkills = uniqueRequiredSkills.filter(skill =>
        !resumeSkills.includes(skill)
    );

    const matchPercentage = uniqueRequiredSkills.length
        ? Math.round(
            matchedSkills.length /
            uniqueRequiredSkills.length * 100
        )
        : 0;

    return {
        internshipId: String(internship._id),
        role: internship.role || internship.title || "Internship",
        company: internship.company || "Company not specified",
        domain: internship.domain || "General",
        branches: internship.branches || [],
        location: internship.location || "Check official listing",
        workMode: internship.workMode || "Check official listing",
        applicationLink:
            internship.applicationLink || internship.link || "",
        matchPercentage,
        matchedSkills,
        missingSkills,
        totalRequiredSkills: uniqueRequiredSkills.length,
        status: internship.status || "Check official listing"
    };
}

// ==========================================
// OLLAMA CHAT HELPER
// ==========================================

async function askOllama(messages, options = {}) {
    const controller = new AbortController();

    const timeout = setTimeout(
        () => controller.abort(),
        120000
    );

    try {
        const response = await fetch(
            "http://127.0.0.1:11434/api/chat",
            {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({
                    model: "llama3.2",
                    messages,
                    stream: false,
                    keep_alive: "10m",
                    options: {
                        temperature: 0.3,
                        num_predict: 300,
                        ...options
                    }
                }),
                signal: controller.signal
            }
        );

        const result = await response.json();

        if (!response.ok) {
            throw new Error(
                result.error || "Ollama request failed."
            );
        }

        const reply = result.message?.content;

        if (!reply) {
            throw new Error("Ollama returned an empty response.");
        }

        return reply;
    } finally {
        clearTimeout(timeout);
    }
}

// ==========================================
// MAIN SERVER
// ==========================================

async function startServer() {
    try {
        await client.connect();

        console.log("MongoDB connected successfully!");

        const db = client.db(DB_NAME);

        const gateCollection = db.collection("GATE_MATERIALS");
        const studentsCollection = db.collection("STUDENTS");
        const collegesCollection = db.collection(COLLECTION_NAME);
        const jobsCollection = db.collection("jobs");
        const internshipCollection=db.collection("internships");
        const applicationsCollection = db.collection(
            "JOB_APPLICATIONS"
        );

        const gateBucket = new GridFSBucket(db, {
            bucketName: "gateFiles"
        });

        const resumeBucket = new GridFSBucket(db, {
            bucketName: "resumeFiles"
        });

        const server = http.createServer(async (req, res) => {
            let url;

            try {
                url = new URL(
                    req.url,
                    `http://${req.headers.host || "localhost"}`
                );
            } catch {
                return sendJson(res, 400, {
                    error: "Invalid URL."
                });
            }

            const route = url.pathname;
            const method = req.method;

            // ======================================
            // CORS PREFLIGHT
            // ======================================

            if (method === "OPTIONS") {
                res.writeHead(204, {
                    "Access-Control-Allow-Origin": "*",
                    "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
                    "Access-Control-Allow-Headers": "Content-Type"
                });

                return res.end();
            }


            // ======================================
            // API: GET JOBS
            // ======================================

            if (route === "/api/jobs" && method === "GET") {
                try {
                    const jobs = await jobsCollection
                        .find({})
                        .toArray();

                    return sendJson(res, 200, jobs);
                } catch (error) {
                    console.error("Fetch jobs error:", error);

                    return sendJson(res, 500, {
                        error: "Failed to fetch jobs."
                    });
                }
            }
            // ======================================
            // API: GET INTERNSHIPS
            // ======================================

            if (
                route === "/api/internships" &&
                method === "GET"
            ) {
                try {
                    const internships = await internshipCollection
                        .find({})
                        .toArray();

                    return sendJson(res, 200, {
                        success: true,
                        total: internships.length,
                        internships
                    });
                } catch (error) {
                    console.error("Fetch internships error:", error);

                    return sendJson(res, 500, {
                        success: false,
                        error: "Failed to fetch internships."
                    });
                }
            }

            // ======================================
            // API: INTERNSHIP RESUME MATCHING
            // ======================================

            if (
                route === "/api/internship-match" &&
                method === "POST"
            ) {
                try {
                    const { fileBuffer, extension } =
                        await readResumeUpload(req);

                    const resumeText = await extractResumeText(
                        fileBuffer,
                        extension
                    );

                    if (resumeText.trim().length < 20) {
                        return sendJson(res, 400, {
                            success: false,
                            error: "Could not extract enough text from the resume."
                        });
                    }

                    const resumeSkills = extractSkills(resumeText);

                    const internships = await internshipCollection
                        .find({})
                        .toArray();

                    const results = internships
                        .map(item =>
                            calculateInternshipMatch(item, resumeSkills)
                        )
                        .sort(
                            (a, b) =>
                                b.matchPercentage - a.matchPercentage
                        );

                    return sendJson(res, 200, {
                        success: true,
                        resumeSkills,
                        totalInternships: internships.length,
                        results
                    });
                } catch (error) {
                    console.error("Internship match error:", error);

                    return sendJson(
                        res,
                        error.statusCode || 400,
                        {
                            success: false,
                            error: error.message ||
                                "Internship resume matching failed."
                        }
                    );
                }
            }
            // ======================================
            // API: RESUME MATCH
            // ======================================

            if (
                route === "/api/resume-match" &&
                method === "POST"
            ) {
                try {
                    const { fileBuffer, extension } =
                        await readResumeUpload(req);

                    const resumeText = await extractResumeText(
                        fileBuffer,
                        extension
                    );

                    if (resumeText.trim().length < 20) {
                        return sendJson(res, 400, {
                            error:
                                "Resume text could not be extracted. Try a text-based PDF or DOCX."
                        });
                    }

                    const resumeSkills = extractSkills(resumeText);

                    if (resumeSkills.length === 0) {
                        return sendJson(res, 200, {
                            resumeSkills: [],
                            totalJobs: 0,
                            results: [],
                            message:
                                "No supported skills were detected. Add your skills clearly to your resume."
                        });
                    }

                    const jobs = await jobsCollection
                        .find({})
                        .toArray();

                    if (jobs.length === 0) {
                        return sendJson(res, 404, {
                            error:
                                "No jobs found in the MongoDB jobs collection."
                        });
                    }

                    const results = jobs
                        .map(job =>
                            calculateJobMatch(job, resumeSkills)
                        )
                        .sort(
                            (a, b) =>
                                b.matchPercentage - a.matchPercentage
                        );

                    return sendJson(res, 200, {
                        resumeSkills,
                        totalJobs: jobs.length,
                        results
                    });
                } catch (error) {
                    console.error("Resume match error:", error);

                    return sendJson(
                        res,
                        error.statusCode || 400,
                        {
                            error:
                                error.message ||
                                "Unable to process the resume."
                        }
                    );
                }
            }

            // ======================================
            // API: SAVE RESUME TO GRIDFS
            // ======================================

            if (
                route === "/api/resume-save" &&
                method === "POST"
            ) {
                try {
                    const {
                        fileBuffer,
                        extension,
                        email
                    } = await readResumeUpload(req);

                    if (!validEmail(email)) {
                        return sendJson(res, 400, {
                            success: false,
                            error: "Please enter a valid student email."
                        });
                    }

                    const resumeText = await extractResumeText(
                        fileBuffer,
                        extension
                    );

                    if (resumeText.trim().length < 20) {
                        return sendJson(res, 400, {
                            success: false,
                            error:
                                "Could not read enough text from this resume."
                        });
                    }

                    const filesCollection = db.collection(
                        "resumeFiles.files"
                    );

                    const oldFiles = await filesCollection
                        .find({ "metadata.email": email })
                        .toArray();

                    for (const oldFile of oldFiles) {
                        try {
                            await resumeBucket.delete(oldFile._id);
                        } catch (error) {
                            console.error(
                                "Old resume cleanup error:",
                                error.message
                            );
                        }
                    }

                    const uploadStream =
                        resumeBucket.openUploadStream(
                            `resume.${extension}`,
                            {
                                contentType:
                                    extension === "pdf"
                                        ? "application/pdf"
                                        : "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
                                metadata: {
                                    email,
                                    extension,
                                    uploadedAt: new Date()
                                }
                            }
                        );

                    uploadStream.on("error", error => {
                        console.error(
                            "Resume storage error:",
                            error
                        );

                        if (!res.headersSent) {
                            sendJson(res, 500, {
                                success: false,
                                error: "Could not save the resume."
                            });
                        }
                    });

                    uploadStream.on("finish", () => {
                        sendJson(res, 200, {
                            success: true,
                            message: "Resume saved successfully.",
                            resumeId: uploadStream.id.toString()
                        });
                    });

                    uploadStream.end(fileBuffer);
                } catch (error) {
                    console.error("Resume save error:", error);

                    return sendJson(
                        res,
                        error.statusCode || 400,
                        {
                            success: false,
                            error:
                                error.message || "Resume upload failed."
                        }
                    );
                }

                return;
            }

            // ======================================
            // API: CHECK SAVED RESUME
            // ======================================

            if (
                route === "/api/saved-resume" &&
                method === "GET"
            ) {
                try {
                    const email = normalizeEmail(
                        url.searchParams.get("email")
                    );

                    if (!validEmail(email)) {
                        return sendJson(res, 400, {
                            success: false,
                            error: "A valid email is required."
                        });
                    }

                    const saved = await db
                        .collection("resumeFiles.files")
                        .findOne(
                            { "metadata.email": email },
                            { sort: { uploadDate: -1 } }
                        );

                    return sendJson(res, 200, {
                        success: true,
                        hasResume: Boolean(saved),
                        filename: saved?.filename || null,
                        uploadedAt: saved?.uploadDate || null
                    });
                } catch (error) {
                    console.error(
                        "Saved resume lookup error:",
                        error
                    );

                    return sendJson(res, 500, {
                        success: false,
                        error: "Could not check the saved resume."
                    });
                }
            }

            // ======================================
            // API: AI RESUME ANALYSIS
            // ======================================

            if (
                route === "/api/resume-analyze" &&
                method === "POST"
            ) {
                try {
                    const body = await readJsonBody(req);
                    const email = normalizeEmail(body.email);
                    const jobId = String(body.jobId || "");
                    const jobTitle = String(body.jobTitle || "");

                    if (!validEmail(email)) {
                        return sendJson(res, 400, {
                            success: false,
                            error: "A valid student email is required."
                        });
                    }

                    const saved = await db
                        .collection("resumeFiles.files")
                        .findOne(
                            { "metadata.email": email },
                            { sort: { uploadDate: -1 } }
                        );

                    if (!saved) {
                        return sendJson(res, 404, {
                            success: false,
                            error:
                                "No saved resume found. Upload your resume first."
                        });
                    }

                    const chunks = [];
                    const downloadStream =
                        resumeBucket.openDownloadStream(saved._id);

                    for await (const chunk of downloadStream) {
                        chunks.push(chunk);
                    }

                    const resumeBuffer = Buffer.concat(chunks);

                    const extension =
                        saved.metadata?.extension ||
                        saved.filename.split(".").pop().toLowerCase();

                    const resumeText = await extractResumeText(
                        resumeBuffer,
                        extension
                    );

                    let job = null;

                    if (ObjectId.isValid(jobId)) {
                        job = await jobsCollection.findOne({
                            _id: new ObjectId(jobId)
                        });
                    }

                    if (!job && jobTitle) {
                        job = await jobsCollection.findOne({
                            $or: [
                                { title: jobTitle },
                                { jobTitle: jobTitle },
                                { role: jobTitle }
                            ]
                        });
                    }

                    if (!job) {
                        return sendJson(res, 404, {
                            success: false,
                            error: "Selected job was not found."
                        });
                    }

                    const jobDescription = [
                        job.title || job.jobTitle || job.role || "",
                        job.company || job.companyName || "",
                        job.description || job.jobDescription || "",
                        Array.isArray(job.skills)
                            ? job.skills.join(", ")
                            : job.skills || "",
                        job.location || ""
                    ].join("\n");

                    const prompt = `
Analyze this student's resume for the selected job.

Provide:
1. A short suitability summary.
2. Relevant strengths.
3. Missing or weak skills.
4. Three practical preparation suggestions.
5. Resume improvement suggestions.

Do not invent qualifications or experience.
Do not claim a skill unless the resume supports it.
This is career guidance, not a hiring decision.

RESUME:
${resumeText.slice(0, 12000)}

JOB:
${jobDescription.slice(0, 5000)}
`;

                    const analysis = await askOllama(
                        [
                            {
                                role: "system",
                                content:
                                    "You are NextStep AI, a careful career guidance assistant. Give honest, practical, easy-to-understand advice with headings and bullet points."
                            },
                            {
                                role: "user",
                                content: prompt
                            }
                        ],
                        {
                            temperature: 0.2,
                            num_predict: 500
                        }
                    );

                    return sendJson(res, 200, {
                        success: true,
                        jobTitle:
                            job.title ||
                            job.jobTitle ||
                            jobTitle ||
                            "Selected job",
                        analysis
                    });
                } catch (error) {
                    console.error(
                        "Resume analysis error:",
                        error
                    );

                    return sendJson(
                        res,
                        error.name === "AbortError"
                            ? 504
                            : error.statusCode || 500,
                        {
                            success: false,
                            error:
                                error.name === "AbortError"
                                    ? "AI analysis timed out. Please try again."
                                    : error.message ||
                                      "AI resume analysis failed."
                        }
                    );
                }
            }

            // ======================================
            // API: DEMO JOB APPLICATION
            // ======================================

            if (route === "/api/apply" && method === "POST") {
                try {
                    const body = await readJsonBody(req, 20000);
                    const email = normalizeEmail(body.email);
                    const jobId = String(body.jobId || "");

                    if (!validEmail(email)) {
                        return sendJson(res, 400, {
                            success: false,
                            error: "A valid student email is required."
                        });
                    }

                    if (!ObjectId.isValid(jobId)) {
                        return sendJson(res, 400, {
                            success: false,
                            error: "A valid job ID is required."
                        });
                    }

                    const job = await jobsCollection.findOne({
                        _id: new ObjectId(jobId)
                    });

                    if (!job) {
                        return sendJson(res, 404, {
                            success: false,
                            error: "Job not found."
                        });
                    }

                    const savedResume = await db
                        .collection("resumeFiles.files")
                        .findOne(
                            { "metadata.email": email },
                            { sort: { uploadDate: -1 } }
                        );

                    if (!savedResume) {
                        return sendJson(res, 400, {
                            success: false,
                            error:
                                "Save your resume before applying."
                        });
                    }

                    const existingApplication =
                        await applicationsCollection.findOne({
                            email,
                            jobId: job._id
                        });

                    if (existingApplication) {
                        return sendJson(res, 200, {
                            success: true,
                            alreadyApplied: true,
                            message:
                                "You have already applied to this demo job."
                        });
                    }

                    await applicationsCollection.insertOne({
                        email,
                        jobId: job._id,
                        jobTitle:
                            job.title ||
                            job.jobTitle ||
                            "Job opportunity",
                        company:
                            job.company ||
                            job.companyName ||
                            "Company not specified",
                        resumeFileId: savedResume._id,
                        status: "Demo Applied",
                        appliedAt: new Date(),
                        isDemoApplication: true
                    });

                    return sendJson(res, 200, {
                        success: true,
                        message:
                            "Demo application saved successfully.",
                        status: "Demo Applied"
                    });
                } catch (error) {
                    console.error("Apply error:", error);

                    return sendJson(
                        res,
                        error.statusCode || 500,
                        {
                            success: false,
                            error:
                                error.message ||
                                "Could not save the demo application."
                        }
                    );
                }
            }

            // ======================================
            // API: GET COLLEGES
            // ======================================

            if (route === "/api/colleges" && method === "GET") {
                try {
                    const colleges = await collegesCollection
                        .find({})
                        .toArray();

                    return sendJson(res, 200, colleges);
                } catch (error) {
                    console.error("College fetch error:", error);

                    return sendJson(res, 500, {
                        error: "Failed to fetch college data."
                    });
                }
            }

            // ======================================
            // API: GET GATE MATERIALS
            // ======================================

            if (
                route === "/api/gate-materials" &&
                method === "GET"
            ) {
                try {
                    const materials = await gateCollection
                        .find({})
                        .toArray();

                    return sendJson(res, 200, materials);
                } catch (error) {
                    console.error("GATE materials error:", error);

                    return sendJson(res, 500, {
                        error: "Failed to fetch GATE materials."
                    });
                }
            }

            // ======================================
            // API: OPEN GATE PDF
            // ======================================

            if (
                route.startsWith("/api/gate-file/") &&
                method === "GET"
            ) {
                const fileIdString = route.slice(
                    "/api/gate-file/".length
                );

                if (!ObjectId.isValid(fileIdString)) {
                    return sendJson(res, 400, {
                        error: "Invalid file ID."
                    });
                }

                const fileId = new ObjectId(fileIdString);

                try {
                    const downloadStream =
                        gateBucket.openDownloadStream(fileId);

                    downloadStream.on("error", error => {
                        console.error("GATE PDF error:", error);

                        if (!res.headersSent) {
                            sendJson(res, 404, {
                                error: "PDF not found."
                            });
                        } else {
                            res.destroy(error);
                        }
                    });

                    res.writeHead(200, {
                        "Content-Type": "application/pdf",
                        "Content-Disposition": "inline",
                        "Access-Control-Allow-Origin": "*"
                    });

                    downloadStream.pipe(res);
                } catch (error) {
                    console.error("Open GATE PDF error:", error);

                    if (!res.headersSent) {
                        return sendJson(res, 500, {
                            error: "Failed to open PDF."
                        });
                    }
                }

                return;
            }

            // ======================================
            // API: GET STUDENT PROFILE
            // ======================================

            if (route === "/api/profile" && method === "GET") {
                try {
                    const email = normalizeEmail(
                        url.searchParams.get("email")
                    );

                    if (!validEmail(email)) {
                        return sendJson(res, 400, {
                            success: false,
                            error: "A valid email is required."
                        });
                    }

                    const profile = await studentsCollection.findOne({
                        email
                    });

                    return sendJson(res, 200, {
                        success: true,
                        profile: profile || null
                    });
                } catch (error) {
                    console.error("Get profile error:", error);

                    return sendJson(res, 500, {
                        success: false,
                        error: "Failed to load profile."
                    });
                }
            }

            // ======================================
            // API: SAVE STUDENT PROFILE
            // ======================================

            if (route === "/api/profile" && method === "POST") {
                try {
                    const profile = await readJsonBody(req);

                    const name = String(
                        profile.name || ""
                    ).trim();

                    const email = normalizeEmail(profile.email);

                    if (!name || !validEmail(email)) {
                        return sendJson(res, 400, {
                            success: false,
                            error:
                                "A name and valid email are required."
                        });
                    }

                    await studentsCollection.updateOne(
                        { email },
                        {
                            $set: {
                                name,
                                email,
                                phone: profile.phone || "",
                                branch: profile.branch || "",
                                year: profile.year || "",
                                college: profile.college || "",
                                cgpa: profile.cgpa || "",
                                skills: profile.skills || "",
                                interest: profile.interest || "",
                                careerGoal:
                                    profile.careerGoal || "",
                                updatedAt: new Date()
                            }
                        },
                        { upsert: true }
                    );

                    return sendJson(res, 200, {
                        success: true,
                        message: "Profile saved successfully."
                    });
                } catch (error) {
                    console.error("Save profile error:", error);

                    return sendJson(
                        res,
                        error.statusCode || 500,
                        {
                            success: false,
                            error: "Failed to save profile."
                        }
                    );
                }
            }

            // ======================================
            // API: OLLAMA AI CHAT
            // ======================================

            if (route === "/api/ai-chat" && method === "POST") {
                try {
                    const body = await readJsonBody(req, 50000);
                    const message = String(
                        body.message || ""
                    ).trim();

                    if (!message) {
                        return sendJson(res, 400, {
                            error: "Please enter a message."
                        });
                    }

                    const reply = await askOllama(
                        [
                            {
                                role: "system",
                                content:
                                    "You are NextStep AI, a professional engineering career assistant. Give accurate, clear, simple answers. Use short headings and bullet points when useful."
                            },
                            {
                                role: "user",
                                content: message
                            }
                        ],
                        {
                            num_predict: 150,
                            temperature: 0.3
                        }
                    );

                    return sendJson(res, 200, { reply });
                } catch (error) {
                    console.error("AI chat error:", error);

                    return sendJson(
                        res,
                        error.name === "AbortError"
                            ? 504
                            : error.statusCode || 500,
                        {
                            error:
                                error.name === "AbortError"
                                    ? "AI response timed out. Please try again."
                                    : "AI failed: " + error.message
                        }
                    );
                }
            }

            // ======================================
            // API: UPLOAD GATE PDF
            // ======================================

            if (
                route === "/api/gate-upload" &&
                method === "POST"
            ) {
                const form = formidable({
                    multiples: false,
                    keepExtensions: true,
                    maxFileSize: 20 * 1024 * 1024
                });

                form.parse(req, async (err, fields, files) => {
                    if (err) {
                        console.error("GATE upload parse error:", err);

                        return sendJson(res, 400, {
                            error:
                                "File upload failed. Check the file size and try again."
                        });
                    }

                    let uploadedFile = fieldValue(files.pdf);

                    if (!uploadedFile) {
                        return sendJson(res, 400, {
                            error: "Please select a PDF file."
                        });
                    }

                    const originalFilename =
                        uploadedFile.originalFilename || "gate-material.pdf";

                    if (
                        path.extname(originalFilename).toLowerCase() !== ".pdf"
                    ) {
                        return sendJson(res, 400, {
                            error: "Only PDF files are supported."
                        });
                    }

                    try {
                        const uploadStream =
                            gateBucket.openUploadStream(
                                originalFilename,
                                {
                                    contentType: "application/pdf"
                                }
                            );

                        uploadStream.on("error", error => {
                            console.error(
                                "GATE GridFS upload error:",
                                error
                            );

                            if (!res.headersSent) {
                                sendJson(res, 500, {
                                    error: "Could not store the PDF."
                                });
                            }
                        });

                        uploadStream.on("finish", async () => {
                            try {
                                const document = {
                                    title:
                                        fieldValue(fields.title) ||
                                        "GATE Material",
                                    branch:
                                        fieldValue(fields.branch) || "All",
                                    subject:
                                        fieldValue(fields.subject) ||
                                        "General",
                                    type:
                                        fieldValue(fields.type) ||
                                        "study-material",
                                    year:
                                        fieldValue(fields.year) || null,
                                    fileId: uploadStream.id,
                                    fileName: originalFilename,
                                    uploadedAt: new Date()
                                };

                                await gateCollection.insertOne(document);

                                return sendJson(res, 200, {
                                    success: true,
                                    message:
                                        "GATE PDF uploaded successfully.",
                                    fileId: uploadStream.id.toString()
                                });
                            } catch (error) {
                                console.error(
                                    "GATE metadata error:",
                                    error
                                );

                                return sendJson(res, 500, {
                                    error:
                                        "PDF uploaded but metadata could not be saved."
                                });
                            }
                        });

                        const readStream = fs.createReadStream(
                            uploadedFile.filepath
                        );

                        readStream.on("error", error => {
                            console.error("Read PDF error:", error);
                            uploadStream.destroy(error);
                        });

                        readStream.pipe(uploadStream);
                    } catch (error) {
                        console.error("GATE upload error:", error);

                        return sendJson(res, 500, {
                            error: "Could not save the PDF."
                        });
                    }
                });

                return;
            }

            // ======================================
            // STATIC FILES
            // ======================================

            if (method !== "GET" && method !== "HEAD") {
                return sendJson(res, 404, {
                    error: "API route not found."
                });
            }

            let urlPath = decodeURIComponent(route);

            if (urlPath === "/") {
                urlPath = "/login.html";
            }

            const rootDirectory = path.resolve(__dirname);
            const filePath = path.resolve(
                rootDirectory,
                "." + urlPath
            );

            if (
                filePath !== rootDirectory &&
                !filePath.startsWith(rootDirectory + path.sep)
            ) {
                res.writeHead(403);
                return res.end("Forbidden");
            }

            fs.readFile(filePath, (error, data) => {
                if (error) {
                    res.writeHead(404, {
                        "Content-Type": "text/plain; charset=utf-8"
                    });

                    return res.end("File not found: " + urlPath);
                }

                const extension = path.extname(filePath).toLowerCase();

                const contentTypes = {
                    ".html": "text/html; charset=utf-8",
                    ".js": "text/javascript; charset=utf-8",
                    ".css": "text/css; charset=utf-8",
                    ".json": "application/json",
                    ".jpg": "image/jpeg",
                    ".jpeg": "image/jpeg",
                    ".png": "image/png",
                    ".gif": "image/gif",
                    ".svg": "image/svg+xml",
                    ".webp": "image/webp",
                    ".ico": "image/x-icon"
                };

                res.writeHead(200, {
                    "Content-Type":
                        contentTypes[extension] ||
                        "application/octet-stream"
                });

                if (method === "HEAD") {
                    return res.end();
                }

                res.end(data);
            });
        });

        server.listen(PORT, () => {
            console.log(
                `NextStep Engineer running at http://localhost:${PORT}`
            );
        });

    } catch (error) {
        console.error("MongoDB connection failed:", error);
        process.exitCode = 1;
    }
}

startServer();
