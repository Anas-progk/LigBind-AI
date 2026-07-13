require("dotenv").config();

const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");
const cookieParser = require("cookie-parser");
const nodemailer = require("nodemailer");
const EmployeeModel = require("./models/Employee");

const app = express();
app.use(express.json());
app.use(cookieParser());

app.use(
  cors({
    origin: ["http://localhost:5173"],
    methods: ["GET", "POST"],
    credentials: true,
  })
);

mongoose
  .connect("mongodb://127.0.0.1:27017/employeeDB")
  .then(() => console.log("MongoDB connected"))
  .catch((err) => console.log(err));

const transporter = nodemailer.createTransport({
  service: "gmail",
  auth: {
    user: process.env.EMAIL,
    pass: process.env.EMAIL_PASS,
  },
});

app.post("/register", async (req, res) => {
  try {
    const { name, email } = req.body;

    const existingUser = await EmployeeModel.findOne({ email });
    if (existingUser) return res.status(400).json("Email already exists");

    const otp = Math.floor(100000 + Math.random() * 900000);

    await EmployeeModel.create({
      name,
      email,
      otp,
      verified: false,
    });

    await transporter.sendMail({
      from: process.env.EMAIL,
      to: email,
      subject: "Email Verification OTP",
      html: `
        <h2>Your OTP Verification Code</h2>
        <p style="font-size:20px; font-weight:bold;">${otp}</p>
        <p>It is valid for 5 minutes.</p>
      `,
    });

    res.json("OTP Sent");
  } catch (err) {
    console.log(err);
    res.status(500).json("Error sending OTP");
  }
});

app.post("/verify-otp", async (req, res) => {
  const { email, otp } = req.body;

  const user = await EmployeeModel.findOne({ email });
  if (!user) return res.status(404).json("User not found");

  if (user.otp != otp) return res.status(400).json("Invalid OTP");

  user.verified = true;
  user.otp = null;
  await user.save();

  res.json("Verified Successfully");
});

app.post("/resend-otp", async (req, res) => {
  const { email } = req.body;
  const user = await EmployeeModel.findOne({ email });

  if (!user) return res.status(404).json("User not found");

  const newOtp = Math.floor(100000 + Math.random() * 900000);
  user.otp = newOtp;
  await user.save();

  await transporter.sendMail({
    from: process.env.EMAIL,
    to: email,
    subject: "Resent OTP Code",
    text: `Your new OTP is: ${newOtp}`,
  });

  res.json("OTP resent");
});

app.post("/send-otp", async (req, res) => {
  try {
    const { email } = req.body;
    console.log("Received email:", email);

    const otp = Math.floor(100000 + Math.random() * 900000);
    console.log("Generated OTP:", otp);

    const transporter = nodemailer.createTransport({
      service: "gmail",
      auth: {
        user: process.env.EMAIL,
        pass: process.env.EMAIL_PASS,
      },
    });

    const mailOptions = {
      from: process.env.EMAIL,
      to: email,
      subject: "Verification OTP",
      text: `Your OTP is: ${otp}`,
    };

    transporter.sendMail(mailOptions, (error, info) => {
      if (error) {
        console.log("Error sending email:", error);
        return res.status(500).json({ message: "Failed to send OTP", error });
      }
      console.log("Email sent:", info.response);
      return res.status(200).json({ message: "OTP sent successfully", otp });
    });
  } catch (err) {
    console.log("Error:", err);
    res.status(500).json({ message: "Server Error" });
  }
});

app.post("/login", async (req, res) => {
  const { email } = req.body;

  try {
    const user = await EmployeeModel.findOne({ email });
    if (!user) {
      return res.status(400).json("User not registered! Please sign up first.");
    }

    res.cookie("user", user._id.toString(), {
      httpOnly: true,
      secure: false,
    });

    res.json("Login Successful");
  } catch (err) {
    console.log(err);
    res.status(500).json("Server error");
  }
});

app.get("/user", async (req, res) => {
  const userId = req.cookies.user;
  if (!userId) return res.status(401).json({ user: null });

  const user = await EmployeeModel.findById(userId).select("-otp");
  res.json({ user });
});

app.post("/logout", (req, res) => {
  res.clearCookie("user");
  return res.status(200).json("Logged out");
});

app.listen(3002, () => console.log("Server running on port 3002"));
