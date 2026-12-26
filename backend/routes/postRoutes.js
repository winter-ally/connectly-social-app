
const express = require("express");
const multer = require("multer");
const path = require("path");
const fs = require("fs");

const Post = require("../models/Post");
const authMiddleware = require("../middleware/authmiddleware");

const router = express.Router();

// Create uploads folder automatically if it doesn't exist
const uploadDir = path.join(__dirname, "..", "uploads");
fs.mkdirSync(uploadDir, { recursive: true });

// Image upload configuration
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    const uniqueName = Date.now() + "-" +
      Math.round(Math.random() * 1E9) +
      path.extname(file.originalname);

    cb(null, uniqueName);
  },
});

const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    if (file.mimetype.startsWith("image/")) {
      cb(null, true);
    } else {
      cb(new Error("Only image files are allowed"));
    }
  },
});

// 1. CREATE A POST
router.post("/", authMiddleware, upload.single("image"), async (req, res) => {
  try {
    const text = req.body.text || "";
    const imageUrl = req.file
      ? `/uploads/${req.file.filename}`
      : "";

    if (!text.trim() && !imageUrl) {
      return res.status(400).json({
        message: "Please add text or an image",
      });
    }

    const post = await Post.create({
      username: req.user.username,
      userId: req.user._id,
      text,
      imageUrl,
    });

    res.status(201).json({
      message: "Post created successfully",
      post,
    });
  } catch (error) {
    res.status(500).json({
      message: "Could not create post",
      error: error.message,
    });
  }
});

// 2. GET ALL POSTS (PUBLIC FEED)
router.get("/", async (req, res) => {
  try {
    const posts = await Post.find()
      .sort({ createdAt: -1 });

    res.json(posts);
  } catch (error) {
    res.status(500).json({
      message: "Could not fetch posts",
      error: error.message,
    });
  }
});

// 3. LIKE / UNLIKE A POST
router.post("/:id/like", authMiddleware, async (req, res) => {
  try {
    const post = await Post.findById(req.params.id);

    if (!post) {
      return res.status(404).json({
        message: "Post not found",
      });
    }

    const alreadyLiked = post.likes.some(
      (like) => like.userId.toString() === req.user._id.toString()
    );

    if (alreadyLiked) {
      post.likes = post.likes.filter(
        (like) => like.userId.toString() !== req.user._id.toString()
      );
    } else {
      post.likes.push({
        userId: req.user._id,
        username: req.user.username,
      });
    }

    await post.save();

    res.json({
      message: alreadyLiked ? "Like removed" : "Post liked",
      likes: post.likes,
      likesCount: post.likes.length,
    });
  } catch (error) {
    res.status(500).json({
      message: "Like operation failed",
      error: error.message,
    });
  }
});

// 4. ADD A COMMENT
router.post("/:id/comments", authMiddleware, async (req, res) => {
  try {
    const { text } = req.body;

    if (!text || !text.trim()) {
      return res.status(400).json({
        message: "Comment cannot be empty",
      });
    }

    const post = await Post.findById(req.params.id);

    if (!post) {
      return res.status(404).json({
        message: "Post not found",
      });
    }

    post.comments.push({
      userId: req.user._id,
      username: req.user.username,
      text: text.trim(),
    });

    await post.save();

    res.status(201).json({
      message: "Comment added successfully",
      comments: post.comments,
      commentsCount: post.comments.length,
    });
  } catch (error) {
    res.status(500).json({
      message: "Comment operation failed",
      error: error.message,
    });
  }
});

module.exports = router;
