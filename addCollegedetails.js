const { MongoClient } = require("mongodb");

const MONGO_URL = "mongodb://127.0.0.1:27017";
const DB_NAME = "NEXTSTEP_ENGINEER";
const COLLECTION_NAME = "COLLEGES";

const client = new MongoClient(MONGO_URL);

function getLocation(name) {
const n = name.toUpperCase();

if (n.includes("BANGALORE") || n.includes("BENGALURU")) {  
    return "Bengaluru";  
}  

if (n.includes("MYSORE") || n.includes("MYSURU")) {  
    return "Mysuru";  
}  

if (n.includes("MANGALORE") || n.includes("MANGALURU")) {  
    return "Mangaluru";  
}  

if (n.includes("TUMKUR") || n.includes("TUMAKURU")) {  
    return "Tumakuru";  
}  

if (n.includes("HUBLI") || n.includes("HUBBALLI")) {  
    return "Hubballi";  
}  

if (n.includes("BELGAUM") || n.includes("BELAGAVI")) {  
    return "Belagavi";  
}  

if (n.includes("DAVANAGERE")) {  
    return "Davanagere";  
}  

return "Other";

}

function getCollegeType(name) {
const n = name.toUpperCase();

if (  
    n.includes("GOVERNMENT") ||  
    n.includes("GOVT.") ||  
    n.includes("GOVT ")  
) {  
    return "Government";  
}  

if (n.includes("UNIVERSITY")) {  
    return "University";  
}  

return "Private";

}

async function updateColleges() {
try {
await client.connect();

console.log("MongoDB connected!");  

    const db = client.db(DB_NAME);  
    const collection = db.collection(COLLECTION_NAME);  

    const colleges = await collection.find({}).toArray();  

    console.log("Total documents:", colleges.length);  

    for (const college of colleges) {  

        const location = getLocation(college.collegeName || "");  
        const collegeType = getCollegeType(college.collegeName || "");  

        await collection.updateOne(  
            { _id: college._id },  
            {  
                $set: {  
                    location: location,  
                    collegeType: collegeType  
                }  
            }  
        );  
    }  

    console.log("✅ Location and College Type added successfully!");  

} catch (error) {  
    console.error("❌ Error:", error);  
} finally {  
    await client.close();  
}

}

updateColleges();