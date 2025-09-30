import express from "express";
import bodyParser from "body-parser";
import path from "path";
import { fileURLToPath } from "url";
import { MongoClient, ObjectId } from "mongodb";
import fs from "fs";

const app = express();
const PORT = 2002;

// Fix for __dirname
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// MongoDB connection details
const uri = "mongodb+srv://naveen:naveen@cluster0.gwp7bkz.mongodb.net/";
const client = new MongoClient(uri);
const dbName = "naveen-db";
const collectionName = "naveen-container";

// Middleware
app.use(bodyParser.urlencoded({ extended: true }));
app.use(bodyParser.json());
app.set("view engine", "ejs");
app.set("views", path.join(__dirname, "views"));
app.use('/views', express.static(path.join(__dirname, 'views')));

// Routes
app.get("/", (req, res) => {
  const teamData = JSON.parse(fs.readFileSync(path.join(__dirname, "views", "team.json"), "utf8"));
  res.render("form", { teamMembers: teamData.members });
});

// Serve team.json
app.get("/team", (req, res) => {
  const teamData = JSON.parse(fs.readFileSync(path.join(__dirname, "views", "team.json"), "utf8"));
  res.json(teamData);
});

// Insert data
// app.post("/naveen", async (req, res) => {
//   try {
//     const data = req.body;
//     console.log("Received:", data);

//     await client.connect();
//     const db = client.db(dbName);
//     const collection = db.collection(collectionName);

//     const result = await collection.insertOne(data);

//     res.json({ message: "Data inserted successfully", insertedId: result.insertedId });
//   } catch (error) {
//     console.error("Error inserting data:", error);
//     res.status(500).json({ error: "Failed to insert data" });
//   } finally {
//     await client.close();
//   }
// });

// ✅ Save leave request
app.post("/naveen", async (req, res) => {
  try {
    await client.connect();
    const db = client.db(dbName);
    const collection = db.collection(collectionName);

    const leaveData = {
      member: req.body.member,
      date: req.body.date,
      reason: req.body.reason || "",
      createdAt: new Date()
    };

    await collection.insertOne(leaveData);
    res.redirect("/"); // after save redirect back to form page
  } catch (err) {
    console.error(err);
    res.status(500).send("Error saving leave request");
  } finally {
    await client.close();
  }
});

// ✅ Get all leave requests (for calendar)
app.get("/leaves", async (req, res) => {
  try {
    await client.connect();
    const db = client.db(dbName);
    const collection = db.collection(collectionName);

    const leaves = await collection.find().toArray();
    res.json(leaves);
  } catch (err) {
    console.error(err);
    res.status(500).send("Error fetching leave data");
  } finally {
    await client.close();
  }
});

// ✅ Get shift assignments for a specific month
app.get("/shifts/:year/:month", async (req, res) => {
  try {
    const { year, month } = req.params;
    await client.connect();
    const db = client.db(dbName);
    const collection = db.collection(collectionName);

    // Get leave requests for the specific month
    const startDate = new Date(year, month - 1, 1);
    const endDate = new Date(year, month, 0);
    
    const leaves = await collection.find({
      date: {
        $gte: startDate.toISOString().split('T')[0],
        $lte: endDate.toISOString().split('T')[0]
      }
    }).toArray();
    
    res.json({ leaves, year: parseInt(year), month: parseInt(month) });
  } catch (err) {
    console.error(err);
    res.status(500).send("Error fetching shift data");
  } finally {
    await client.close();
  }
});


// Fetch all data
app.get("/getdata", async (req, res) => {
  try {
    await client.connect();
    const db = client.db(dbName);
    const collection = db.collection(collectionName);

    const result = await collection.find({}).toArray();
    const teamData = JSON.parse(fs.readFileSync(path.join(__dirname, "views", "team.json"), "utf8"));
    res.render("page", { result, teamMembers: teamData.members });
  } catch (err) {
    console.error(err);
    res.status(500).send("Error fetching data");
  } finally {
    await client.close();
  }
});

app.get("/tree", async (req, res) => {
  try {
    await client.connect();
    const db = client.db(dbName);
    const collection = db.collection(collectionName);

    const result = await collection.find({}).toArray();
    res.json(result);
  } catch (err) {
    console.error(err);
    res.status(500).send("Error fetching tree data");
  } finally {
    await client.close();
  }
});

// Delete request
app.delete("/deleterequest/:id", async (req, res) => {
  try {
    const { id } = req.params;
    console.log("id received:", id);

    await client.connect();
    const db = client.db(dbName);
    const collection = db.collection(collectionName);

    await collection.deleteOne({ _id: new ObjectId(id) });

    res.json({ message: "Deleted successfully" });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to delete request" });
  } finally {
    await client.close();
  }
});

// Edit request
app.put("/editrequest/:id", async (req, res) => {
  try {
    const { id } = req.params;
    const { member, date, reason } = req.body;

    await client.connect();
    const db = client.db(dbName);
    const collection = db.collection(collectionName);

    await collection.updateOne(
      { _id: new ObjectId(id) },
      { $set: { member, date, reason } }
    );

    res.json({ message: "Updated successfully" });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to update request" });
  } finally {
    await client.close();
  }
});


// Start server
app.listen(PORT, () => {
  console.log(`Server running at http://localhost:${PORT}`);
});
