
import { useState } from "react";

function Explore({ posts, onBack }) {
  const [search, setSearch] = useState("");

  const filteredPosts = posts.filter((post) => {
    const text = post.text || "";
    const username = post.username || "";

    return (
      text.toLowerCase().includes(search.toLowerCase()) ||
      username.toLowerCase().includes(search.toLowerCase())
    );
  });

  return (
    <div className="explore-page">
      <header className="explore-header">
        <button onClick={onBack}>← Home</button>
        <h2>Explore</h2>
      </header>

      <div className="explore-search">
        <input
          type="text"
          placeholder="Search people or posts..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      <h3>Discover Posts</h3>

      {filteredPosts.length === 0 ? (
        <p className="explore-empty">No posts found.</p>
      ) : (
        <div className="explore-grid">
          {filteredPosts.map((post) => (
            <article className="explore-card" key={post.id}>
              {post.image && (
                <img src={post.image} alt="Explore post" />
              )}

              <div className="explore-card-content">
                <strong>@{post.username}</strong>

                {post.text && <p>{post.text}</p>}

                <span>
                  ♡ {Array.isArray(post.likes) ? post.likes.length : 0} likes
                </span>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}

export default Explore;
