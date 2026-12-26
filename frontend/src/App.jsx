
import { useState, useEffect } from "react";
import Login from "./components/Login";
import Signup from "./components/Signup";
import Profile from "./components/Profile";
import Explore from "./components/Explore";
import "./App.css";

const API = import.meta.env.VITE_API_URL || "http://localhost:5000/api";

const Home = () => <span>⌂</span>;
const Search = () => <span>⌕</span>;
const Bell = () => <span>♧</span>;
const MessageCircle = () => <span>💬</span>;
const Heart = () => <span>♡</span>;
const Image = () => <span>▧</span>;
const Send = () => <span>➤</span>;
const User = () => <span>♙</span>;
const Compass = () => <span>◎</span>;
const MoreHorizontal = () => <span>•••</span>;

function App() {
  const [user, setUser] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem("user")) || null;
    } catch {
      return null;
    }
  });

  const [screen, setScreen] = useState(() =>
    localStorage.getItem("token") ? "home" : "login"
  );

  const [posts, setPosts] = useState([]);
  const [newPost, setNewPost] = useState("");
  const [newPostImage, setNewPostImage] = useState(null);
  const [search, setSearch] = useState("");
  const [commentInputs, setCommentInputs] = useState({});
  const [loading, setLoading] = useState(false);

  const token = localStorage.getItem("token");

  function formatPost(post) {
    const likes = Array.isArray(post.likes) ? post.likes : [];
    const comments = Array.isArray(post.comments) ? post.comments : [];

    return {
  id: post._id,
  userId: post.userId,
  username: post.username || "User",
      avatar: post.username?.charAt(0).toUpperCase() || "U",
      time: post.createdAt
        ? new Date(post.createdAt).toLocaleString()
        : "",
      text: post.text || "",
      image: post.imageUrl
  ? post.imageUrl.startsWith("http")
    ? post.imageUrl
    : `${import.meta.env.VITE_API_URL?.replace("/api", "") || "http://localhost:5000"}${post.imageUrl}`
  : "",
      likes,
      comments,
      liked: likes.some(
        (like) => String(like.userId) === String(user?.id)
      ),
      color: "#dceafe",
    };
  }

  async function fetchPosts() {
    try {
      const response = await fetch(`${API}/posts`);
      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Could not load posts");
      }

      setPosts(data.map(formatPost));
    } catch (error) {
      console.error("Feed error:", error.message);
    }
  }

  useEffect(() => {
    if (token && user) {
      fetchPosts();
    }
  }, []);

  function handleAuth(authUser) {
    setUser(authUser);
    setScreen("home");
    localStorage.setItem("user", JSON.stringify(authUser));
    fetchPosts();
  }

  async function createPost() {
    if (!newPost.trim() && !newPostImage) {
      alert("Please add text or an image.");
      return;
    }

    try {
      setLoading(true);

      const formData = new FormData();
      formData.append("text", newPost);

      if (newPostImage) {
        formData.append("image", newPostImage);
      }

      const response = await fetch(`${API}/posts`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
        },
        body: formData,
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Could not create post");
      }

      setNewPost("");
      setNewPostImage(null);
      await fetchPosts();
    } catch (error) {
      alert(error.message);
    } finally {
      setLoading(false);
    }
  }

  async function toggleLike(id) {
    try {
      const response = await fetch(`${API}/posts/${id}/like`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Like failed");
      }

      setPosts((currentPosts) =>
        currentPosts.map((post) =>
          post.id === id
            ? {
                ...post,
                likes: data.likes,
                liked: data.likes.some(
                  (like) => String(like.userId) === String(user?.id)
                ),
              }
            : post
        )
      );
    } catch (error) {
      alert(error.message);
    }
  }

      async function deletePost(id) {
  const confirmed = window.confirm(
    "Are you sure you want to delete this post?"
  );

  if (!confirmed) return;

  try {
    const response = await fetch(`${API}/posts/${id}`, {
      method: "DELETE",
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || "Could not delete post");
    }

    setPosts((currentPosts) =>
      currentPosts.filter((post) => post.id !== id)
    );

    alert("Post deleted successfully!");
  } catch (error) {
    alert(error.message);
  }
}
  async function addComment(id) {
    const comment = commentInputs[id]?.trim();

    if (!comment) return;

    try {
      const response = await fetch(`${API}/posts/${id}/comments`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ text: comment }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Comment failed");
      }

      setPosts((currentPosts) =>
        currentPosts.map((post) =>
          post.id === id
            ? { ...post, comments: data.comments }
            : post
        )
      );

      setCommentInputs((current) => ({
        ...current,
        [id]: "",
      }));
    } catch (error) {
      alert(error.message);
    }
  }

  const visiblePosts = posts.filter((post) => {
    const text = post.text || "";
    const username = post.username || "";

    return (
      text.toLowerCase().includes(search.toLowerCase()) ||
      username.toLowerCase().includes(search.toLowerCase())
    );
  });

  function logout() {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    setUser(null);
    setPosts([]);
    setScreen("login");
  }

  if (!token || !user) {
    if (screen === "signup") {
      return (
        <Signup
          onSignup={handleAuth}
          onShowLogin={() => setScreen("login")}
        />
      );
    }

    return (
      <Login
        onLogin={handleAuth}
        onShowSignup={() => setScreen("signup")}
      />
    );
  }

  if (screen === "profile") {
    return (
      <Profile
        posts={posts}
        currentUser={user}
        onBack={() => setScreen("home")}
      />
    );
  }

  if (screen === "explore") {
    return (
      <Explore
        posts={posts}
        onBack={() => setScreen("home")}
      />
    );
  }

  return (
    <div className="app">
      <aside className="sidebar">
        <h1 className="logo">connectly<span>.</span></h1>

        <nav>
          <a className="nav-link active" onClick={() => setScreen("home")}>
            <Home /> Home
          </a>

          <a className="nav-link" onClick={() => setScreen("explore")}>
            <Compass /> Explore
          </a>

          <a className="nav-link">
            <Bell /> Notifications
          </a>

          <a className="nav-link">
            <MessageCircle /> Messages
          </a>

          <a className="nav-link" onClick={() => setScreen("profile")}>
            <User /> Profile
          </a>
        </nav>

        <div className="sidebar-bottom">
          <div className="profile-mini">
            <div className="avatar">
              {user.username?.charAt(0).toUpperCase() || "U"}
            </div>

            <div>
              <strong>{user.username}</strong>
              <small>@{user.username}</small>
            </div>
          </div>

          <button onClick={logout}>Log out</button>
        </div>
      </aside>

      <main className="main-content">
        <header className="topbar">
          <div>
            <h2>Home</h2>
            <p>Your daily dose of inspiration</p>
          </div>

          <div className="search-box">
            <Search />
            <input
              placeholder="Search posts..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
        </header>

        <section className="feed">
          <div className="welcome">
            <h2>What's happening today? 👋</h2>
            <p>Share your thoughts with the community.</p>
          </div>

          <div className="create-post">
            <div className="avatar">
              {user.username?.charAt(0).toUpperCase() || "U"}
            </div>

            <textarea
              placeholder="What's on your mind?"
              value={newPost}
              onChange={(e) => setNewPost(e.target.value)}
            />

            {newPostImage && (
              <div className="image-preview">
                <img
                  src={URL.createObjectURL(newPostImage)}
                  alt="Post preview"
                />
                <button onClick={() => setNewPostImage(null)}>
                  Remove image
                </button>
              </div>
            )}

            <div className="post-actions">
              <label className="photo-upload">
                <Image /> Add photo
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) => {
                    const file = e.target.files[0];

                    if (file) {
                      setNewPostImage(file);
                    }
                  }}
                />
              </label>

              <button onClick={createPost} disabled={loading}>
                <Send />
                {loading ? "Publishing..." : "Publish"}
              </button>
            </div>
          </div>

          <div className="feed-heading">
            <h3>Your Feed</h3>
            <span>{visiblePosts.length} posts</span>
          </div>

          {visiblePosts.length === 0 && (
            <p>No posts yet. Be the first to share something!</p>
          )}

          {visiblePosts.map((post) => (
            <article className="post-card" key={post.id}>
              <div className="post-header">
                <div className="avatar" style={{ background: post.color }}>
                  {post.avatar}
                </div>

                <div className="post-user">
  <strong>{post.username}</strong>
  <small>{post.time}</small>
</div>

{String(post.userId) === String(user.id) && (
  <button
    className="delete-post-button"
    onClick={() => deletePost(post.id)}
  >
    🗑️ Delete
  </button>
)}
              </div>

              {post.text && (
                <p className="post-text">{post.text}</p>
              )}

              {post.image && (
                <img
                  src={post.image}
                  alt="Post"
                  className="post-image"
                />
              )}

              <div className="post-footer">
                <button
                  className={post.liked ? "like-button liked" : "like-button"}
                  onClick={() => toggleLike(post.id)}
                >
                  <Heart />
                  {post.likes.length}
                </button>

                <span>
                  <MessageCircle />
                  {post.comments.length}
                </span>
              </div>

              <div className="comments">
                {post.comments.map((comment, index) => (
                  <p key={comment._id || index}>
                    <strong>{comment.username}:</strong> {comment.text}
                  </p>
                ))}
              </div>

              <div className="comment-input">
                <input
                  placeholder="Write a comment..."
                  value={commentInputs[post.id] || ""}
                  onChange={(e) =>
                    setCommentInputs((current) => ({
                      ...current,
                      [post.id]: e.target.value,
                    }))
                  }
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      addComment(post.id);
                    }
                  }}
                />

                <button onClick={() => addComment(post.id)}>
                  <Send />
                </button>
              </div>
            </article>
          ))}
        </section>
      </main>

      <aside className="right-sidebar">
        <div className="right-card">
          <h3>Who to follow</h3>

          <div className="suggestion">
            <div className="avatar pink">J</div>
            <div><strong>jessica_lee</strong><small>Designer</small></div>
            <button>Follow</button>
          </div>

          <div className="suggestion">
            <div className="avatar blue">M</div>
            <div><strong>michael_dev</strong><small>Developer</small></div>
            <button>Follow</button>
          </div>

          <div className="suggestion">
            <div className="avatar green">R</div>
            <div><strong>rachel_creates</strong><small>Creator</small></div>
            <button>Follow</button>
          </div>
        </div>

        <div className="right-card trends">
          <h3>Trending topics</h3>
          <p>#WebDevelopment</p>
          <p>#DesignCommunity</p>
          <p>#TechInnovation</p>
          <p>#BuildInPublic</p>
        </div>
      </aside>
    </div>
  );
}

export default App;
