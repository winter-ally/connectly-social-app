const express = require("express");
const multer = require("multer");
const cloudinary = require("cloudinary").v2;
const { CloudinaryStorage } = require("multer-storage-cloudinary");

const Post = require("../models/Post");
const authMiddleware = require("../middleware/authmiddleware");

const router = express.Router();

// 1. CONNECT TO CLOUDINARY
cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
});

// 2. CLOUDINARY IMAGE STORAGE
const storage = new CloudinaryStorage({
  cloudinary,
  params: {
    folder: "connectly_posts",
    allowed_formats: ["jpg", "jpeg", "png", "webp", "gif"],
    resource_type: "image",
  },
});

// 3. MULTER CONFIGURATION
const upload = multer({
  storage,
  limits: {
    fileSize: 5 * 1024 * 1024,
  },
  fileFilter: (req, file, cb) => {
    if (file.mimetype.startsWith("image/")) {
      cb(null, true);
    } else {
      cb(new Error("Only image files are allowed"));
    }
  },
});

// 4. CREATE A POST
router.post("/", authMiddleware, upload.single("image"), async (req, res) => {
  try {
    const text = req.body.text || "";

    // Cloudinary returns the permanent image URL in req.file.path
    const imageUrl = req.file ? req.file.path : "";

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

// 5. GET ALL POSTS (PUBLIC FEED)
router.get("/", async (req, res) => {
  try {
    const posts = await Post.find().sort({ createdAt: -1 });

    res.json(posts);
  } catch (error) {
    res.status(500).json({
      message: "Could not fetch posts",
      error: error.message,
    });
  }
});
// 6. DELETE A POST
router.delete("/:id", authMiddleware, async (req, res) => {
  try {
    const post = await Post.findById(req.params.id);

    if (!post) {
      return res.status(404).json({
        message: "Post not found",
      });
    }

    // Only the owner can delete their post
    if (post.userId.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        message: "You can only delete your own posts",
      });
    }

    // Delete the post from MongoDB
    await Post.findByIdAndDelete(req.params.id);

    // Delete its Cloudinary image, if applicable
    if (post.imageUrl && post.imageUrl.includes("res.cloudinary.com")) {
      try {
        const uploadPath = post.imageUrl.split("/upload/")[1];
        const publicId = uploadPath
          .replace(/^v\d+\//, "")
          .replace(/\.[^/.]+$/, "");

        await cloudinary.uploader.destroy(publicId);
      } catch (imageError) {
        console.error("Cloudinary image deletion failed:", imageError.message);
      }
    }

    res.json({
      message: "Post deleted successfully",
    });
  } catch (error) {
    res.status(500).json({
      message: "Could not delete post",
      error: error.message,
    });
  }
});
// 7. LIKE / UNLIKE A POST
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

// 8. ADD A COMMENT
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