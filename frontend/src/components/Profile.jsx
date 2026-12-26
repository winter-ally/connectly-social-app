
function Profile({ posts, onBack, currentUser }) {
  const username = currentUser?.username || "User";

  const myPosts = posts.filter(
    (post) => post.username === username
  );

  const totalLikes = myPosts.reduce(
    (total, post) => total + (Array.isArray(post.likes) ? post.likes.length : 0),
    0
  );

  return (
    <div className="profile-page">
      <header className="profile-topbar">
        <button onClick={onBack}>← Back to Home</button>
        <h2>My Profile</h2>
      </header>

      <section className="profile-card">
        <div className="profile-main">
          <div className="profile-avatar">
            {username.charAt(0).toUpperCase()}
          </div>

          <div className="profile-details">
            <h2>{username}</h2>
            <p>@{username}</p>
            <p className="profile-bio">
              Building, learning and sharing my journey.
            </p>
          </div>
        </div>

        <div className="profile-stats">
          <div>
            <strong>{myPosts.length}</strong>
            <span>Posts</span>
          </div>
          <div>
            <strong>{totalLikes}</strong>
            <span>Likes</span>
          </div>
        </div>
      </section>

      <section className="profile-posts">
        <h3>Your Posts</h3>

        {myPosts.length === 0 ? (
          <p className="empty-profile">
            You haven't published any posts yet.
            Go to Home and share your first post!
          </p>
        ) : (
          <div className="profile-post-grid">
            {myPosts.map((post) => (
              <article className="profile-post-item" key={post.id}>
                {post.image && (
                  <img src={post.image} alt="Your post" />
                )}

                {post.text && <p>{post.text}</p>}

                <span>
                  ♡ {Array.isArray(post.likes) ? post.likes.length : 0} likes
                </span>
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

export default Profile;
