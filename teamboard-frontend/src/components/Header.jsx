
function Header({ activePage, onLogout }) {
  return (
    <header className="header">
      <div>
        <p className="subtitle">
          WORKSPACE / {activePage?.toUpperCase()}
        </p>

        <h1>{activePage}</h1>
      </div>

      {activePage === "My Projects" && (
        <button className="create-button">
          + Create Project
        </button>
      )}

      {onLogout && (
        <button onClick={onLogout}>
          Log out
        </button>
      )}
    </header>
  );
}

export default Header;
