import express from "express";
import mongoose from "mongoose";
import cors from "cors";
import dotenv from "dotenv";
import bodyParser from "body-parser";
import path from "path";
import { fileURLToPath } from "url";

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();

// ===== CORS Configuration =====
app.use(cors({
  origin: ['http://localhost:5173', 'http://localhost:3000', 'http://localhost:5000'],
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  credentials: true,
  headers: ['Content-Type', 'Authorization']
}));

app.use(bodyParser.json());
app.use(express.json());

// MongoDB connection
mongoose.connect(process.env.MONGO_URI, {
  connectTimeoutMS: 5000,
  socketTimeoutMS: 5000,
})
  .then(() => console.log("✅ MongoDB connected"))
  .catch(err => {
    console.error("❌ MongoDB error:", err.message);
    console.error("Connection string:", process.env.MONGO_URI);
    // Continue server even if MongoDB fails
  });

// Define schemas
const Farmer = mongoose.model("Farmer", new mongoose.Schema({
  serialNumber: String,
  name: String,
  aadhar: String,
  phone: String,
  totalLand: String,
  surveyNo: String,
  village: String,
  hobli: String,
  taluka: String,
  nslRaitCode: String,
}));

const Plantation = mongoose.model("Plantation", new mongoose.Schema({
  farmerSerialNumber: String,
  plantationLand: String,
  plantationDate: String,
  lastHarvestingDate: String,
  variety: String,
  plantDistance: String,
  lineDistance: String,
  cropName: String,
}));

// ================================
// FARMER ROUTES
// ================================
app.get("/api/farmers.php", async (req, res) => {
  try {
    const farmers = await Farmer.find();
    console.log("Fetched farmers:", farmers);
    res.json(farmers);
  } catch (err) {
    console.error("Error in GET /api/farmers.php:", err);
    res.status(500).json({ error: err.message || "Failed to fetch farmers" });
  }
});

app.post("/api/farmers.php", async (req, res) => {
  const { action, _id, ...farmerData } = req.body;
  
  try {
    if (action === "delete") {
      await Farmer.findByIdAndDelete(_id);
      res.json({ success: true });
    } else if (_id) {
      // Update existing farmer
      const updated = await Farmer.findByIdAndUpdate(_id, farmerData, { new: true });
      console.log("Updated farmer:", updated);
      res.json(updated);
    } else {
      // Create new farmer
      const newFarmer = await Farmer.create(farmerData);
      console.log("Created farmer:", newFarmer);
      res.status(201).json(newFarmer);
    }
  } catch (err) {
    console.error("Error in POST /api/farmers.php:", err);
    res.status(500).json({ error: err.message || "Failed to save farmer" });
  }
});

// ================================
// PLANTATION ROUTES
// ================================
app.get("/api/plantations.php", async (req, res) => {
  try {
    const data = await Plantation.find();
    console.log("Fetched plantations:", data);
    res.json(data);
  } catch (err) {
    console.error("Error in GET /api/plantations.php:", err);
    res.status(500).json({ error: err.message || "Failed to fetch plantations" });
  }
});

app.post("/api/plantations.php", async (req, res) => {
  try {
    const plantation = await Plantation.create(req.body);
    console.log("Created plantation:", plantation);
    res.status(201).json(plantation);
  } catch (err) {
    console.error("Error in POST /api/plantations.php:", err);
    res.status(500).json({ error: err.message || "Failed to save plantation" });
  }
});

// ================================
// DEFAULT
// ================================
app.get("/", (req, res) => res.send("🌱 Agri App Backend Running"));

// ================================
const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(`🚀 Server running on port ${PORT}`));
