const http = require("http");
const { MongoClient, ObjectId } = require("mongodb");

const PORT = 3001;
const MONGO_URL = "mongodb://127.0.0.1:27017";
const DB_NAME = "NEXTSTEP_ENGINEER";

const client = new MongoClient(MONGO_URL);

const ideas = [
["AI Career Guidance Platform","Technology","CSE,ISE,AI & DS","AI-powered career recommendations for students.","Students struggle to identify suitable careers.","Recommend careers and learning roadmaps using skills and interests.","Engineering students","Python, Machine Learning, Web Development","₹10,000–₹50,000","Medium"],
["AI Resume Builder","Technology","CSE,ISE,AI & DS","Create professional resumes using an AI-assisted platform.","Students struggle to prepare effective resumes.","Generate resume suggestions based on education and skills.","Students and job seekers","Python, NLP, Web Development","Below ₹10,000","Easy"],
["Business Chatbot Service","Technology","CSE,ISE,AI & DS","Build chatbots for small and medium businesses.","Businesses spend time answering repeated questions.","Provide customized customer-support chatbots.","Small businesses","Python, APIs, AI","₹10,000–₹50,000","Medium"],
["Smart Attendance System","Technology","CSE,ECE,ISE","Digital attendance system using QR codes or authorized face verification.","Manual attendance takes time.","Provide a digital attendance platform.","Schools and colleges","Web Development, Database, IoT","₹10,000–₹50,000","Medium"],
["Cybersecurity Awareness Services","Technology","CSE,ISE","Cybersecurity education and basic security assessment services.","Small organizations may lack security awareness.","Offer awareness training and authorized security reviews.","Small businesses and institutions","Networking, Cybersecurity","Below ₹10,000","Medium"],
["AI Plant Disease Information App","Agriculture","CSE,AI & DS,ECE","Analyze plant images to identify possible disease indicators.","Plant problems can be difficult to identify early.","Provide image-based informational guidance.","Farmers and gardening communities","Python, ML, Image Processing","₹10,000–₹50,000","Hard"],
["Online Coding Learning Platform","Education","CSE,ISE,AI & DS","Interactive coding lessons and practice exercises.","Beginners need structured coding practice.","Offer lessons, quizzes and coding challenges.","Students and beginners","Web Development, Programming","₹10,000–₹50,000","Medium"],
["Smart Parking Finder","Smart City","CSE,ECE,EEE","Help drivers find available parking spaces.","Drivers spend time searching for parking.","Display parking locations and availability.","Drivers and parking operators","IoT, Maps API, Web Development","₹50,000–₹1 lakh","Hard"],
["Local Business Digital Platform","E-Commerce","CSE,ISE","Create websites and digital catalogs for local shops.","Small shops may have limited online presence.","Provide affordable digital storefronts.","Local shops","Web Development, UI Design","Below ₹10,000","Easy"],
["AI Language Learning App","Education","CSE,AI & DS","An application for personalized language learning.","Learners need regular speaking and vocabulary practice.","Provide lessons, quizzes and conversational practice.","Students and language learners","Python, NLP, Mobile Development","₹10,000–₹50,000","Medium"],
["Online Learning Marketplace","Education","CSE,ISE","A marketplace for courses and educational resources.","Learning resources are spread across platforms.","Organize courses and learning materials.","Students and teachers","Web Development, Database","₹10,000–₹50,000","Medium"],
["Student Skill Exchange","Education","CSE,ISE","Students teach and learn skills from one another.","Students may not have a way to share their skills.","Match learners with student mentors.","College students","Web Development, Database","Below ₹10,000","Easy"],
["College Notes Sharing Platform","Education","CSE,ISE","A searchable platform for notes and study resources.","Students find it difficult to organize study materials.","Allow students to upload and discover resources.","College students","Web Development, Database","Below ₹10,000","Easy"],
["Online Mock Test Platform","Education","CSE,AI & DS","Practice tests for competitive and technical exams.","Students need accessible exam practice.","Provide timed quizzes and performance reports.","Exam aspirants","Web Development, Database","₹10,000–₹50,000","Medium"],
["College Event Management App","Education","CSE,ISE","Manage college events, registrations and announcements.","Event coordination can be complicated.","Provide one platform for event management.","Colleges and student clubs","Web Development, Mobile Development","Below ₹10,000","Easy"],
["Student Accommodation Finder","Education","CSE,ISE","Help students discover hostels and rental accommodation.","Students moving to a new city need accommodation information.","List verified accommodation details and contacts.","Students and accommodation providers","Web Development, Maps API","₹10,000–₹50,000","Medium"],
["Campus Food Ordering Platform","E-Commerce","CSE,ISE","Food ordering for college campuses.","Students may face queues during breaks.","Connect campus vendors with student orders.","Students and campus vendors","Web Development, Database","₹10,000–₹50,000","Medium"],
["Student Project Marketplace","Education","CSE,ISE,MECH","A platform to showcase student projects and prototypes.","Students need visibility for their work.","Display projects and connect students with mentors.","Students and project mentors","Web Development, UI Design","Below ₹10,000","Easy"],
["Online Tutoring Platform","Education","CSE,ISE","Connect tutors with students for online lessons.","Finding suitable tutors can be difficult.","Provide tutor profiles and lesson scheduling.","Students and tutors","Web Development, Database","₹10,000–₹50,000","Medium"],
["Internship Preparation Platform","Education","CSE,ISE,AI & DS","Help students prepare for internship interviews.","Students need structured preparation resources.","Provide aptitude, coding and interview practice.","College students","Web Development, Python","Below ₹10,000","Easy"],
["Health Monitoring Wearable","Healthcare","ECE,EEE,MECH","Wearable concept for tracking activity and basic wellness data.","People may not regularly track activity information.","Collect sensor data and display it in an app.","Individuals and fitness centers","Sensors, IoT, Embedded Systems","₹50,000–₹1 lakh","Hard"],
["Doctor Appointment Platform","Healthcare","CSE,ISE","Online doctor discovery and appointment scheduling.","Patients may find appointment booking inconvenient.","Display doctor profiles and available appointments.","Patients and clinics","Web Development, Database","₹10,000–₹50,000","Medium"],
["Medicine Reminder App","Healthcare","CSE,ISE","Application for medication schedule reminders.","People can forget scheduled medicines.","Provide configurable reminders and schedules.","Patients and caregivers","Mobile Development, Database","Below ₹10,000","Easy"],
["Hospital Queue Management","Healthcare","CSE,ECE","Digital queue and appointment status system.","Patients may wait without knowing queue progress.","Display token numbers and queue updates.","Clinics and hospitals","Web Development, IoT","₹10,000–₹50,000","Medium"],
["Health Data Analytics Platform","Healthcare","CSE,AI & DS","Analyze authorized and anonymized health datasets.","Healthcare organizations need understandable data reports.","Create dashboards and trend summaries.","Healthcare organizations","Python, Data Analytics","₹10,000–₹50,000","Hard"],
["Fitness Tracking App","Healthcare","CSE,ECE","Track exercise routines and activity progress.","Users need an organized way to track fitness activities.","Provide activity logs and progress charts.","Fitness enthusiasts","Mobile Development, APIs","Below ₹10,000","Easy"],
["Clinic Management Software","Healthcare","CSE,ISE","Manage clinic appointments and administrative records.","Small clinics may use disconnected record systems.","Provide an organized clinic management application.","Small clinics","Web Development, Database","₹10,000–₹50,000","Medium"],
["Smart Irrigation System","Agriculture","ECE,EEE,MECH,CSE","Automated irrigation using soil moisture information.","Irrigation may use more water than necessary.","Use sensors to support soil-based watering.","Farmers and nurseries","IoT, Sensors, Embedded C","₹10,000–₹50,000","Medium"],
["Agricultural Drone Monitoring","Agriculture","ECE,MECH,CSE","Drone-based crop observation and field mapping service.","Large fields can be difficult to inspect manually.","Provide aerial field images and analysis.","Farmers and agricultural organizations","Drones, Electronics, Image Processing","Above ₹1 lakh","Hard"],
["Smart Soil Testing Device","Agriculture","ECE,EEE,MECH","Device concept for collecting soil-condition measurements.","Farmers need accessible soil information.","Measure selected soil parameters using sensors.","Farmers and agricultural labs","Sensors, Embedded Systems","₹50,000–₹1 lakh","Hard"],
["Farmer Marketplace","Agriculture","CSE,ISE","Connect farmers with buyers through a digital marketplace.","Farmers may have difficulty reaching buyers.","Display produce listings and buyer enquiries.","Farmers and retailers","Web Development, Database","₹10,000–₹50,000","Medium"],
["Crop Price Information Platform","Agriculture","CSE,AI & DS","Display crop market price information and trends.","Farmers need accessible market information.","Organize available price data and reports.","Farmers and traders","Python, Data Analytics","₹10,000–₹50,000","Medium"],
["Automated Greenhouse System","Agriculture","ECE,EEE,MECH","Monitor greenhouse temperature and humidity.","Greenhouse conditions need regular monitoring.","Use sensors and automated control systems.","Nurseries and greenhouse operators","IoT, Sensors, Embedded Systems","₹50,000–₹1 lakh","Hard"],
["Waste Collection Platform","Environment","CIVIL,CSE,EEE","Coordinate waste collection requests and schedules.","Collection coordination can be inefficient.","Connect households and collection services.","Households and municipalities","Web Development, Maps API","₹10,000–₹50,000","Medium"],
["Solar Energy Monitoring","Environment","EEE,ECE,MECH","Monitor solar panel energy production.","Owners need accessible performance information.","Display generation and performance reports.","Solar panel owners","Electronics, IoT, Data Analytics","₹10,000–₹50,000","Medium"],
["EV Charging Station Finder","Smart City","EEE,ECE,CSE","Locate electric vehicle charging stations.","EV users need charging location information.","Display station locations and reported availability.","EV owners and charging operators","Web Development, Maps API","₹10,000–₹50,000","Medium"],
["Water Quality Monitoring","Environment","CIVIL,ECE,EEE","Sensor-based water quality monitoring concept.","Water quality needs regular testing.","Collect selected sensor readings and display results.","Communities and institutions","Sensors, IoT, Electronics","₹50,000–₹1 lakh","Hard"],
["Smart Traffic Monitoring","Smart City","CIVIL,CSE,ECE","Monitor traffic patterns for better planning.","Traffic congestion affects travel time.","Analyze traffic observations and display patterns.","City planners and commuters","IoT, Data Analytics, Python","₹50,000–₹1 lakh","Hard"],
["Rainwater Harvesting Solutions","Environment","CIVIL,MECH","Design and consultation service for rainwater harvesting.","Rainwater may not be collected effectively.","Plan suitable collection and storage systems.","Homes, schools and businesses","Civil Design, CAD, Hydrology","₹10,000–₹50,000","Medium"],
["Air Quality Monitoring Device","Environment","ECE,EEE,CSE","Monitor air quality using sensors.","People need accessible local air-quality information.","Collect sensor readings and show trends.","Schools and communities","Sensors, IoT, Embedded Systems","₹10,000–₹50,000","Medium"],
["3D Printing Services","Technology","MECH,CSE","Create prototypes and customized components.","Prototyping can be difficult for students and small firms.","Offer design and 3D printing services.","Students and small businesses","CAD, 3D Printing, Product Design","₹50,000–₹1 lakh","Medium"],
["Robotics Learning Kits","Technology","MECH,ECE,CSE","Educational robotics kits for beginners.","Students need practical robotics learning tools.","Provide kits and guided projects.","Schools and engineering students","Robotics, Electronics, CAD","₹50,000–₹1 lakh","Hard"],
["Automated Manufacturing Dashboard","Technology","MECH,EEE,CSE","Dashboard for monitoring manufacturing information.","Production information can be difficult to track.","Display machine and production data.","Small manufacturers","IoT, Data Analytics, Web Development","₹50,000–₹1 lakh","Hard"],
["Smart Home Automation","Technology","ECE,EEE,CSE","Control compatible home devices through an application.","Home devices may require separate controls.","Provide a unified smart-device interface.","Homeowners","IoT, Embedded Systems, Mobile Development","₹10,000–₹50,000","Medium"],
["Industrial Equipment Monitoring","Technology","MECH,ECE,EEE","Monitor selected industrial machine parameters.","Machine performance needs regular observation.","Use sensors and dashboards for monitoring.","Small manufacturing units","Sensors, IoT, Data Analytics","Above ₹1 lakh","Hard"],
["Handmade Products Marketplace","E-Commerce","CSE,ISE","Online marketplace for handmade products.","Small craft sellers need wider customer reach.","Display handmade products and seller profiles.","Artisans and customers","E-Commerce, Web Development","Below ₹10,000","Easy"],
["Digital Marketing Agency","E-Commerce","CSE,ISE","Digital marketing services for local businesses.","Small businesses may lack online marketing skills.","Offer content planning and digital campaign services.","Local businesses","Digital Marketing, Design, Analytics","Below ₹10,000","Easy"],
["Online Grocery Delivery","E-Commerce","CSE,ISE","Online ordering for neighborhood grocery shops.","Customers need convenient local grocery ordering.","Connect nearby shops and customers.","Households and grocery shops","Web Development, Database","₹10,000–₹50,000","Medium"],
["Custom Product Design Studio","Technology","MECH,CSE","Design customized product concepts and prototypes.","Small businesses need affordable design support.","Provide CAD and prototype design services.","Startups and manufacturers","CAD, Product Design, 3D Printing","₹10,000–₹50,000","Medium"],
["Digital Library Platform","Education","CSE,ISE","Organize digital books and learning resources.","Students need a searchable resource library.","Provide categorized digital learning resources.","Schools and colleges","Web Development, Database","Below ₹10,000","Easy"],
["Local Tourism Discovery App","E-Commerce","CSE,ISE","Showcase local attractions and travel information.","Visitors may not know about local attractions.","Provide maps, descriptions and local guides.","Tourists and local businesses","Web Development, Maps API","₹10,000–₹50,000","Medium"],
["Assistive Learning Technology","Education","CSE,ECE,AI & DS","Accessible learning tools for different learning needs.","Some learning resources are not accessible to everyone.","Build accessible interfaces and learning support tools.","Students and educators","UI Design, Accessibility, Software Development","₹10,000–₹50,000","Medium"]
];

function send(res, status, data) {
    res.writeHead(status, {
        "Content-Type": "application/json",
        "Access-Control-Allow-Origin": "*",
        "Access-Control-Allow-Methods": "GET, POST, DELETE, OPTIONS",
        "Access-Control-Allow-Headers": "Content-Type"
    });
    res.end(JSON.stringify(data));
}

function readBody(req) {
    return new Promise((resolve, reject) => {
        let body = "";
        let size = 0;

        req.on("data", chunk => {
            size += chunk.length;
            if (size > 100000) {
                reject(new Error("Request is too large."));
                req.destroy();
                return;
            }
            body += chunk;
        });

        req.on("end", () => {
            try {
                resolve(body ? JSON.parse(body) : {});
            } catch {
                reject(new Error("Invalid JSON."));
            }
        });

        req.on("error", reject);
    });
}

function cleanString(value, max = 2000) {
    return String(value || "").trim().slice(0, max);
}

function cleanArray(value) {
    if (!Array.isArray(value)) return [];
    return value.map(x => cleanString(x, 150)).filter(Boolean).slice(0, 30);
}

function validStudentKey(key) {
    return /^[a-zA-Z0-9_-]{8,100}$/.test(key || "");
}

function cleanIdea(data) {
    return {
        title: cleanString(data.title, 150),
        domain: cleanString(data.domain, 80),
        branch: cleanString(data.branch, 150),
        description: cleanString(data.description, 2000),
        problem: cleanString(data.problem, 2000),
        solution: cleanString(data.solution, 2000),
        users: cleanString(data.users, 500),
        skills: cleanString(data.skills, 500),
        budget: cleanString(data.budget, 100),
        difficulty: cleanString(data.difficulty, 30),
        roadmap: cleanArray(data.roadmap)
    };
}

async function start() {
    await client.connect();

    const db = client.db(DB_NAME);
    const ideasCollection = db.collection("ENTREPRENEUR_IDEAS");
    const favoritesCollection = db.collection("ENTREPRENEUR_FAVORITES");
    const studentIdeasCollection = db.collection("STUDENT_ENTREPRENEUR_IDEAS");

    await favoritesCollection.createIndex(
        { studentKey: 1, ideaId: 1 }, { unique: true }
    );

    const count = await ideasCollection.countDocuments();

    if (count === 0) {
        const documents = ideas.map((item, index) => ({
            title: item[0],
            domain: item[1],
            branch: item[2].split(","),
            description: item[3],
            problem: item[4],
            solution: item[5],
            users: item[6],
            skills: item[7],
            budget: item[8],
            difficulty: item[9],
            roadmap: [
                "Research the problem and understand customer needs.",
                "Identify target users and competing solutions.",
                "Prepare a basic business plan and budget.",
                "Build a small prototype or minimum viable product.",
                "Test with users and collect feedback.",
                "Improve the product and plan a launch."
            ],
            source: "demo",
            createdAt: new Date()
        }));

        await ideasCollection.insertMany(documents);
        console.log("Inserted 50 sample entrepreneur ideas.");
    }

    const server = http.createServer(async (req, res) => {
        const url = new URL(req.url, "http://localhost");
        const route = url.pathname;
        const method = req.method;

        if (method === "OPTIONS") {
            res.writeHead(204, {
                "Access-Control-Allow-Origin": "*",
                "Access-Control-Allow-Methods": "GET, POST, DELETE, OPTIONS",
                "Access-Control-Allow-Headers": "Content-Type"
            });
            return res.end();
        }

        try {
            if (route === "/api/entrepreneur-ideas" && method === "GET") {
                const search = cleanString(url.searchParams.get("search"), 100);
                const branch = cleanString(url.searchParams.get("branch"), 100);
                const domain = cleanString(url.searchParams.get("domain"), 80);
                const budget = cleanString(url.searchParams.get("budget"), 100);
                const difficulty = cleanString(url.searchParams.get("difficulty"), 30);

                const filter = {};

                if (search) {
                    filter.$or = [
                        { title: { $regex: search, $options: "i" } },
                        { description: { $regex: search, $options: "i" } },
                        { domain: { $regex: search, $options: "i" } }
                    ];
                }

                if (branch && branch !== "All") {
                    filter.branch = branch;
                }

                if (domain && domain !== "All") filter.domain = domain;
                if (budget && budget !== "All") filter.budget = budget;
                if (difficulty && difficulty !== "All") filter.difficulty = difficulty;

                const result = await ideasCollection.find(filter)
                    .sort({ createdAt: -1 }).toArray();

                return send(res, 200, {
                    success: true,
                    total: result.length,
                    ideas: result
                });
            }

            if (route === "/api/entrepreneur-favorites" && method === "GET") {
                const studentKey = url.searchParams.get("studentKey");

                if (!validStudentKey(studentKey)) {
                    return send(res, 400, { success: false, message: "Invalid student key." });
                }

                const saved = await favoritesCollection.find({ studentKey })
                    .sort({ savedAt: -1 }).toArray();

                return send(res, 200, { success: true, favorites: saved });
            }

            if (route === "/api/entrepreneur-favorites" && method === "POST") {
                const body = await readBody(req);
                const studentKey = cleanString(body.studentKey, 100);
                const ideaId = cleanString(body.ideaId, 50);

                if (!validStudentKey(studentKey) || !ObjectId.isValid(ideaId)) {
                    return send(res, 400, { success: false, message: "Invalid student key or idea ID." });
                }

                const idea = await ideasCollection.findOne({ _id: new ObjectId(ideaId) });

                if (!idea) {
                    return send(res, 404, { success: false, message: "Idea not found." });
                }

                await favoritesCollection.updateOne(
                    { studentKey, ideaId },
                    { $setOnInsert: { studentKey, ideaId, savedAt: new Date() } },
                    { upsert: true }
                );

                return send(res, 200, { success: true, message: "Idea saved to favourites." });
            }

            if (route === "/api/entrepreneur-favorites" && method === "DELETE") {
                const studentKey = url.searchParams.get("studentKey");
                const ideaId = url.searchParams.get("ideaId");

                if (!validStudentKey(studentKey) || !ObjectId.isValid(ideaId || "")) {
                    return send(res, 400, { success: false, message: "Invalid details." });
                }

                await favoritesCollection.deleteOne({ studentKey, ideaId });

                return send(res, 200, { success: true, message: "Favourite removed." });
            }

            if (route === "/api/my-entrepreneur-ideas" && method === "GET") {
                const studentKey = url.searchParams.get("studentKey");

                if (!validStudentKey(studentKey)) {
                    return send(res, 400, { success: false, message: "Invalid student key." });
                }

                const mine = await studentIdeasCollection.find({ studentKey })
                    .sort({ createdAt: -1 }).toArray();

                return send(res, 200, { success: true, ideas: mine });
            }

            if (route === "/api/my-entrepreneur-ideas" && method === "POST") {
                const body = await readBody(req);
                const studentKey = cleanString(body.studentKey, 100);
                const idea = cleanIdea(body);

                if (!validStudentKey(studentKey) || !idea.title ||
                    !idea.domain || !idea.description || !idea.problem ||
                    !idea.solution) {
                    return send(res, 400, {
                        success: false,
                        message: "Please provide a valid student key and all required idea details."
                    });
                }

                const document = {
                    ...idea,
                    studentKey,
                    createdAt: new Date()
                };

                const result = await studentIdeasCollection.insertOne(document);

                return send(res, 201, {
                    success: true,
                    message: "Your startup idea has been submitted.",
                    id: result.insertedId
                });
            }

            if (route.startsWith("/api/my-entrepreneur-ideas/") && method === "DELETE") {
                const id = route.split("/").pop();
                const studentKey = url.searchParams.get("studentKey");

                if (!validStudentKey(studentKey) || !ObjectId.isValid(id)) {
                    return send(res, 400, { success: false, message: "Invalid details." });
                }

                const result = await studentIdeasCollection.deleteOne({
                    _id: new ObjectId(id),
                    studentKey
                });

                return send(res, result.deletedCount ? 200 : 404, {
                    success: !!result.deletedCount,
                    message: result.deletedCount ? "Your idea was deleted." : "Idea not found."
                });
            }

            if (route === "/api/entrepreneur-ai" && method === "POST") {
                const body = await readBody(req);
                const question = cleanString(body.question, 2000);
                const selectedIdea = cleanString(body.ideaTitle, 150);

                if (!question) {
                    return send(res, 400, { success: false, message: "Enter a question first." });
                }

                const prompt = `You are NextStep AI, an educational startup mentor for engineering students.
Give practical, simple, responsible guidance. Do not promise profits or guaranteed success.
Do not invent market statistics, grants, legal requirements, or funding availability.
Mention when a cost or legal detail needs local verification.
Selected startup idea: ${selectedIdea || "Not specified"}.
Student question: ${question}`;

                const controller = new AbortController();
                const timeout = setTimeout(() => controller.abort(), 120000);

                try {
                    const response = await fetch("http://127.0.0.1:11434/api/chat", {
                        method: "POST",
                        headers: { "Content-Type": "application/json" },
                        signal: controller.signal,
                        body: JSON.stringify({
                            model: "llama3.2:1b",
                            stream: false,
                            messages: [
                                { role: "system", content: "You are NextStep AI, a helpful and practical educational startup assistant." },
                                { role: "user", content: prompt }
                            ]
                        })
                    });

                    const result = await response.json();

                    if (!response.ok) {
                        throw new Error(result.error || "Ollama request failed.");
                    }

                    return send(res, 200, {
                        success: true,
                        reply: result.message?.content || "No response received."
                    });

                } finally {
                    clearTimeout(timeout);
                }
            }

            return send(res, 404, { success: false, message: "API route not found." });

        } catch (error) {
            console.error("Entrepreneur API error:", error);
            return send(res, 500, {
                success: false,
                message: error.message || "Server error."
            });
        }
    });

    server.listen(PORT, () => {
        console.log(`Entrepreneur API running at http://localhost:${PORT}`);
    });
}

start().catch(error => {
    console.error("Could not start Entrepreneur API:", error);
    process.exit(1);
});